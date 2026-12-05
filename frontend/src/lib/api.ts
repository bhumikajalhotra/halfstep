import type {
  CodeDraft,
  CodeLanguage,
  ConceptCard,
  DemoPreset,
  Exercise,
  RunView,
  TraceDraft,
  TurnResponse,
} from '../types';

const BASE = (import.meta.env.VITE_API_URL ?? '').replace(/\/+$/, '');

export class ApiError extends Error {
  status: number;
  code?: string;

  constructor(status: number, code: string | undefined, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${BASE}${path}`, {
      ...init,
      headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
    });
  } catch {
    throw new ApiError(
      0,
      'network_error',
      'Could not reach the tutor service. Check your connection and that the backend is running.'
    );
  }

  const data = (await response.json().catch(() => null)) as
    | { error?: string; message?: string }
    | null;

  if (!response.ok) {
    throw new ApiError(
      response.status,
      data?.error,
      data?.message || 'Something went wrong. Please try again.'
    );
  }

  return data as T;
}

export interface Health {
  ok: boolean;
  model: string;
  aiConfigured: boolean;
}

export interface MessagePayload {
  token: string;
  message: string;
  trace: TraceDraft | null;
  code: CodeDraft | null;
  replyLanguage: string;
}

export interface ConvertResponse {
  code?: string;
  needsMore?: boolean;
  message?: string;
}

export type StartPayload =
  | { mode?: 'original' }
  | { mode: 'generated'; topic: string; exclude?: string[] }
  | { mode: 'custom'; array: number[]; target: number; prompt: string }
  | { mode: 'retry'; exercise: Exercise };

export interface DemoInputsResponse {
  presets: DemoPreset[];
}

export const api = {
  card: () => request<ConceptCard>('/api/concept-card'),
  health: () => request<Health>('/api/health'),

  start: (payload: StartPayload = { mode: 'original' }) =>
    request<TurnResponse>('/api/run', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  demoInputs: (token: string) =>
    request<DemoInputsResponse>('/api/run/demo-inputs', {
      method: 'POST',
      body: JSON.stringify({ token }),
    }),

  message: (payload: MessagePayload) =>
    request<TurnResponse>('/api/run/message', {
      method: 'POST',
      body: JSON.stringify({
        token: payload.token,
        message: payload.message,
        trace: payload.trace,
        code: payload.code,
        replyLanguage: payload.replyLanguage,
      }),
    }),

  solution: (token: string, replyLanguage: string) =>
    request<TurnResponse>('/api/run/solution', {
      method: 'POST',
      body: JSON.stringify({ token, replyLanguage }),
    }),

  runState: (token: string) =>
    request<{ state: RunView }>('/api/run/state', {
      method: 'POST',
      body: JSON.stringify({ token }),
    }),

  convert: (code: string, from: CodeLanguage, to: CodeLanguage) =>
    request<ConvertResponse>('/api/convert', {
      method: 'POST',
      body: JSON.stringify({ code, from, to }),
    }),
};
