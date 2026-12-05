import { getConfig } from './config.js';
import { RESPONSE_SCHEMA } from './prompts.js';

export class ProviderError extends Error {
  constructor(message, { status = 0, retryable = true } = {}) {
    super(message);
    this.name = 'ProviderError';
    this.status = status;
    this.retryable = retryable;
  }
}

const ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/models';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Free tiers rate-limit per model. Remember which model last worked and park
 * rate-limited models for a few minutes.
 */
const MODEL_COOLDOWN_MS = 5 * 60 * 1000;
const modelCooldownUntil = new Map();
let preferredModel = null;

function orderModels(models) {
  const now = Date.now();
  const ready = models.filter((model) => (modelCooldownUntil.get(model) ?? 0) < now);
  const cooling = models.filter((model) => (modelCooldownUntil.get(model) ?? 0) >= now);
  const ordered = [...ready, ...cooling];

  if (preferredModel && ordered.includes(preferredModel)) {
    return [preferredModel, ...ordered.filter((model) => model !== preferredModel)];
  }
  return ordered;
}

/** Gemini 3.6+ uses a thinking level; 2.5/3.1/3.5 accept a zero token budget. */
function thinkingConfigFor(model) {
  if (/^gemini-(3\.[6-9]|4)/.test(model)) return { thinkingConfig: { thinkingLevel: 'low' } };
  if (/^gemini-(2\.5|3\.1|3\.5)/.test(model)) return { thinkingConfig: { thinkingBudget: 0 } };
  return {};
}

async function callOnce({ model, apiKey, system, user, signal, schema, temperature, maxOutputTokens }) {
  const cfg = getConfig();
  const url = `${ENDPOINT}/${encodeURIComponent(model)}:generateContent`;

  const body = {
    systemInstruction: { parts: [{ text: system }] },
    contents: [{ role: 'user', parts: [{ text: user }] }],
    generationConfig: {
      temperature,
      topP: 0.9,
      maxOutputTokens,
      responseMimeType: 'application/json',
      responseSchema: schema,
      ...thinkingConfigFor(model),
    },
  };

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
    body: JSON.stringify(body),
    signal: signal ?? AbortSignal.timeout(cfg.timeoutMs),
  });

  if (!response.ok) {
    const text = await response.text().catch(() => '');
    throw new ProviderError(`Gemini ${response.status}: ${text.slice(0, 300)}`, {
      status: response.status,
      retryable: response.status === 429 || response.status >= 500 || response.status === 408,
    });
  }

  const data = await response.json();
  const candidate = data?.candidates?.[0];
  const parts = candidate?.content?.parts || [];
  const raw = parts.map((part) => part.text || '').join('').trim();

  if (!raw) {
    const reason = data?.promptFeedback?.blockReason || candidate?.finishReason || 'empty response';
    throw new ProviderError(`Gemini returned no content (${reason})`);
  }

  return raw;
}

function extractJson(raw) {
  const cleaned = raw.replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start !== -1 && end > start) return JSON.parse(cleaned.slice(start, end + 1));
    throw new ProviderError('Model response was not valid JSON');
  }
}

/**
 * Structured generation shared by the tutor and the code converter.
 * Rotates across keys and models; returns parsed JSON.
 */
export async function askStructured({
  system,
  user,
  schema,
  temperature = 0.35,
  maxOutputTokens = 1200,
  signal,
}) {
  const cfg = getConfig();
  const keys = cfg.apiKeys.length > 0 ? cfg.apiKeys : [cfg.apiKey].filter(Boolean);
  if (keys.length === 0) throw new ProviderError('GEMINI_API_KEY is not configured', { retryable: false });

  const models = orderModels([...new Set([cfg.model, ...cfg.fallbackModels].filter(Boolean))]);
  let lastError;

  for (const apiKey of keys) {
    for (const model of models) {
      for (let attempt = 0; attempt < 2; attempt += 1) {
        try {
          const raw = await callOnce({
            model,
            apiKey,
            system,
            user,
            signal,
            schema,
            temperature,
            maxOutputTokens,
          });
          preferredModel = model;
          return { data: extractJson(raw), model };
        } catch (err) {
          lastError = err;
          if (err?.status === 404) break;
          if (err?.status === 429) {
            modelCooldownUntil.set(model, Date.now() + MODEL_COOLDOWN_MS);
            if (preferredModel === model) preferredModel = null;
            break;
          }
          if (err?.retryable === false) throw err;
          if (attempt === 0) await sleep(400);
        }
      }
    }
  }

  throw lastError ?? new ProviderError('Unknown provider failure');
}

function normalise(parsed) {
  const allowed = new Set(['correct', 'partial', 'incorrect', 'off_topic', 'clarify']);
  const assessment = allowed.has(String(parsed.assessment)) ? parsed.assessment : 'partial';
  const clip = (value, max) => String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, max);

  return {
    assessment,
    isSolutionRequest: parsed.is_solution_request === true,
    misconception: clip(parsed.misconception, 90),
    message: clip(parsed.message, 900),
    hintLevel: Math.max(0, Math.min(2, Number(parsed.hint_level) || 0)),
    evidence: clip(parsed.evidence, 400),
    nextStep: clip(parsed.next_step, 300),
  };
}

export async function askTutor({ system, user, signal }) {
  const { data, model } = await askStructured({
    system,
    user,
    schema: RESPONSE_SCHEMA,
    signal,
  });

  return { ...normalise(data), model, provider: 'gemini' };
}
