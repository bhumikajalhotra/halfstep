/**
 * The Concept Card is the single source of truth.
 * Every tutor response must be grounded in this material — no outside topics,
 * no invented algorithms, no extra learning content.
 */

export const PRACTICE = {
  array: [3, 8, 12, 17, 23, 31, 38, 42, 56],
  target: 31,
  prompt: 'Explain how Binary Search locates the target.',
  requiredElements: [
    'The initial values of low and high.',
    'The mid index and the array element at that index in every iteration.',
    'How low or high changes after each comparison.',
    'The final index at which the target is found.',
    'The number of middle elements inspected.',
  ],
};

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

/** Reference answer — revealed only when the flow authorises it. */
export const SOLUTION = {
  intro:
    'Here is the worked solution. Read it against your own attempt and notice where your trace diverged.',
  iterations: [
    { iteration: 1, low: 0, high: 8, mid: 4, value: 23, decision: '23 < 31, so low = mid + 1 = 5' },
    { iteration: 2, low: 5, high: 8, mid: 6, value: 38, decision: '38 > 31, so high = mid - 1 = 5' },
    { iteration: 3, low: 5, high: 5, mid: 5, value: 31, decision: 'array[5] = 31 — target found' },
  ],
  final: {
    target: 31,
    index: 5,
    inspected: 3,
    successful: true,
  },
  why:
    'Each comparison discards the half that cannot contain 31, so after three middle elements the search range collapses onto index 5. The loop would stop with low > high if the target were absent.',
};

export const GRADING = {
  correct:
    'Award "correct" only when the answer gives the mid sequence 4 → 6 → 5, the low/high updates (low becomes 5, then high becomes 5), the final index 5, and 3 middle elements inspected. Equivalent tables or wording are accepted.',
  partial:
    'Award "partial" when the learner shows some correct reasoning (for example the first mid or a correct direction) but at least one required element is missing, wrong, or unjustified.',
  incorrect:
    'Award "incorrect" when the reasoning is wrong at its core — for example describing a linear scan, starting low = 1, using an unsorted assumption, or claiming the wrong index.',
};

/** Never sent to the browser — only used to render the reveal on the server. */
export const solutionForClient = () => ({
  iterations: SOLUTION.iterations,
  final: SOLUTION.final,
  why: SOLUTION.why,
});

export const conceptCardForClient = () => ({
  title: CONCEPT.title,
  objective: CONCEPT.objective,
  sections: CONCEPT.sections,
  practice: PRACTICE,
  limits: { maxTurns: 3, maxHints: 2, maxClarifications: 1 },
});
