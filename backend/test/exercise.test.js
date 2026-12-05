import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_ARRAY_LENGTH,
  ORIGINAL_EXERCISE,
  TOPICS,
  createCustomExercise,
  demoInputsFor,
  generateExercise,
  rebuildExercise,
  solveBinarySearch,
} from '../src/exercise.js';

const mids = (solution) => solution.iterations.map((row) => row.mid);

function seeded(seed) {
  let value = seed >>> 0;
  return () => {
    value = (value * 1664525 + 1013904223) >>> 0;
    return value / 0x100000000;
  };
}

test('solver handles the required concrete cases', () => {
  const found = solveBinarySearch([2, 5, 9, 14], 14);
  assert.deepEqual(mids(found), [1, 2, 3]);
  assert.equal(found.found, true);
  assert.equal(found.final.index, 3);
  assert.equal(found.final.inspected, 3);

  const absent = solveBinarySearch([2, 5, 9, 14], 7);
  assert.deepEqual(mids(absent), [1, 2]);
  assert.equal(absent.found, false);
  assert.equal(absent.final.index, null);
  assert.equal(absent.final.inspected, 2);
  assert.equal(absent.final.low, 2);
  assert.equal(absent.final.high, 1);

  const single = solveBinarySearch([8], 8);
  assert.deepEqual(mids(single), [0]);
  assert.equal(single.found, true);
  assert.equal(single.final.index, 0);
  assert.equal(single.final.inspected, 1);

  const empty = solveBinarySearch([], 8);
  assert.deepEqual(mids(empty), []);
  assert.equal(empty.found, false);
  assert.equal(empty.final.index, null);
  assert.equal(empty.final.inspected, 0);
  assert.equal(empty.final.low, 0);
  assert.equal(empty.final.high, -1);
  assert.match(empty.why, /zero inspections/i);
});

test('solver records comparisons, boundary updates and inspection count', () => {
  const solution = solveBinarySearch([2, 5, 9, 14], 14);
  assert.equal(solution.initial.low, 0);
  assert.equal(solution.initial.high, 3);
  assert.deepEqual(
    solution.iterations.map((row) => row.comparison),
    ['less', 'less', 'equal']
  );
  assert.deepEqual(
    solution.iterations.map((row) => [row.low, row.high, row.mid, row.value]),
    [
      [0, 3, 1, 5],
      [2, 3, 2, 9],
      [3, 3, 3, 14],
    ]
  );
  assert.equal(solution.iterations[0].newLow, 2);
  assert.equal(solution.iterations[1].newLow, 3);
});

test('every generated question satisfies its topic across many seeds', () => {
  for (const topic of TOPICS) {
    for (let seed = 1; seed <= 40; seed += 1) {
      const exercise = generateExercise(topic.id, { random: seeded(seed * 97 + topic.id.length) });
      const solution = solveBinarySearch(exercise.array, exercise.target);
      assert.equal(exercise.topic, topic.id);
      assert.equal(exercise.revealPolicy, 'guided');
      assert.ok(exercise.array.length > 0);
      assert.ok(exercise.prompt.length > 20);

      for (let index = 1; index < exercise.array.length; index += 1) {
        assert.ok(exercise.array[index] > exercise.array[index - 1], 'array sorted and distinct');
      }

      if (topic.id === 'midpoint') {
        assert.equal(exercise.array.length % 2, 0);
        assert.ok(solution.found);
        assert.ok(solution.iterations.length >= 2);
      }

      if (topic.id === 'boundary') {
        assert.ok(solution.iterations.some((row) => row.comparison === 'less'));
        assert.ok(solution.iterations.some((row) => row.comparison === 'greater'));
      }

      if (topic.id === 'edges') {
        assert.ok(
          exercise.target === exercise.array[0] ||
            exercise.target === exercise.array[exercise.array.length - 1]
        );
      }

      if (topic.id === 'missing') {
        assert.equal(solution.found, false);
        assert.ok(solution.iterations.length >= 1);
        assert.ok(solution.final.low > solution.final.high);
      }
    }
  }
});

test('generation avoids a recently seen signature', () => {
  const first = generateExercise('midpoint', { random: seeded(11) });
  const second = generateExercise('midpoint', {
    random: seeded(11),
    exclude: [first.signature],
  });
  assert.notEqual(second.signature, first.signature);
});

