import type { ConceptCard, TurnResponse } from '../types';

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
  let res: Response;
  try {
    res = await fetch(`${BASE}${path}`, {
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

  const data = (await res.json().catch(() => null)) as { error?: string; message?: string } | null;

  if (!res.ok) {
    throw new ApiError(res.status, data?.error, data?.message || 'Something went wrong. Please try again.');
  }

  return data as T;
}

export interface Health {
  ok: boolean;
  model: string;
  aiConfigured: boolean;
}

export const api = {
  card: () => request<ConceptCard>('/api/concept-card'),
  health: () => request<Health>('/api/health'),
  start: () => request<TurnResponse>('/api/run', { method: 'POST', body: '{}' }),
  message: (token: string, message: string) =>
    request<TurnResponse>('/api/run/message', {
      method: 'POST',
      body: JSON.stringify({ token, message }),
    }),
  solution: (token: string) =>
    request<TurnResponse>('/api/run/solution', {
      method: 'POST',
      body: JSON.stringify({ token }),
    }),
};
