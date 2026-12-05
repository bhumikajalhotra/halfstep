import type {
  ChatItem,
  CodeDraft,
  RunView,
  Submission,
  Summary,
  TraceDraft,
} from '../types';

const KEY = 'halfstep-session-v2';
const MAX_AGE = 3 * 60 * 60 * 1000;

export interface StoredSession {
  version: 2;
  token: string;
  view: RunView;
  summary: Summary | null;
  messages: ChatItem[];
  submissions: Submission[];
  draftText: string;
  trace: TraceDraft;
  selectedRowId: string | null;
  code: CodeDraft | null;
  codeOpen: boolean;
  solutionRequested: boolean;
  textSolutionId: string | null;
  reviewOpened: boolean;
  traceMode: 'yours' | 'worked';
  lastReplyLanguage: string;
  savedAt: number;
}

export function loadSession(): StoredSession | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredSession;
    if (!parsed || parsed.version !== 2 || !parsed.token || !parsed.view) return null;
    if (Date.now() - parsed.savedAt > MAX_AGE) {
      sessionStorage.removeItem(KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveSession(session: Omit<StoredSession, 'version' | 'savedAt'>) {
  try {
    sessionStorage.setItem(
      KEY,
      JSON.stringify({ ...session, version: 2, savedAt: Date.now() })
    );
  } catch {
    /* storage full or disabled — the run still works in memory */
  }
}

export function clearSession() {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}

export function hasResumableSession(): boolean {
  const session = loadSession();
  return Boolean(session && session.view.status === 'active');
}

export function savedDraftPreview(): string | null {
  const session = loadSession();
  if (!session || session.view.status !== 'active') return null;
  const draft = session.draftText.trim();
  return draft ? draft.slice(0, 90) : null;
}
