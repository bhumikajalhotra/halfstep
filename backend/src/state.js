import crypto from 'node:crypto';
import { getConfig } from './config.js';

/**
 * Stateless run state.
 *
 * The server does not keep a session store. Every counter the flow depends on
 * (turn, hints, clarification, solution) is signed with HMAC-SHA256 and handed
 * back to the client as an opaque token. That makes the API safe on serverless
 * hosting (no shared memory) and stops a learner from editing counters in
 * devtools — the signature fails and the run is rejected.
 */

const TTL_MS = 1000 * 60 * 60 * 2; // a run is valid for 2 hours

const b64 = (buf) => Buffer.from(buf).toString('base64url');

export function signState(state, secret = getConfig().stateSecret) {
  const payload = b64(JSON.stringify({ ...state, exp: state.exp || Date.now() + TTL_MS }));
  const sig = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

export function verifyState(token, secret = getConfig().stateSecret) {
  if (typeof token !== 'string' || token.length > 20000) return null;
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return null;

  const expected = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  const a = Buffer.from(sig);
  const bBuffer = Buffer.from(expected);
  if (a.length !== bBuffer.length || !crypto.timingSafeEqual(a, bBuffer)) return null;

  try {
    const state = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!state || typeof state !== 'object') return null;
    if (!Number.isFinite(state.exp) || state.exp < Date.now()) return null;
    return state;
  } catch {
    return null;
  }
}

/** Everything the browser may see about a run — never the hidden history payload. */
export function publicState(state) {
  return {
    runId: state.runId,
    turn: state.turn,
    hints: state.hints,
    clarificationUsed: state.clarificationUsed,
    solutionShown: state.solutionShown,
    status: state.status,
    label: state.label || null,
    exercise: state.exercise,
    revealPolicy: state.revealPolicy,
    attemptEligible: Boolean(state.attemptEligible),
  };
}