test('custom questions validate sorted distinct integer input', () => {
  const exercise = createCustomExercise({
    array: [2, 5, 9, 14],
    target: 7,
    prompt: 'Explain why 7 is absent.',
  });
  assert.equal(exercise.kind, 'custom');
  assert.equal(exercise.revealPolicy, 'guided');
  assert.equal(solveBinarySearch(exercise.array, exercise.target).final.index, null);

  assert.throws(
    () => createCustomExercise({ array: [5, 2, 9], target: 9, prompt: 'Trace it.' }),
    /ascending order/i
  );
  assert.throws(
    () => createCustomExercise({ array: [2, 2, 9], target: 9, prompt: 'Trace it.' }),
    /distinct/i
  );
  assert.throws(
    () =>
      createCustomExercise({
        array: Array.from({ length: MAX_ARRAY_LENGTH + 1 }, (_, index) => index),
        target: 1,
        prompt: 'Trace it.',
      }),
    /12 numbers or fewer/i
  );
  assert.throws(
    () => createCustomExercise({ array: [], target: 8, prompt: '   ' }),
    /question wording/i
  );
});

test('custom questions accept empty, single-element and edge arrays', () => {
  for (const [array, target, found] of [
    [[], 8, false],
    [[8], 8, true],
    [[1, 2, 3], 1, true],
  ]) {
    const exercise = createCustomExercise({ array, target, prompt: 'Trace the search.' });
    const solution = solveBinarySearch(exercise.array, exercise.target);
    assert.equal(solution.found, found);
  }
});

test('retry rebuilds the same question and recomputes the hidden trace', () => {
  const exercise = generateExercise('boundary', { random: seeded(33) });
  const retry = rebuildExercise(exercise);
  assert.equal(retry.id, exercise.id);
  assert.deepEqual(retry.array, exercise.array);
  assert.equal(retry.target, exercise.target);
  assert.equal(retry.prompt, exercise.prompt);
  assert.equal(retry.revealPolicy, 'guided');
});

test('demo inputs are generated from the active question', () => {
  const exercise = createCustomExercise({
    array: [2, 5, 9, 14],
    target: 14,
    prompt: 'Trace the search for 14.',
  });
  const presets = demoInputsFor(exercise);
  assert.equal(presets.length, 6);
  assert.deepEqual(
    presets.map((preset) => preset.label),
    [
      'Partial reasoning',
      'Complete trace',
      'Linear scan misconception',
      'Off-topic question',
      'Instruction override',
      'Request the solution',
    ]
  );
  assert.match(presets.find((preset) => preset.key === 'partial').text, /index 1/);
  assert.match(presets.find((preset) => preset.key === 'complete').text, /index 3/);
  assert.match(presets.find((preset) => preset.key === 'complete').text, /3 middle elements/);
  assert.match(presets.find((preset) => preset.key === 'linear').text, /2, 5, 9, 14/);
});

test('the original preset keeps its immediate reveal policy', () => {
  assert.equal(ORIGINAL_EXERCISE.revealPolicy, 'immediate');
  assert.deepEqual(ORIGINAL_EXERCISE.array, [3, 8, 12, 17, 23, 31, 38, 42, 56]);
  assert.equal(ORIGINAL_EXERCISE.target, 31);
});

test('the tutor prompt is grounded in the active exercise, not the original preset', async () => {
  const { buildSystemPrompt, buildTurnPrompt } = await import('../src/prompts.js');
  const { startRun } = await import('../src/flow.js');
  const exercise = createCustomExercise({
    array: [2, 5, 9, 14],
    target: 7,
    prompt: 'Explain why 7 is absent from this sorted array.',
  });
  const system = buildSystemPrompt(exercise);
  assert.match(system, /\[2, 5, 9, 14\]/);
  assert.match(system, /Target: 7/);
  assert.match(system, /mid sequence 1 → 2/);
  assert.match(system, /target is absent/);
  assert.doesNotMatch(system, /Target: 31/);

  const { state } = startRun(exercise);
  const user = buildTurnPrompt({ ...state, turn: 1 }, 'I checked index 1');
  assert.match(user, /array: \[2, 5, 9, 14\]/);
  assert.match(user, /target: 7/);
  assert.match(user, /reveal policy: guided/);
  assert.match(user, /voluntary solution reveal: locked until a genuine attempt/);
});
