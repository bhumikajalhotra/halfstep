export type UnderstandingLabel = 'Demonstrated Understanding' | 'Developing' | 'Getting Started';

export type MessageKind =
  | 'greeting'
  | 'hint'
  | 'clarification'
  | 'redirect'
  | 'feedback'
  | 'solution'
  | 'notice';

export type TopicId = 'midpoint' | 'boundary' | 'edges' | 'missing';
export type ExerciseTopic = TopicId | 'custom' | 'original';
export type ExerciseKind = 'original' | 'generated' | 'custom';
export type RevealPolicy = 'immediate' | 'guided';

export interface Exercise {
  id: string;
  kind: ExerciseKind;
  topic: ExerciseTopic;
  topicLabel: string;
  prompt: string;
  array: number[];
  target: number;
  requiredElements: string[];
  revealPolicy: RevealPolicy;
  signature: string;
}

export interface Topic {
  id: TopicId;
  label: string;
  description: string;
}

export interface SolutionIteration {
  iteration: number;
  low: number;
  high: number;
  mid: number;
  value: number;
  comparison: 'less' | 'greater' | 'equal';
  newLow: number | null;
  newHigh: number | null;
  found: boolean;
  decision: string;
}

export interface Solution {
  iterations: SolutionIteration[];
  final: {
    low: number;
    high: number;
    index: number | null;
    inspected: number;
    successful: boolean;
  };
  why: string;
}

export interface TutorMessage {
  role: 'tutor';
  kind: MessageKind;
  content: string;
  hintLevel?: number;
  misconception?: string;
  solution?: Solution;
  degraded?: boolean;
  notice?: string;
  tone?: string;
}

export interface RunView {
  runId: string;
  turn: number;
  hints: number;
  clarificationUsed: boolean;
  solutionShown: boolean;
  status: 'active' | 'completed';
  label: UnderstandingLabel | null;
  exercise: Exercise;
  revealPolicy: RevealPolicy;
  attemptEligible: boolean;
}

export interface Summary {
  label: UnderstandingLabel;
  reason: string;
  evidence: string;
  nextStep: string;
  gap?: string;
}

export interface TurnResponse {
  token: string;
  state: RunView;
  messages: TutorMessage[];
  summary: Summary | null;
  meta?: { degraded?: boolean; guarded?: string; model?: string };
}

export interface ConceptSection {
  heading: string;
  body?: string;
  steps?: string[];
  bullets?: string[];
}

export interface ConceptCard {
  title: string;
  objective: string;
  sections: ConceptSection[];
  practice: Exercise;
  topics: Topic[];
  original: Exercise;
  limits: { maxTurns: number; maxHints: number; maxClarifications: number };
}

export interface ChatItem {
  id: string;
  role: 'learner' | 'tutor';
  kind: MessageKind;
  content: string;
  hintLevel?: number;
  misconception?: string;
  solution?: Solution;
  degraded?: boolean;
}

/* ----------------------------- Live trace ----------------------------- */

export type CodeLanguage = 'cpp' | 'python' | 'java' | 'javascript';
export type DecisionKind = '' | 'new-low' | 'new-high' | 'found';

export interface TraceRow {
  id: string;
  low: string;
  high: string;
  mid: string;
  value: string;
  decision: DecisionKind;
  decisionValue: string;
}

export interface TraceDraft {
  rows: TraceRow[];
  finalIndex: string;
  inspected: string;
}

export interface CodeDraft {
  language: CodeLanguage;
  code: string;
}

export interface Submission {
  id: string;
  turn: number;
  text: string;
  rows: TraceRow[];
  finalIndex: string;
  inspected: string;
  code: CodeDraft | null;
  kind: 'attempt' | 'solution';
}

export interface DemoPreset {
  key: string;
  label: string;
  text: string;
}

/* ---------------------------- Preferences ---------------------------- */

export type ReplyMode = 'auto' | 'explicit';

export interface ReplyPreference {
  mode: ReplyMode;
  language: string;
  custom?: string;
}
