export type StageId = 'problem' | 'attempt' | 'revise' | 'replay' | 'review';
export type StageState = 'current' | 'visited' | 'skipped' | 'available' | 'upcoming';

export interface LearningStage {
  id: StageId;
  label: string;
  state: StageState;
  targetId: string;
  disabled: boolean;
}

export interface RoadmapInput {
  attempts: number;
  hints: number;
  clarificationUsed: boolean;
  completed: boolean;
  solutionShown: boolean;
  correct: boolean;
  reviewOpened: boolean;
}

const META: Record<StageId, { label: string; targetId: string }> = {
  problem: { label: 'Problem', targetId: 'stage-problem' },
  attempt: { label: 'Attempt', targetId: 'stage-attempt' },
  revise: { label: 'Revise', targetId: 'stage-revise' },
  replay: { label: 'Replay', targetId: 'search-rail' },
  review: { label: 'Review', targetId: 'stage-review' },
};

const ORDER: StageId[] = ['problem', 'attempt', 'revise', 'replay', 'review'];

export const STATE_LABEL: Record<StageState, string> = {
  current: 'Current',
  visited: 'Visited',
  skipped: 'Skipped',
  available: 'Available',
  upcoming: 'Upcoming',
};

/**
 * The learning path is a projection of real tutoring events. It never
 * duplicates the turn/hint counters and never drives the tutoring flow.
 */
export function deriveStages({
  attempts,
  hints,
  clarificationUsed,
  completed,
  solutionShown,
  correct,
  reviewOpened,
}: RoadmapInput): LearningStage[] {
  const usedHelp = hints > 0 || clarificationUsed;

  const state: Record<StageId, StageState> = {
    problem: attempts > 0 || completed ? 'visited' : 'current',
    attempt: 'available',
    revise: 'upcoming',
    replay: 'upcoming',
    review: 'upcoming',
  };

  if (correct) {
    state.attempt = attempts > 0 ? 'visited' : 'skipped';
    state.revise = usedHelp ? 'visited' : 'skipped';
    state.replay = 'skipped';
    state.review = 'current';
  } else if (solutionShown) {
    state.attempt = attempts > 0 ? 'visited' : 'skipped';
    state.revise = usedHelp ? 'visited' : 'skipped';
    state.replay = reviewOpened ? 'visited' : 'current';
    state.review = reviewOpened ? 'current' : 'available';
  } else if (usedHelp) {
    state.attempt = attempts > 0 ? 'visited' : 'upcoming';
    state.revise = 'current';
  } else if (attempts > 0) {
    state.attempt = 'current';
  }

  return ORDER.map((id) => ({
    id,
    label: META[id].label,
    state: state[id],
    targetId: META[id].targetId,
    disabled:
      state[id] === 'skipped' ||
      state[id] === 'upcoming' ||
      (id === 'revise' && !usedHelp) ||
      (id === 'replay' && !solutionShown) ||
      (id === 'review' && !completed),
  }));
}

export function currentStage(stages: LearningStage[]): LearningStage {
  return (
    stages.find((stage) => stage.state === 'current') ??
    [...stages].reverse().find((stage) => stage.state === 'visited') ??
    stages[0]
  );
}

/**
 * Pick the replay step that matches the learner's documented gap so Review
 * lands on the comparison they need to see, not always step one.
 */
export function relevantReplayStep(gap: string | undefined): number {
  const text = (gap ?? '').toLowerCase();

  if (/final|index|inspect|elements|count/.test(text)) return 3;
  if (/boundary|low|high|first mid|first comparison|start/.test(text)) return 1;
  if (/second|later|remaining|iteration 2/.test(text)) return 2;
  return 1;
}
