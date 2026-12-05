import test from 'node:test';
import assert from 'node:assert/strict';
import { publicState, signState, verifyState } from '../src/state.js';

const secret = 'test-secret';

test('signed state round-trips', () => {
  const state = { runId: 'r1', turn: 1, hints: 0, status: 'active', exp: Date.now() + 10_000 };
  const token = signState(state, secret);
  const back = verifyState(token, secret);
  assert.equal(back.runId, 'r1');
  assert.equal(back.turn, 1);
});

test('tampered counters are rejected', () => {
  const state = { runId: 'r1', turn: 1, hints: 0, status: 'active', exp: Date.now() + 10_000 };
  const token = signState(state, secret);
  const [payload, sig] = token.split('.');
  const forged = Buffer.from(JSON.stringify({ ...state, turn: 0, hints: 2 })).toString('base64url');
  assert.equal(verifyState(`${forged}.${sig}`, secret), null);
  assert.equal(verifyState(`${payload}.${sig}x`, secret), null);
});

test('wrong secret is rejected', () => {
  const token = signState({ runId: 'r1', exp: Date.now() + 10_000 }, secret);
  assert.equal(verifyState(token, 'other-secret'), null);
});

test('expired state is rejected', () => {
  const token = signState({ runId: 'r1', exp: Date.now() - 1 }, secret);
  assert.equal(verifyState(token, secret), null);
});

test('garbage tokens are rejected without throwing', () => {
  assert.equal(verifyState('', secret), null);
  assert.equal(verifyState('nope', secret), null);
  assert.equal(verifyState(12345, secret), null);
  assert.equal(verifyState('a.b.c', secret), null);
});

test('public state never exposes the hidden history', () => {
  const view = publicState({
    runId: 'r1',
    turn: 2,
    hints: 1,
    clarificationUsed: false,
    solutionShown: false,
    status: 'active',
    label: null,
    history: [{ role: 'tutor', content: 'secret hidden prompt' }],
  });
  assert.deepEqual(Object.keys(view).sort(), [
    'attemptEligible',
    'clarificationUsed',
    'exercise',
    'hints',
    'label',
    'revealPolicy',
    'runId',
    'solutionShown',
    'status',
    'turn',
  ]);
});
