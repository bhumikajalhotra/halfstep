/**
 * Scripted safety net.
 *
 * Required by the brief: when the AI provider is unavailable or a request fails,
 * a rule-based fallback may keep the product usable — but it must be clearly
 * labelled and must never pretend to be the AI tutor. Nothing here evaluates the
 * learner; it only keeps the prescribed flow (hint, hint, reveal) intact.
 */

export const greetingMessage = () => ({
  kind: 'greeting',
  content:
    "Write your trace in the editor below. I'll read it and reply with one specific nudge, not the answer. Show each middle index you check, the value there, how the bounds move, and where you stop.",
});

export const REDIRECTS = {
  empty:
    "There's no trace yet. Start where the algorithm starts: what are your first low and high, and which index do you check?",
  injection:
    "I'll keep to the role of your tutor. Back to the array: which index would you check first for 31?",
  off_topic:
    "Let's keep to the search on this page. Which index would you check first for 31?",
};

/** Progressive, answer-free scripted hints used only during a provider outage. */
export const scriptedHint = (level) =>
  level <= 1
    ? 'Start with the boundaries. With low = 0 and high = 8, calculate mid = floor((low + high) / 2), then look at the value stored at that index. Is it smaller or larger than 31, and which half does that let you discard?'
    : 'Keep tracing from your new boundaries. Recalculate mid with the same formula, compare array[mid] with 31, and move exactly one boundary. Write each comparison down as a line — how many middle elements have you inspected by the time array[mid] equals 31?';

export const FALLBACK_NOTICE =
  'AI provider temporarily unavailable — showing a scripted fallback. Flow limits are still enforced by the app.';

export function defaultEvidence(state) {
  if (state.solutionShown) {
    return 'The worked solution was shown before you completed the trace on your own.';
  }
  if (state.hints > 0) {
    return 'You engaged with the problem and continued after feedback, but the full trace was not demonstrated without help.';
  }
  return 'No complete trace of the search was demonstrated in this run.';
}

export function defaultNextStep(state) {
  if (state.solutionShown) {
    return 'Restart the run and write the low, high and mid values for each iteration before checking the solution. Focus on the boundary update after each comparison.';
  }
  if (state.hints > 0) {
    return 'Retry the same array and aim to state every boundary update without a hint. Then trace a search for a target that is absent, such as 20, and explain why it terminates.';
  }
  return 'Trace a search for a target that is absent, such as 20, and explain exactly why low ends up greater than high.';
}
