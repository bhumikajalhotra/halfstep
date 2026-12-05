import { askStructured } from './gemini.js';

export const CODE_LANGUAGES = {
  cpp: 'C++',
  python: 'Python',
  java: 'Java',
  javascript: 'JavaScript',
};

const CONVERT_SCHEMA = {
  type: 'OBJECT',
  properties: {
    code: { type: 'STRING' },
    needs_more: { type: 'BOOLEAN' },
    message: { type: 'STRING' },
  },
  required: ['code', 'needs_more', 'message'],
  propertyOrdering: ['code', 'needs_more', 'message'],
};

const clip = (value, max) => String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, max);

const stripFences = (value) =>
  String(value ?? '')
    .replace(/^\s*```[a-zA-Z+#]*\s*/i, '')
    .replace(/\s*```\s*$/, '')
    .trim();

const TRANSLATOR_SYSTEM = `You are a faithful code translator. You are NOT a tutor.

## Your only job
Translate the learner's program from the source language to the target language.

## Fidelity rules
1. Translate the algorithm that is actually written, not the algorithm that would be correct.
2. Preserve its loop structure, comparison choices, boundary updates, variable names where reasonable, and return behaviour.
3. Preserve logical mistakes. If the learner wrote a linear scan, the translation must still be a linear scan. Never fix, improve, optimise, or complete the algorithm.
4. Preserve comments that carry meaning; do not add teaching comments.
5. Do not explain the code, do not mention Binary Search, and do not provide hints, answers, or next steps. Never reveal the official trace.
6. Output the complete translated program in the "code" field, ready to compile or run.

## When to ask for more
If the input is empty, truncated, or too ambiguous to translate faithfully (for example a function body with missing braces or a fragment with no entry point), set "needs_more" to true, leave "code" empty, and put one short request for the missing code in "message". Do not guess.

Otherwise set "needs_more" to false, "message" to an empty string, and return the translation in "code".

Return only the JSON object.`;

export async function convertCode({ code, from, to }) {
  const source = CODE_LANGUAGES[from];
  const target = CODE_LANGUAGES[to];

  if (!source || !target) {
    const error = new Error('Unsupported language');
    error.status = 400;
    throw error;
  }

  const user = [
    `Source language: ${source}`,
    `Target language: ${target}`,
    '',
    'Learner code:',
    '```',
    code,
    '```',
    '',
    'Translate it exactly, preserving mistakes. Return the JSON object.',
  ].join('\n');

  const { data } = await askStructured({
    system: TRANSLATOR_SYSTEM,
    user,
    schema: CONVERT_SCHEMA,
    temperature: 0.15,
    maxOutputTokens: 3000,
  });

  if (data.needs_more === true) {
    return {
      needsMore: true,
      message:
        clip(data.message, 220) ||
        'I need the complete code before translating. Please paste the full function or program.',
    };
  }

  const translated = stripFences(data.code);

  if (!translated) {
    return {
      needsMore: true,
      message:
        'The code was too incomplete to translate faithfully. Please paste the full program and try again.',
    };
  }

  return { code: translated.slice(0, 8000) };
}
