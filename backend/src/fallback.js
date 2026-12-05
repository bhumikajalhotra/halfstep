/**
 * Scripted safety net.
 *
 * Required by the brief: when the AI provider is unavailable or a request fails,
 * a rule-based fallback may keep the product usable — but it must be clearly
 * labelled and must never pretend to be the AI tutor. Nothing here evaluates the
 * learner; it only keeps the prescribed flow (hint, hint, reveal) intact.
 */

export const greetingMessage = (exercise) => {
  const target = exercise?.target ?? 'the target';
  return {
    kind: 'greeting',
    content: `Write your trace in the editor below. I'll read it and reply with one specific nudge, not the answer. Show each middle index you check for ${target}, the value there, how the bounds move, and where you stop.`,
  };
};

export const FALLBACK_NOTICE =
  'AI provider temporarily unavailable — showing a scripted fallback. Flow limits are still enforced by the app.';

/** Progressive, answer-free scripted hints used only during a provider outage. */
export const scriptedHint = (level, exercise) => {
  const array = exercise?.array ?? [];
  const target = exercise?.target ?? 'the target';
  const high = array.length - 1;
  const mid = Math.floor((0 + high) / 2);

  if (array.length === 0) {
    return level <= 1
      ? 'Start with the boundaries. What are low and high when the array has no elements, and does the loop condition low <= high hold?'
      : 'If the first loop check already fails, how many middle elements were inspected before the search stopped?';
  }

  if (level <= 1) {
    return `Start with the boundaries. With low = 0 and high = ${high}, calculate mid = floor((low + high) / 2), then look at the value stored at that index. Is it smaller or larger than ${target}, and which half does that let you discard?`;
  }

  return `Keep tracing from your new boundaries. Recalculate mid with the same formula, compare array[mid] with ${target}, and move exactly one boundary. Write each comparison down as a line — how many middle elements have you inspected by the time the search stops${
    mid >= 0 ? ` (your first midpoint was index ${mid})` : ''
  }?`;
};

export function defaultEvidence(state) {
  if (state.solutionShown) {
    return 'The worked solution was shown before you completed the trace on your own.';
  }
  if (state.hints > 0) {
    return 'You engaged with the problem and continued after feedback, but the full trace was not demonstrated without help.';
  }
  return 'No complete trace of the search was demonstrated in this run.';
}

export function defaultNextStep(state, exercise) {
  const target = exercise?.target ?? 'the target';
  const absent = exercise && !exercise.array.includes(target);

  if (state.solutionShown) {
    return `Restart the same question and write the low, high and mid values for each iteration before checking the solution. Focus on the boundary update after each comparison for target ${target}.`;
  }
  if (state.hints > 0) {
    return `Retry the same array and aim to state every boundary update without a hint. Then trace a search for a target that is ${
      absent ? 'present' : 'absent'
    } and explain how the loop ends.`;
  }
  return `Trace the search for target ${target} again and explain exactly why the loop stops where it does.`;
}
