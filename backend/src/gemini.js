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

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function callOnce({ model, apiKey, system, user, signal }) {
  const cfg = getConfig();
  const url = `${ENDPOINT}/${encodeURIComponent(model)}:generateContent`;

  const body = {
    systemInstruction: { parts: [{ text: system }] },
    contents: [{ role: 'user', parts: [{ text: user }] }],
    generationConfig: {
      temperature: 0.35,
      topP: 0.9,
      maxOutputTokens: 1200,
      responseMimeType: 'application/json',
      responseSchema: RESPONSE_SCHEMA,
      ...(/gemini-(2\.5|3|4)/.test(model) ? { thinkingConfig: { thinkingBudget: 0 } } : {}),
    },
  };

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
    body: JSON.stringify(body),
    signal: signal ?? AbortSignal.timeout(cfg.timeoutMs),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    const retryable = res.status === 429 || res.status >= 500 || res.status === 408;
    throw new ProviderError(`Gemini ${res.status}: ${text.slice(0, 300)}`, {
      status: res.status,
      retryable,
    });
  }

  const data = await res.json();
  const candidate = data?.candidates?.[0];
  const parts = candidate?.content?.parts || [];
  const raw = parts.map((p) => p.text || '').join('').trim();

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

function normalise(parsed) {
  const allowed = new Set(['correct', 'partial', 'incorrect', 'off_topic', 'clarify']);
  const assessment = allowed.has(String(parsed.assessment)) ? parsed.assessment : 'partial';
  const clip = (v, n) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n);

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

/**
 * Ask the tutor model for a structured assessment.
 * Retries once per model, tries the fallback model on 404, then throws so the
 * caller can serve the clearly-labelled scripted fallback.
 */
export async function askTutor({ system, user, signal }) {
  const cfg = getConfig();
  if (!cfg.apiKey) throw new ProviderError('GEMINI_API_KEY is not configured', { retryable: false });

  const models = [...new Set([cfg.model, cfg.fallbackModel].filter(Boolean))];
  let lastError;

  for (const model of models) {
    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        const raw = await callOnce({ model, apiKey: cfg.apiKey, system, user, signal });
        return { ...normalise(extractJson(raw)), model, provider: 'gemini' };
      } catch (err) {
        lastError = err;
        if (err?.status === 404) break; // model unavailable, try the next one
        if (err?.retryable === false) throw err;
        if (attempt === 0) await sleep(400);
      }
    }
  }

  throw lastError ?? new ProviderError('Unknown provider failure');
}
