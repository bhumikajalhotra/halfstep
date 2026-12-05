import type { Exercise, TopicId } from '../types';

const RECENT_KEY = 'halfstep-recent-questions-v1';
const GENERATED_TOPICS: TopicId[] = ['midpoint', 'boundary', 'edges', 'missing'];

export function isGeneratedTopic(value: string): value is TopicId {
  return GENERATED_TOPICS.includes(value as TopicId);
}

export function topicForNewQuestion(exercise: Exercise | null | undefined): TopicId {
  if (exercise && isGeneratedTopic(exercise.topic)) return exercise.topic;
  return 'midpoint';
}

function readRecent(): Record<string, string[]> {
  try {
    const raw = localStorage.getItem(RECENT_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    return Object.fromEntries(
      Object.entries(parsed)
        .filter(([, value]) => Array.isArray(value))
        .map(([key, value]) => [key, (value as unknown[]).map(String).slice(0, 8)])
    );
  } catch {
    return {};
  }
}

export function recentSignatures(topic: string): string[] {
  return readRecent()[topic] ?? [];
}

export function rememberSignature(topic: string, signature: string) {
  try {
    const recent = readRecent();
    recent[topic] = [signature, ...(recent[topic] ?? []).filter((item) => item !== signature)].slice(
      0,
      8
    );
    localStorage.setItem(RECENT_KEY, JSON.stringify(recent));
  } catch {
    /* storage disabled — generation still varies because the server is random */
  }
}

/** Parse the comma/space separated custom array while preserving the raw draft. */
export function parseArrayInput(input: string): { array: number[]; error: string | null } {
  const raw = input.trim().replace(/^\[/, '').replace(/\]$/, '').trim();
  if (!raw) return { array: [], error: null };

  const parts = raw.split(/[\s,]+/).filter(Boolean);
  const values = parts.map((part) => Number(part));

  if (values.some((value) => !Number.isInteger(value))) {
    return { array: [], error: 'Use whole numbers only in the array.' };
  }
  if (values.length > 12) {
    return { array: [], error: 'Keep the array to 12 numbers or fewer.' };
  }
  for (let index = 1; index < values.length; index += 1) {
    if (values[index] <= values[index - 1]) {
      return {
        array: [],
        error: 'Array must be sorted in ascending order with distinct values.',
      };
    }
  }
  return { array: values, error: null };
}

export function formatArray(array: number[]): string {
  return array.length ? array.join(', ') : '[]';
}
