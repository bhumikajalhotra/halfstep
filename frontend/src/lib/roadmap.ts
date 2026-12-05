export type StageId = 'problem' | 'attempt' | 'revise' | 'replay' | 'review';
export type StageStatus = 'complete' | 'active' | 'upcoming' | 'skipped';

export interface RoadmapStage {
  id: StageId;
  label: string;
  status: StageStatus;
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

/**
 * The roadmap is a projection of real tutoring events, not a second counter.
 * Turns and hints stay in the ProgressRail; this only describes where the run is.
 */
export function deriveRoadmap({
  attempts,
  hints,
  clarificationUsed,
  completed,
  solutionShown,
  correct,
  reviewOpened,
}: RoadmapInput): RoadmapStage[] {
  const usedHelp = hints > 0 || clarificationUsed;

  const statuses: Record<StageId, StageStatus> = {
    problem: attempts > 0 || completed ? 'complete' : 'active',
    attempt: 'upcoming',
    revise: 'upcoming',
    replay: 'upcoming',
    review: 'upcoming',
  };

  if (correct) {
    statuses.attempt = 'complete';
    statuses.revise = usedHelp ? 'complete' : 'skipped';
    statuses.replay = 'skipped';
    statuses.review = 'active';
  } else if (solutionShown) {
    statuses.attempt = attempts > 0 ? 'complete' : 'skipped';
    statuses.revise = usedHelp ? 'complete' : 'skipped';
    statuses.replay = reviewOpened ? 'complete' : 'active';
    statuses.review = reviewOpened ? 'active' : 'upcoming';
  } else if (usedHelp) {
    statuses.attempt = 'complete';
    statuses.revise = 'active';
  } else if (attempts > 0) {
    statuses.attempt = 'active';
  }

  return ORDER.map((id) => ({
    id,
    label: META[id].label,
    status: statuses[id],
    targetId: META[id].targetId,
    disabled:
      (id === 'revise' && !usedHelp) ||
      (id === 'replay' && !solutionShown) ||
      (id === 'review' && !correct && !solutionShown),
  }));
}

export function activeStage(stages: RoadmapStage[]): RoadmapStage {
  return (
    stages.find((stage) => stage.status === 'active') ??
    [...stages].reverse().find((stage) => stage.status === 'complete') ??
    stages[0]
  );
}

/**
 * Pick the replay step that matches the learner's documented gap so the Review
 * action lands on the comparison they need to see, not always step one.
 */
export function relevantReplayStep(gap: string | undefined): number {
  const text = (gap ?? '').toLowerCase();

  if (/final|index|inspect|elements|count/.test(text)) return 3;
  if (/boundary|low|high|first mid|first comparison|start/.test(text)) return 1;
  if (/second|later|remaining|iteration 2/.test(text)) return 2;
  return 1;
}
