import express from 'express';
import cors from 'cors';
import { getConfig } from './config.js';
import { conceptCardForClient } from './conceptCard.js';
import { CODE_LANGUAGES, convertCode } from './converter.js';
import {
  ORIGINAL_EXERCISE,
  createCustomExercise,
  demoInputsFor,
  generateExercise,
  rebuildExercise,
} from './exercise.js';
import { handleMessage, handleSolution, startRun } from './flow.js';
import { askTutor } from './gemini.js';
import { publicState, signState, verifyState } from './state.js';

const hits = new Map();

/** Small per-instance rate limiter: 40 requests / minute / IP. */
function rateLimit(req, res, next) {
  const key = req.ip || 'unknown';
  const now = Date.now();
  const windowMs = 60_000;
  const entry = hits.get(key);

  if (!entry || now - entry.start > windowMs) {
    hits.set(key, { start: now, count: 1 });
    return next();
  }
  entry.count += 1;
  if (entry.count > 40) {
    res.set('Retry-After', '60');
    return res.status(429).json({
      error: 'rate_limited',
      message: 'Too many requests. Give it a moment and try again.',
    });
  }
  return next();
}

function corsOptions() {
  const { allowedOrigins } = getConfig();
  return {
    origin(origin, callback) {
      if (!origin) return callback(null, true);
      if (allowedOrigins.length === 0) return callback(null, true);
      if (allowedOrigins.includes(origin)) return callback(null, true);
      return callback(new Error('Origin not allowed'));
    },
    methods: ['GET', 'POST', 'OPTIONS'],
  };
}

export function createApp({ ai = askTutor, convert = convertCode } = {}) {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(cors(corsOptions()));
  app.use(express.json({ limit: '32kb' }));

  app.get('/api/health', (req, res) => {
    const cfg = getConfig();
    res.json({
      ok: true,
      service: 'halfstep-tutor',
      model: cfg.model,
      aiConfigured: cfg.apiKeys.length > 0,
      limits: { turns: 3, hints: 2, clarifications: 1 },
    });
  });

  app.get('/api/concept-card', (req, res) => {
    res.set('Cache-Control', 'public, max-age=300');
    res.json(conceptCardForClient());
  });

  app.post('/api/run', rateLimit, (req, res) => {
    const body = req.body || {};
    const mode = body.mode || 'original';

    try {
      let exercise;

      if (mode === 'generated') {
        const exclude = Array.isArray(body.exclude) ? body.exclude : [];
        exercise = generateExercise(body.topic, { exclude });
      } else if (mode === 'custom') {
        exercise = createCustomExercise(body);
      } else if (mode === 'retry') {
        exercise = rebuildExercise(body.exercise);
      } else if (mode === 'original') {
        exercise = ORIGINAL_EXERCISE;
      } else {
        return res.status(400).json({
          error: 'bad_mode',
          message: 'Choose how this practice run should start.',
        });
      }

      const { state, messages } = startRun(exercise);
      return res.json({
        token: signState(state),
        state: publicState(state),
        messages,
        summary: null,
      });
    } catch (err) {
      if (err?.status === 400) {
        return res.status(400).json({
          error: 'invalid_exercise',
          field: err.field || '',
          message: err.message,
        });
      }
      console.error('[halfstep] could not start run:', err?.message || err);
      return res.status(500).json({
        error: 'generation_failed',
        message: 'Could not prepare that question. Please try again.',
      });
    }
  });

  app.post('/api/run/state', rateLimit, (req, res) => {
    const state = verifyState(req.body?.token);
    if (!state) {
      return res.status(401).json({
        error: 'invalid_run',
        message: 'This run has expired or was tampered with. Start a new run.',
      });
    }
    return res.json({ state: publicState(state) });
  });

  const loadState = (req, res) => {
    const state = verifyState(req.body?.token);
    if (!state) {
      res.status(401).json({
        error: 'invalid_run',
        message: 'This run has expired or was tampered with. Start a new run.',
      });
      return null;
    }
    return state;
  };

  app.post('/api/run/message', rateLimit, async (req, res, next) => {
    try {
      const state = loadState(req, res);
      if (!state) return;

      const { message, trace, code, replyLanguage } = req.body || {};
      if (message !== undefined && typeof message !== 'string') {
        return res.status(400).json({ error: 'bad_request', message: 'Message must be text.' });
      }

      const result = await handleMessage(state, message ?? '', {
        ai,
        maxLength: getConfig().maxMessageLength,
        trace,
        code,
        replyLanguage,
      });

      return res.json({
        token: signState(result.state),
        state: publicState(result.state),
        messages: result.messages,
        summary: result.summary,
        meta: result.meta,
      });
    } catch (err) {
      if (err?.status === 409) {
        return res.status(409).json({ error: 'run_complete', message: err.message });
      }
      return next(err);
    }
  });

  app.post('/api/run/solution', rateLimit, (req, res) => {
    const state = loadState(req, res);
    if (!state) return;

    try {
      const result = handleSolution(state, { replyLanguage: req.body?.replyLanguage });
      return res.json({
        token: signState(result.state),
        state: publicState(result.state),
        messages: result.messages,
        summary: result.summary,
        meta: result.meta,
      });
    } catch (err) {
      if (err?.status === 409) {
        return res.status(409).json({
          error: err.code === 'reveal_locked' ? 'reveal_locked' : 'run_complete',
          message: err.message,
        });
      }
      return res.status(500).json({ error: 'server_error', message: 'Something went wrong.' });
    }
  });

  app.post('/api/run/demo-inputs', rateLimit, (req, res) => {
    const state = loadState(req, res);
    if (!state) return;
    return res.json({ presets: demoInputsFor(state.exercise) });
  });

  app.post('/api/convert', rateLimit, async (req, res) => {
    const { code, from, to } = req.body || {};

    if (typeof code !== 'string' || !code.trim()) {
      return res.status(400).json({ error: 'empty_code', message: 'Add some code before converting.' });
    }
    if (code.length > 8000) {
      return res.status(413).json({ error: 'code_too_long', message: 'Please keep code under 8000 characters.' });
    }
    if (!CODE_LANGUAGES[from] || !CODE_LANGUAGES[to]) {
      return res.status(400).json({ error: 'bad_language', message: 'Unsupported source or target language.' });
    }
    if (from === to) {
      return res.status(400).json({ error: 'same_language', message: 'Choose a different target language.' });
    }

    try {
      const result = await convert({ code, from, to });
      return res.json(result);
    } catch (err) {
      if (err?.status === 400) {
        return res.status(400).json({ error: 'bad_request', message: err.message });
      }
      console.error('[halfstep] conversion failed:', err?.message || err);
      return res.status(502).json({
        error: 'conversion_unavailable',
        message: 'The converter is unavailable right now. Your code is unchanged — try again in a moment.',
      });
    }
  });

  app.use((req, res) => {
    res.status(404).json({ error: 'not_found', message: 'Unknown endpoint.' });
  });

  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    const isJsonParse = err?.type === 'entity.parse.failed';
    const status = isJsonParse ? 400 : 500;
    if (!isJsonParse) console.error('[bisect] unhandled error:', err);
    res.status(status).json({
      error: isJsonParse ? 'bad_json' : 'server_error',
      message: isJsonParse
        ? 'Request body was not valid JSON.'
        : 'The tutor engine hit an unexpected error. Please try again.',
    });
  });

  return app;
}
