/**
 * The Concept Card is the single source of truth for the topic. The active
 * practice question is supplied separately by the signed run state.
 */

import {
  ORIGINAL_EXERCISE,
  TOPICS,
  publicExercise,
  solveBinarySearch,
} from './exercise.js';

export const PRACTICE = publicExercise(ORIGINAL_EXERCISE);

export const CONCEPT = {
  title: 'Binary Search',
  objective:
    'Explain how Binary Search works on a sorted array, trace the changes to its search boundaries, and identify the position of a target element.',
  sections: [
    {
      heading: 'What is Binary Search?',
      body: 'An efficient searching algorithm used to find an element in a sorted collection. Instead of checking every element one by one, it repeatedly divides the search range into two halves.',
    },
    {
      heading: 'How does it work?',
      steps: [
        'Initialise low to the first index and high to the last index.',
        'Calculate the middle index: mid = floor((low + high) / 2).',
        'Compare the middle element with the target.',
        'If equal, the element has been found.',
        'If the middle element is smaller than the target, search the right half: low = mid + 1.',
        'If the middle element is greater than the target, search the left half: high = mid - 1.',
        'Repeat while low <= high.',
        'If low > high, the target is not present.',
      ],
    },
    {
      heading: 'Important points',
      bullets: [
        'The input must be sorted in ascending order.',
        'Array indexing starts from zero.',
        'Each iteration eliminates approximately half of the remaining search range.',
        'Time complexity: O(log n).',
        'Auxiliary space for the iterative approach: O(1).',
        'All array elements are distinct.',
      ],
    },
  ],
};

/** Reference answer for the original preset — kept for documentation/tests. */
const originalSolution = solveBinarySearch(ORIGINAL_EXERCISE.array, ORIGINAL_EXERCISE.target);

export const SOLUTION = {
  intro:
    'Here is the worked solution. Read it against your own attempt and notice where your trace diverged.',
  iterations: originalSolution.iterations,
  final: originalSolution.final,
  why: originalSolution.why,
};

export const conceptCardForClient = () => ({
  title: CONCEPT.title,
  objective: CONCEPT.objective,
  sections: CONCEPT.sections,
  practice: PRACTICE,
  topics: TOPICS,
  original: PRACTICE,
  limits: { maxTurns: 3, maxHints: 2, maxClarifications: 1 },
});
