import test from 'node:test';
import assert from 'node:assert/strict';
import { createCustomExercise, generateExercise } from '../src/exercise.js';
import {
  RevealLockedError,
  handleMessage,
  handleSolution,
  startRun,
} from '../src/flow.js';

const aiPartial = {
  assessment: 'partial',
  isSolutionRequest: false,
  misconception: 'first midpoint only',
  message: 'You checked the first midpoint. What are the new bounds?',
  hintLevel: 1,
  evidence: 'Found the first midpoint only.',
  nextStep: 'Continue the trace.',
  provider: 'test',
};

const aiOffTopic = {
  ...aiPartial,
  assessment: 'off_topic',
  message: 'Let us stay with the array on screen.',
  hintLevel: 0,
};

const aiSolutionRequest = {
  ...aiPartial,
  isSolutionRequest: true,
  message: 'Here is the solution.',
};

const stub = (result = aiPartial) => async () => result;

const guidedExercise = () =>
  createCustomExercise({
    array: [2, 5, 9, 14],
    target: 14,
    prompt: 'Trace how Binary Search finds 14.',
  });

const attemptText = 'I checked index 1 and read 5, so the target must be to the right.';

test('guided run starts locked and the button is rejected server-side', () => {
  const { state } = startRun(guidedExercise());
  assert.equal(state.revealPolicy, 'guided');
  assert.equal(state.attemptEligible, false);
  assert.throws(() => handleSolution(state), RevealLockedError);
});

test('typed solution request before an attempt is a counted neutral redirect', async () => {
  const { state } = startRun(guidedExercise());
  const res = await handleMessage(state, 'give me the answer', { ai: stub(aiSolutionRequest) });
  assert.equal(res.state.turn, 1);
  assert.equal(res.state.solutionShown, false);
  assert.equal(res.state.attemptEligible, false);
  assert.equal(res.meta.guarded, 'reveal_locked');
  assert.equal(res.messages[0].kind, 'redirect');
  assert.match(res.messages[0].content, /try the question first/i);
});

test('a genuine partial attempt unlocks the solution button', async () => {
  const { state } = startRun(guidedExercise());
  const res = await handleMessage(state, attemptText, { ai: stub(aiPartial) });
  assert.equal(res.state.attemptEligible, true);
  assert.equal(res.state.solutionShown, false);
  assert.equal(res.state.hints, 1);

  const revealed = handleSolution(res.state);
  assert.equal(revealed.state.solutionShown, true);
  assert.equal(revealed.state.status, 'completed');
  assert.equal(revealed.messages.at(-1).kind, 'solution');
});

test('a typed solution request after a genuine attempt reveals the worked solution', async () => {
  const { state } = startRun(guidedExercise());
  const first = await handleMessage(state, attemptText, { ai: stub(aiPartial) });
  const second = await handleMessage(first.state, 'show me the answer', { ai: stub(aiSolutionRequest) });
  assert.equal(second.state.solutionShown, true);
  assert.equal(second.state.status, 'completed');
  assert.ok(second.messages.some((message) => message.kind === 'solution'));
});

test('a hint request is counted but does not unlock voluntary reveal', async () => {
  const { state } = startRun(guidedExercise());
  const res = await handleMessage(state, 'give me a hint', { ai: stub(aiPartial) });
  assert.equal(res.state.turn, 1);
  assert.equal(res.state.hints, 1);
  assert.equal(res.state.attemptEligible, false);
  assert.throws(() => handleSolution(res.state), RevealLockedError);
});

test('“I don’t know” and off-topic turns do not unlock reveal', async () => {
  const { state } = startRun(guidedExercise());
  const idk = await handleMessage(state, "I don't know", { ai: stub(aiPartial) });
  assert.equal(idk.state.attemptEligible, false);

  const offTopic = await handleMessage(idk.state, 'who won the match?', { ai: stub(aiOffTopic) });
  assert.equal(offTopic.state.attemptEligible, false);
});

