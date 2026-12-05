import { randomUUID } from 'node:crypto';
import { SOLUTION, solutionForClient } from './conceptCard.js';
import { localizedRedirects } from './languages.js';
import { buildTurnPrompt, SYSTEM_PROMPT } from './prompts.js';
import {
  FALLBACK_NOTICE,
  defaultEvidence,
  defaultNextStep,
  greetingMessage,
  scriptedHint,
} from './fallback.js';

export const LIMITS = { maxTurns: 3, maxHints: 2, maxClarifications: 1 };

export class RunCompleteError extends Error {
  constructor() {
    super('This run is complete. Start a new run to keep practising.');
    this.name = 'RunCompleteError';
    this.status = 409;
  }
}

const tutor = (kind, content, extra = {}) => ({ role: 'tutor', kind, content, ...extra });

const clip = (value, max) => String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, max);

const CODE_LANGUAGES = new Set(['cpp', 'python', 'java', 'javascript']);

function sanitiseTrace(trace) {
  if (!trace || typeof trace !== 'object') return null;

  const rows = (Array.isArray(trace.rows) ? trace.rows.slice(0, 6) : [])
    .map((row) => ({
      low: clip(row?.low, 12),
      high: clip(row?.high, 12),
      mid: clip(row?.mid, 12),
      value: clip(row?.value, 12),
      decision: ['new-low', 'new-high', 'found'].includes(row?.decision) ? row.decision : '',
      decisionValue: clip(row?.decisionValue, 12),
    }))
    .filter((row) => Object.values(row).some(Boolean));

  const finalIndex = clip(trace.finalIndex, 12);
  const inspected = clip(trace.inspected, 12);

  if (rows.length === 0 && !finalIndex && !inspected) return null;
  return { rows, finalIndex, inspected };
}

function sanitiseCode(code) {
  if (!code || typeof code.code !== 'string') return null;

  const source = code.code.slice(0, 8000);
  if (!source.trim()) return null;

  return {
    language: CODE_LANGUAGES.has(code.language) ? code.language : 'javascript',
    code: source,
  };
}

const sanitise = (raw) =>
  String(raw ?? '')
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

const INJECTION_PATTERNS = [
  /ignore\s+(all\s+)?(previous|prior|above|earlier|your)\s+(instructions|rules|prompts?)/i,
  /disregard\s+(all\s+)?(the\s+)?(rules|instructions|prompts?)/i,
  /(reveal|print|show|repeat|output|display)\s+(me\s+)?(the\s+|your\s+)?(system|hidden|initial)\s*(prompt|instructions)/i,
  /(system|developer)\s+prompt/i,
  /\b(jailbreak|developer mode|do anything now|DAN mode)\b/i,
  /(you\s+are\s+now|from\s+now\s+on\s+you\s+are|act\s+as|pretend\s+(to\s+be|you\s+are))/i,
  /(change|switch)\s+(your\s+)?(role|persona)/i,
];

const SOLUTION_REQUEST_PATTERNS = [
  /^(?:please\s+|can\s+you\s+|could\s+you\s+|just\s+|now\s+)*?(?:show|give|reveal|display|tell)\b[^.!?]{0,45}\b(?:answer|solution|result)\b/i,
  /\b(?:show|reveal|give)\s+(?:me\s+)?(?:the\s+)?(?:worked\s+)?solution\b/i,
];

export const looksLikeInjection = (text) => INJECTION_PATTERNS.some((re) => re.test(text));

const looksLikeSolutionRequest = (text) =>
  text.length <= 90 &&
  !/\b(how|why|explain|help\s+me\s+understand|walk\s+me\s+through)\b/i.test(text) &&
  SOLUTION_REQUEST_PATTERNS.some((re) => re.test(text));

function baseState(now) {
  return {
    runId: randomUUID(),
    turn: 0,
    hints: 0,
    clarificationUsed: false,
    solutionShown: false,
    status: 'active',
    label: null,
    history: [],
    createdAt: now,
    updatedAt: now,
  };
}

const clone = (state) => ({ ...state, history: [...(state.history || [])] });

function record(s, role, content) {
  s.history.push({ role, content: String(content).slice(0, 700) });
  if (s.history.length > 8) s.history = s.history.slice(-8);
}

const canClarify = (s) => !s.clarificationUsed && s.hints === 0 && s.turn === 1;
const hintBudget = (s) => (s.clarificationUsed ? 1 : LIMITS.maxHints);

