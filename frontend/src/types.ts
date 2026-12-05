export type UnderstandingLabel = 'Demonstrated Understanding' | 'Developing' | 'Getting Started';

export type MessageKind =
  | 'greeting'
  | 'hint'
  | 'clarification'
  | 'redirect'
  | 'feedback'
  | 'solution'
  | 'notice';

export interface SolutionIteration {
  iteration: number;
  low: number;
  high: number;
  mid: number;
  value: number;
  decision: string;
}

export interface Solution {
  iterations: SolutionIteration[];
  final: { target: number; index: number; inspected: number; successful: boolean };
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
  practice: {
    array: number[];
    target: number;
    prompt: string;
    requiredElements: string[];
  };
  limits: { maxTurns: number; maxHints: number; maxClarifications: number };
}

export interface AttemptEntry {
  id: string;
  turn: number;
  text: string;
  kind: 'attempt' | 'solution';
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
