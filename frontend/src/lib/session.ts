import type {
  ChatItem,
  CodeDraft,
  RunView,
  Submission,
  Summary,
  TraceDraft,
  TurnResponse,
} from '../types';

const KEY = 'halfstep-session-v2';
const PENDING_KEY = 'halfstep-pending-run-v1';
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
    sessionStorage.removeItem(PENDING_KEY);
  } catch {
    /* ignore */
  }
}

/** Hand a freshly created run to the Practice page without a second round trip. */
export function savePendingRun(run: TurnResponse) {
  try {
    sessionStorage.setItem(PENDING_KEY, JSON.stringify(run));
  } catch {
    /* storage full or disabled — Practice will start from the API instead */
  }
}

export function takePendingRun(): TurnResponse | null {
  try {
    const raw = sessionStorage.getItem(PENDING_KEY);
    if (!raw) return null;
    sessionStorage.removeItem(PENDING_KEY);
    const parsed = JSON.parse(raw) as TurnResponse;
    if (!parsed?.token || !parsed?.state?.exercise) return null;
    return parsed;
  } catch {
    return null;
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