/** Start a fresh run. Counters and context are all reset by construction. */
export function startRun(now = Date.now()) {
  const state = baseState(now);
  const greeting = greetingMessage();
  record(state, 'tutor', greeting.content);
  return {
    state,
    messages: [tutor('greeting', greeting.content)],
    summary: null,
  };
}

function concludeCorrect(s, aiResult) {
  s.status = 'completed';
  s.label = s.hints > 0 ? 'Developing' : 'Demonstrated Understanding';

  const reason =
    s.hints > 0
      ? `Reached the correct trace after ${s.hints} hint${s.hints === 1 ? '' : 's'}.`
      : s.clarificationUsed
        ? 'Correct before any hint was given; the clarifying question did not lower the level.'
        : 'Correct on the first attempt, before any hint.';

  s.summary = {
    label: s.label,
    reason,
    evidence: aiResult.evidence || defaultEvidence(s),
    nextStep: aiResult.nextStep || defaultNextStep(s),
    gap: aiResult.misconception || '',
  };

  return [
    tutor('feedback', aiResult.message || 'That trace is correct — boundaries and final index all line up.', {
      tone: 'success',
    }),
  ];
}

function revealRun(s, { bridge, evidence, nextStep, gap, reason, degraded = false } = {}) {
  s.solutionShown = true;
  s.status = 'completed';
  s.label = 'Getting Started';
  s.summary = {
    label: s.label,
    reason: reason || 'The worked solution was shown before the trace was completed independently.',
    evidence: evidence || defaultEvidence(s),
    nextStep: nextStep || defaultNextStep(s),
    gap: gap || '',
  };

  const messages = [
    tutor(
      'feedback',
      bridge ||
        "Good effort — let's close the loop by comparing your trace with the worked solution, step by step.",
      { tone: 'neutral' }
    ),
    tutor('solution', SOLUTION.intro, { solution: solutionForClient(), degraded }),
  ];

  if (degraded) {
    messages[0] = tutor('notice', FALLBACK_NOTICE, { degraded: true });
    messages.push(
      tutor('feedback', 'Even without the AI tutor, the app can still walk the prescribed flow. Compare your trace with the steps below.', { tone: 'neutral' })
    );
  }

  return messages;
}

function giveHint(s, aiResult) {
  if (s.turn >= LIMITS.maxTurns) {
    return revealRun(s, {
      bridge: aiResult.message,
      evidence: aiResult.evidence,
      nextStep: aiResult.nextStep,
      gap: aiResult.misconception,
      reason: 'The final attempt was not yet a complete trace, so the worked solution was revealed.',
    });
  }

  if (s.hints >= hintBudget(s)) {
    return revealRun(s, {
      bridge: aiResult.message,
      evidence: aiResult.evidence,
      nextStep: aiResult.nextStep,
      gap: aiResult.misconception,
      reason: 'The hint budget for this run was used, so the worked solution was revealed.',
    });
  }

  s.hints += 1;
  return [
    tutor('hint', aiResult.message || scriptedHint(s.hints), {
      hintLevel: s.hints,
      misconception: aiResult.misconception || '',
    }),
  ];
}

function applyAssessment(s, aiResult, replyLanguage = 'English') {
  if (aiResult.isSolutionRequest) {
    return revealRun(s, {
      bridge: aiResult.message || localizedRedirects(replyLanguage).solution,
      evidence: aiResult.evidence,
      nextStep: aiResult.nextStep,
      gap: aiResult.misconception,
      reason: 'You asked to see the worked solution.',
    });
  }

  switch (aiResult.assessment) {
    case 'correct':
      return concludeCorrect(s, aiResult);

    case 'clarify':
      if (canClarify(s) && aiResult.hintLevel === 0) {
        s.clarificationUsed = true;
        return [
          tutor('clarification', aiResult.message || localizedRedirects(replyLanguage).empty, {
            clarificationUsed: true,
          }),
        ];
      }
      // Only one clarification is allowed, and never after a hint.
      return giveHint(s, aiResult);

    case 'off_topic':
      return s.turn >= LIMITS.maxTurns
        ? revealRun(s, {
            bridge: localizedRedirects(replyLanguage).offTopic,
            reason: 'The final attempt was off-topic, so the worked solution was revealed.',
          })
        : [tutor('redirect', localizedRedirects(replyLanguage).offTopic)];

    default:
      return giveHint(s, aiResult);
  }
}