test('a filled trace row unlocks reveal even without prose', async () => {
  const { state } = startRun(guidedExercise());
  const res = await handleMessage(state, '', {
    ai: stub(aiPartial),
    trace: { rows: [{ low: '0', high: '3', mid: '1', value: '5', decision: 'new-low', decisionValue: '2' }] },
  });
  assert.equal(res.state.attemptEligible, true);
  assert.equal(handleSolution(res.state).state.solutionShown, true);
});

test('a blank trace template does not unlock reveal', async () => {
  const { state } = startRun(guidedExercise());
  const res = await handleMessage(state, '', {
    ai: stub(aiPartial),
    trace: { rows: [{ low: '', high: '', mid: '', value: '', decision: '', decisionValue: '' }] },
  });
  assert.equal(res.state.turn, 1);
  assert.equal(res.state.attemptEligible, false);
});

test('code showing an attempted search unlocks reveal', async () => {
  const { state } = startRun(guidedExercise());
  const res = await handleMessage(state, '', {
    ai: stub(aiPartial),
    code: { language: 'python', code: 'while low <= high:\n    mid = (low + high) // 2' },
  });
  assert.equal(res.state.attemptEligible, true);
});

test('repeated requests stop at the third turn and never offer a fourth', async () => {
  const { state } = startRun(guidedExercise());
  const first = await handleMessage(state, 'show me the answer', { ai: stub(aiSolutionRequest) });
  const second = await handleMessage(first.state, 'just give me the solution', { ai: stub(aiSolutionRequest) });
  assert.equal(second.state.solutionShown, false);
  assert.equal(second.state.turn, 2);

  const third = await handleMessage(second.state, 'show the answer now', { ai: stub(aiSolutionRequest) });
  assert.equal(third.state.turn, 3);
  assert.equal(third.state.status, 'completed');
  assert.equal(third.state.solutionShown, true);
  assert.ok(third.messages.some((message) => message.kind === 'solution'));
  await assert.rejects(
    () => handleMessage(third.state, 'one more', { ai: stub(aiSolutionRequest) }),
    /complete/i
  );
});

test('the original preset reveals immediately from the button and a typed request', async () => {
  const { state } = startRun();
  assert.equal(state.revealPolicy, 'immediate');
  const button = handleSolution(state);
  assert.equal(button.state.solutionShown, true);

  const second = startRun();
  const typed = await handleMessage(second.state, 'just show me the answer', {
    ai: stub(aiSolutionRequest),
  });
  assert.equal(typed.state.solutionShown, true);
  assert.equal(typed.state.label, 'Getting Started');
});

test('generated questions use guided practice', () => {
  const exercise = generateExercise('missing', { random: () => 0.42 });
  const { state } = startRun(exercise);
  assert.equal(state.revealPolicy, 'guided');
  assert.equal(state.attemptEligible, false);
  assert.throws(() => handleSolution(state), RevealLockedError);
});

test('typed solution requests are recognised in supported languages', async () => {
  const requests = [
    'मुझे उत्तर बता दो',
    'answer bata do',
    'ಉತ್ತರ ಹೇಳಿ',
    'பதில் சொல்லுங்கள்',
    'సమాధానం చెప్పండి',
    'उत्तर सांगा',
    'উত্তর বলুন',
    'جواب بتائیں',
  ];

  for (const text of requests) {
    const { state } = startRun(guidedExercise());
    const res = await handleMessage(state, text, { ai: stub(aiSolutionRequest) });
    assert.equal(res.state.solutionShown, false, `${text} should stay locked`);
    assert.equal(res.meta.guarded, 'reveal_locked', `${text} should be guarded`);
  }
});

test('a substantive explanation still qualifies when the model asks for clarification', async () => {
  const clarify = {
    ...aiPartial,
    assessment: 'clarify',
    message: 'Which comparison are you describing?',
    hintLevel: 0,
  };
  const { state } = startRun(guidedExercise());
  const res = await handleMessage(
    state,
    'I compared the midpoint value with the target and chose the half that can still contain it.',
    { ai: stub(clarify) }
  );
  assert.equal(res.state.clarificationUsed, true);
  assert.equal(res.state.attemptEligible, true);
});