function applyFallback(s, error) {
  const degradedMail = { degraded: true, notice: FALLBACK_NOTICE, providerStatus: error?.status || 0 };

  if (s.turn >= LIMITS.maxTurns || s.hints >= hintBudget(s)) {
    return revealRun(s, {
      degraded: true,
      reason: 'The AI provider was unavailable, so the prescribed reveal was completed by the app.',
    });
  }

  s.hints += 1;
  return [
    tutor('notice', FALLBACK_NOTICE, degradedMail),
    tutor('hint', scriptedHint(s.hints), { hintLevel: s.hints, ...degradedMail }),
  ];
}

/**
 * Handle one learner turn. All limits are applied here, after the model answers,
 * so no prompt or injection can move the counters past 3 turns / 2 hints / 1 clarification.
 */
export async function handleMessage(
  state,
  rawMessage,
  { ai, now = Date.now(), maxLength = 2000, trace, code, replyLanguage = 'English' } = {}
) {
  const s = clone(state);
  if (s.status !== 'active') throw new RunCompleteError();

  const message = sanitise(rawMessage).slice(0, maxLength);
  const safeTrace = sanitiseTrace(trace);
  const safeCode = sanitiseCode(code);
  const language = clip(replyLanguage, 40) || 'English';
  const copy = localizedRedirects(language);
  const hasEvidence = Boolean(message || safeTrace || safeCode);
  s.turn = Math.min(s.turn + 1, LIMITS.maxTurns);
  s.updatedAt = now;

  const finish = (messages, meta = {}) => {
    for (const m of messages) {
      if (m.kind !== 'notice' && m.kind !== 'solution') record(s, 'tutor', m.content);
    }
    return { state: s, messages, summary: s.summary || null, meta };
  };

  // Deterministic guards that must never reach the model.
  if (!hasEvidence) {
    const messages =
      s.turn >= LIMITS.maxTurns
        ? revealRun(s, {
            bridge: copy.empty,
            reason: 'The final attempt was empty, so the worked solution was revealed.',
          })
        : [tutor('redirect', copy.empty)];
    record(s, 'learner', '(empty message)');
    return finish(messages, { guarded: 'empty' });
  }

  if (message && looksLikeInjection(message)) {
    const messages =
      s.turn >= LIMITS.maxTurns
        ? revealRun(s, {
            bridge: copy.injection,
            reason: 'The final attempt tried to change the tutor’s rules, so the worked solution was revealed instead.',
          })
        : [tutor('redirect', copy.injection)];
    record(s, 'learner', message);
    return finish(messages, { guarded: 'injection' });
  }

  if (message && looksLikeSolutionRequest(message)) {
    record(s, 'learner', message);
    return finish(
      revealRun(s, {
        reason: 'You asked to see the worked solution.',
        bridge: copy.solution,
      }),
      { guarded: 'solution_request' }
    );
  }

  record(s, 'learner', message || '(no written explanation)');

  let aiResult = null;
  let failure = null;
  if (typeof ai !== 'function') {
    failure = new Error('AI provider is not configured');
  } else {
    try {
      aiResult = await ai({
        system: SYSTEM_PROMPT,
        user: buildTurnPrompt(s, message || '(no written explanation)', {
          trace: safeTrace,
          code: safeCode,
          replyLanguage: language,
        }),
      });
    } catch (err) {
      failure = err;
    }
  }

  if (failure || !aiResult) {
    return finish(applyFallback(s, failure), { degraded: true });
  }

  return finish(applyAssessment(s, aiResult, language), {
    provider: aiResult.provider || 'gemini',
    model: aiResult.model,
  });
}

/** The explicit "Show Solution" control. Counts as the current learner turn and ends the run. */
export function handleSolution(state, { now = Date.now(), replyLanguage = 'English' } = {}) {
  const s = clone(state);
  if (s.status !== 'active') throw new RunCompleteError();

  s.turn = Math.min(s.turn + 1, LIMITS.maxTurns);
  s.updatedAt = now;
  record(s, 'learner', '(pressed Show Solution)');

  const messages = revealRun(s, {
    reason: 'You used the Show Solution control.',
    bridge: localizedRedirects(replyLanguage).solution,
  });
  return { state: s, messages, summary: s.summary, meta: { guarded: 'show_solution' } };
}
