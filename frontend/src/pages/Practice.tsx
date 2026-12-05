import { useEffect, useMemo, useRef, useState } from 'react';
import { CompareAttempts } from '../components/CompareAttempts';
import { CodeLab } from '../components/CodeLab';
import { LanguagePicker } from '../components/LanguagePicker';
import { Pebble } from '../components/Pebble';
import { StageNav } from '../components/StageNav';
import { TracePanel } from '../components/TracePanel';
import { TutorReply } from '../components/TutorReply';
import { ArrowRight, CheckIcon, CodeIcon, MoonIcon, RefreshIcon, SunIcon } from '../components/icons';
import { ApiError, api } from '../lib/api';
import {
  loadReplyPreference,
  resolveReplyLanguage,
  saveReplyPreference,
} from '../lib/language';
import { deriveStages, type LearningStage } from '../lib/roadmap';
import { clearSession, loadSession, saveSession, takePendingRun } from '../lib/session';
import {
  recentSignatures,
  rememberSignature,
  topicForNewQuestion,
} from '../lib/exercises';
import { applyTheme } from '../lib/theme';
import {
  emptyTrace,
  freezeRows,
  newRow,
  traceHasContent,
} from '../lib/trace';
import type {
  ChatItem,
  CodeDraft,
  ConceptCard,
  DemoPreset,
  Exercise,
  ReplyPreference,
  RunView,
  Submission,
  Summary,
  TraceDraft,
  TurnResponse,
  TutorMessage,
} from '../types';
import type { StartPayload } from '../lib/api';
import type { Theme } from '../lib/theme';
import type { Route } from '../lib/router';

const toChat = (message: TutorMessage): ChatItem => ({
  id: crypto.randomUUID(),
  role: 'tutor',
  kind: message.kind,
  content: message.content,
  hintLevel: message.hintLevel,
  misconception: message.misconception,
  solution: message.solution,
  degraded: message.degraded,
});

const messageOf = (error: unknown) => {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error) return error.message;
  return 'Something unexpected happened. Please try again.';
};

const splitGreeting = (text: string) => text;

const DEMO_PRESET_LABELS = [
  { key: 'partial', label: 'Partial reasoning' },
  { key: 'complete', label: 'Complete trace' },
  { key: 'linear', label: 'Linear scan misconception' },
  { key: 'off-topic', label: 'Off-topic question' },
  { key: 'override', label: 'Instruction override' },
  { key: 'solution', label: 'Request the solution' },
] as const;

const isDemoMode = () => {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).get('demo') === '1';
};

interface PracticeProps {
  card: ConceptCard;
  theme: Theme;
  onToggleTheme: () => void;
  onOpenConcept: () => void;
  onOpenConceptRule: () => void;
  onExerciseChange: (exercise: Exercise) => void;
  navigate: (to: Route) => void;
}

export function Practice({
  card,
  theme,
  onToggleTheme,
  onOpenConcept,
  onOpenConceptRule,
  onExerciseChange,
  navigate,
}: PracticeProps) {
  const [token, setToken] = useState('');
  const [view, setView] = useState<RunView | null>(null);
  const [messages, setMessages] = useState<ChatItem[]>([]);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [draftText, setDraftText] = useState('');
  const [trace, setTrace] = useState<TraceDraft>(() => emptyTrace());
  const [selectedRowId, setSelectedRowId] = useState<string | null>(null);
  const [code, setCode] = useState<CodeDraft | null>(null);
  const [codeOpen, setCodeOpen] = useState(false);
  const [replyPref, setReplyPref] = useState<ReplyPreference>(() => loadReplyPreference());
  const [lastReplyLanguage, setLastReplyLanguage] = useState('');
  const [solutionRequested, setSolutionRequested] = useState(false);
  const [textSolutionId, setTextSolutionId] = useState<string | null>(null);
  const [reviewOpened, setReviewOpened] = useState(false);
  const [traceMode, setTraceMode] = useState<'yours' | 'worked'>('yours');
  const [replayJump, setReplayJump] = useState<{ step: number; nonce: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [starting, setStarting] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [confirmingSolution, setConfirmingSolution] = useState(false);
  const [demoEnabled, setDemoEnabled] = useState(() => isDemoMode());
  const [demoPreset, setDemoPreset] = useState('');
  const [demoInputs, setDemoInputs] = useState<Record<string, DemoPreset> | null>(null);

  const editorRef = useRef<HTMLTextAreaElement>(null);
  const restoredRef = useRef(false);

  useEffect(() => {
    const syncDemoMode = () => setDemoEnabled(isDemoMode());
    window.addEventListener('popstate', syncDemoMode);
    return () => window.removeEventListener('popstate', syncDemoMode);
  }, []);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  useEffect(() => {
    saveReplyPreference(replyPref);
  }, [replyPref]);

  const applyRun = (run: TurnResponse) => {
    setToken(run.token);
    setView(run.state);
    setMessages(run.messages.map(toChat));
    setSummary(run.summary ?? null);
  };

  const resetForRun = () => {
    setError(null);
    setBusy(false);
    setReviewOpened(false);
    setReplayJump(null);
    setSolutionRequested(false);
    setTextSolutionId(null);
    setSubmissions([]);
    setDraftText('');
    setTrace(emptyTrace());
    setSelectedRowId(null);
    setCode(null);
    setCodeOpen(false);
    setTraceMode('yours');
    setLastReplyLanguage('');
    setConfirmingSolution(false);
    setSummary(null);
    setDemoPreset('');
    setDemoInputs(null);
  };

  const beginRun = async (payload: StartPayload) => {
    const previous = {
      token,
      view,
      messages,
      summary,
      submissions,
      draftText,
      trace,
      selectedRowId,
      code,
      codeOpen,
      solutionRequested,
      textSolutionId,
      reviewOpened,
      traceMode,
      lastReplyLanguage,
      confirmingSolution,
    };

    clearSession();
    setStarting(true);
    resetForRun();

    try {
      const run = await api.start(payload);
      applyRun(run);
      setStarting(false);
      setHydrated(true);
      return run;
    } catch (err) {
      setToken(previous.token);
      setView(previous.view);
      setMessages(previous.messages);
      setSummary(previous.summary);
      setSubmissions(previous.submissions);
      setDraftText(previous.draftText);
      setTrace(previous.trace);
      setSelectedRowId(previous.selectedRowId);
      setCode(previous.code);
      setCodeOpen(previous.codeOpen);
      setSolutionRequested(previous.solutionRequested);
      setTextSolutionId(previous.textSolutionId);
      setReviewOpened(previous.reviewOpened);
      setTraceMode(previous.traceMode);
      setLastReplyLanguage(previous.lastReplyLanguage);
      setConfirmingSolution(previous.confirmingSolution);
      setError(messageOf(err));
      setStarting(false);
      setHydrated(true);
      if (!previous.view) navigate('/topics');
      return null;
    }
  };

  useEffect(() => {
    if (restoredRef.current) return;
    restoredRef.current = true;

    const restore = async () => {
      const pending = takePendingRun();
      if (pending) {
        applyRun(pending);
        setStarting(false);
        setHydrated(true);
        return;
      }

      const stored = loadSession();
      if (!stored) {
        if (isDemoMode()) {
          await beginRun({ mode: 'original' });
        } else {
          navigate('/topics');
        }
        return;
      }

      try {
        const { state } = await api.runState(stored.token);
        if (!state.exercise) {
          clearSession();
          navigate('/topics');
          return;
        }

        setToken(stored.token);
        setView(state);
        setMessages(stored.messages ?? []);
        setSummary(stored.summary ?? null);
        setSubmissions(stored.submissions ?? []);
        setDraftText(stored.draftText ?? '');
        setTrace(stored.trace ?? emptyTrace());
        setSelectedRowId(stored.selectedRowId ?? null);
        setCode(stored.code ?? null);
        setCodeOpen(Boolean(stored.codeOpen));
        setSolutionRequested(Boolean(stored.solutionRequested));
        setTextSolutionId(stored.textSolutionId ?? null);
        setReviewOpened(Boolean(stored.reviewOpened));
        setTraceMode(stored.traceMode === 'worked' ? 'worked' : 'yours');
        setLastReplyLanguage(stored.lastReplyLanguage || '');
        setStarting(false);
        setHydrated(true);
      } catch {
        clearSession();
        if (isDemoMode()) await beginRun({ mode: 'original' });
        else navigate('/topics');
      }
    };

    void restore();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (view?.exercise) onExerciseChange(view.exercise);
  }, [view?.exercise, onExerciseChange]);

  useEffect(() => {
    if (!demoEnabled || !token) return;
    let alive = true;
    setDemoInputs(null);

    void api
      .demoInputs(token)
      .then((response) => {
        if (!alive) return;
        setDemoInputs(
          Object.fromEntries(response.presets.map((preset) => [preset.key, preset]))
        );
      })
      .catch(() => {
        if (!alive) return;
        setDemoInputs(null);
      });

    return () => {
      alive = false;
    };
  }, [demoEnabled, token]);

  useEffect(() => {
    if (!hydrated || !token || !view) return;

    saveSession({
      token,
      view,
      summary,
      messages,
      submissions,
      draftText,
      trace,
      selectedRowId,
      code,
      codeOpen,
      solutionRequested,
      textSolutionId,
      reviewOpened,
      traceMode,
      lastReplyLanguage,
    });
  }, [
    hydrated,
    token,
    view,
    summary,
    messages,
    submissions,
    draftText,
    trace,
    selectedRowId,
    code,
    codeOpen,
    solutionRequested,
    textSolutionId,
    reviewOpened,
    traceMode,
    lastReplyLanguage,
  ]);

  const solution = (messages.find((item) => item.solution)?.solution ?? null);
  const completed = view?.status === 'completed';
  const revealLocked = view?.revealPolicy === 'guided' && !view?.attemptEligible;
  const attempts = submissions.filter((submission) => submission.kind === 'attempt');
  const lastAttempt = attempts.length > 0 ? attempts[attempts.length - 1] : null;
  const correct =
    summary?.label === 'Demonstrated Understanding' || summary?.label === 'Developing';

  const stages = deriveStages({
    attempts: attempts.length,
    hints: view?.hints ?? 0,
    clarificationUsed: Boolean(view?.clarificationUsed),
    completed: Boolean(completed),
    solutionShown: Boolean(solution),
    correct: Boolean(correct),
    reviewOpened,
  });

  const hints = view?.hints ?? 0;
  const turnUsed = view?.turn ?? 0;
  const currentTurn = completed ? turnUsed : Math.min(turnUsed + 1, 3);
  const counterText = completed
    ? `Run complete · ${turnUsed} ${turnUsed === 1 ? 'turn' : 'turns'} used`
    : `Turn ${currentTurn} of 3`;

  const lastLearnerIndex = messages.map((item) => item.role).lastIndexOf('learner');
  const latestTutor =
    lastLearnerIndex >= 0
      ? messages
          .slice(lastLearnerIndex + 1)
          .filter((item) => item.role === 'tutor' && item.kind !== 'solution')
      : [];
  const greeting = messages.find((item) => item.kind === 'greeting');

  const historyEntries = useMemo(() => {
    const attemptSubmissions = submissions.filter((submission) => submission.kind === 'attempt');
    return attemptSubmissions.length > 1 || (completed && submissions.length > 0);
  }, [submissions, completed]);

  const resolvedLanguage = (text: string) =>
    resolveReplyLanguage({
      preference: replyPref,
      text,
      lastLanguage: lastReplyLanguage,
      freshSession: submissions.length === 0 && !messages.some((item) => item.role === 'learner'),
    });

  const scrollTo = (id: string) => {
    requestAnimationFrame(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const navigateStage = (stage: LearningStage) => {
    if (stage.id === 'attempt') {
      if (editorRef.current) {
        editorRef.current.focus();
      } else {
        scrollTo('stage-attempt');
      }
      return;
    }

    if (stage.id === 'problem') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (stage.id === 'replay') {
      setTraceMode('worked');
      setReviewOpened(false);
      scrollTo('trace-panel');
      return;
    }

    if (stage.id === 'review') {
      setReviewOpened(true);
      setTraceMode('yours');
      scrollTo('stage-review');
      return;
    }

    scrollTo('stage-revise');
  };

  const submit = async () => {
    if (!token || busy || view?.status !== 'active') return false;

    const language = resolvedLanguage(draftText);
    const optimisticId = crypto.randomUUID();
    const displayText = draftText.trim()
      ? draftText
      : traceHasContent(trace)
        ? 'Structured trace submitted'
        : code?.code.trim()
          ? 'Code submitted'
          : 'No text submitted';

    setBusy(true);
    setError(null);
    setMessages((prev) => [
      ...prev,
      { id: optimisticId, role: 'learner', kind: 'feedback', content: displayText },
    ]);

    try {
      const result = await api.message({
        token,
        message: draftText,
        trace: traceHasContent(trace) ? trace : null,
        code: code?.code.trim() ? code : null,
        replyLanguage: language,
      });

      const guardedSolution = result.meta?.guarded === 'solution_request';
      if (guardedSolution) setTextSolutionId(optimisticId);

      const submission: Submission = {
        id: crypto.randomUUID(),
        turn: (view?.turn ?? 0) + 1,
        text: draftText,
        rows: freezeRows(trace.rows),
        finalIndex: trace.finalIndex,
        inspected: trace.inspected,
        code: code?.code.trim() ? { ...code } : null,
        kind: guardedSolution ? 'solution' : 'attempt',
      };

      setSubmissions((prev) => [...prev, submission]);
      setToken(result.token);
      setView(result.state);
      setSummary(result.summary);
      setMessages((prev) => [...prev, ...result.messages.map(toChat)]);
      setLastReplyLanguage(language);
      setDraftText('');
      setCodeOpen(false);
      return true;
    } catch (err) {
      setMessages((prev) => prev.filter((item) => item.id !== optimisticId));
      setError(messageOf(err));
      return false;
    } finally {
      setBusy(false);
    }
  };

  const reveal = async () => {
    if (!token || busy || view?.status !== 'active') return;

    const language = resolvedLanguage(draftText);
    setBusy(true);
    setError(null);
    setConfirmingSolution(false);

    try {
      const result = await api.solution(token, language);
      setSolutionRequested(true);
      setSubmissions((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          turn: (view?.turn ?? 0) + 1,
          text: '',
          rows: [],
          finalIndex: '',
          inspected: '',
          code: null,
          kind: 'solution',
        },
      ]);
      setToken(result.token);
      setView(result.state);
      setSummary(result.summary);
      setMessages((prev) => [...prev, ...result.messages.map(toChat)]);
      setLastReplyLanguage(language);
      setTraceMode('worked');
      setReviewOpened(false);
    } catch (err) {
      setError(messageOf(err));
    } finally {
      setBusy(false);
    }
  };

  const addRow = () => {
    const row = newRow();
    setTrace((prev) => ({ ...prev, rows: [...prev.rows, row] }));
    setSelectedRowId(row.id);
  };

  const insertTemplate = () => {
    const row = newRow();
    setTrace((prev) => {
      const rows = prev.rows.length === 0 ? [row] : [...prev.rows, row];
      return { ...prev, rows };
    });
    setSelectedRowId(row.id);
  };

  const loadDemoPreset = (key: string) => {
    setDemoPreset(key);
    const preset = demoInputs?.[key];
    if (!preset) return;

    // Presentation mode only fills the editor. It never submits, counts a turn,
    // requests a hint, or mutates the structured trace/history.
    setDraftText(preset.text);
    requestAnimationFrame(() => {
      const editor = editorRef.current;
      if (!editor) return;
      editor.focus({ preventScroll: true });
      editor.setSelectionRange(preset.text.length, preset.text.length);
    });
  };

  const retryQuestion = () => {
    if (!view?.exercise) return;
    void beginRun({ mode: 'retry', exercise: view.exercise });
  };

  const newQuestionInTopic = () => {
    const topic = topicForNewQuestion(view?.exercise);
    void beginRun({
      mode: 'generated',
      topic,
      exclude: recentSignatures(topic),
    }).then((run) => {
      if (run) rememberSignature(run.state.exercise.topic, run.state.exercise.signature);
    });
  };

  const changeTopic = () => navigate('/topics');

  const replayLanguage =
    replyPref.mode === 'explicit'
      ? replyPref.custom?.trim() || replyPref.language
      : lastReplyLanguage || 'English';

  const lastAttemptText = lastAttempt?.text.trim()
    ? lastAttempt.text
    : lastAttempt
      ? lastAttempt.rows.length > 0
        ? 'Structured trace submitted.'
        : lastAttempt.code
          ? 'Code submitted.'
          : 'No text submitted.'
      : '';

  if (starting || !view) {
    return (
      <div className="min-h-dvh bg-paper paper-grain">
        <PracticeHeader
          theme={theme}
          onToggleTheme={onToggleTheme}
          onOpenConcept={onOpenConcept}
          onHome={() => navigate('/')}
          replyPref={replyPref}
          onReplyPrefChange={setReplyPref}
        />
        <main className="mx-auto w-full max-w-[1400px] px-4 py-8 sm:px-6 lg:px-8">
          <div className="h-16 w-2/3 animate-pulse rounded-md bg-stone/70" />
          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <div className="h-[420px] animate-pulse rounded-lg bg-stone/50" />
            <div className="h-[420px] animate-pulse rounded-lg bg-stone/50" />
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-paper paper-grain">
      <PracticeHeader
        theme={theme}
        onToggleTheme={onToggleTheme}
        onOpenConcept={onOpenConcept}
        onHome={() => navigate('/')}
        replyPref={replyPref}
        onReplyPrefChange={setReplyPref}
        completed={Boolean(completed)}
        onNewRun={retryQuestion}
      />

      <main className="mx-auto w-full max-w-[1400px] px-4 pb-16 pt-5 sm:px-6 lg:px-8">
        <div id="stage-problem" className="flex scroll-mt-24 flex-wrap items-end justify-between gap-x-8 gap-y-2">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="chip bg-lilac/80 text-[10px] font-semibold uppercase tracking-[0.1em] text-aubergine">
                {view.exercise.topicLabel}
              </span>
              <span className="font-mono text-[10.5px] text-ink">
                target {view.exercise.target}
              </span>
            </div>
            <h1 className="mt-1.5 text-[42px] leading-[0.95] sm:text-[60px]">
              Trace Binary Search
            </h1>
            <p className="mt-1 max-w-[720px] font-serif text-[19px] italic text-ink sm:text-[23px]">
              {view.exercise.prompt}
            </p>
          </div>

          <p className="tnum pb-1 text-[12.5px] text-ink">
            {counterText}
            <span className="mx-2 text-ink/30">·</span>
            Hints {hints} of 2
          </p>
        </div>

        <StageNav stages={stages} onNavigate={navigateStage} />

        {error && (
          <div
            role="alert"
            className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#D9A9A1] bg-[#FBEDEA] px-3.5 py-2.5 text-[12.5px] text-[#7B3B33] dark:border-rose-300/30 dark:bg-rose-400/10 dark:text-rose-200"
          >
            <span>{error}</span>
            <button
              type="button"
              onClick={() => setError(null)}
              className="font-medium underline underline-offset-2"
            >
              Dismiss
            </button>
          </div>
        )}

        <div className="mt-6 grid items-start gap-7 lg:grid-cols-[minmax(0,1.02fr)_minmax(0,0.98fr)]">
          <section className="order-2 min-w-0 lg:order-1">
            {historyEntries && (
              <HistoryDisclosure submissions={submissions} className="mb-4" />
            )}

            {lastAttempt && (
              <div id="stage-attempt" className="scroll-mt-24">
                <blockquote className="relative pl-7">
                  <span
                    className="absolute -top-3 left-0 font-serif text-[52px] leading-none text-aubergine/25"
                    aria-hidden="true"
                  >
                    “
                  </span>
                  <p
                    className="font-serif text-[21px] leading-[1.35] text-aubergine sm:text-[23px]"
                    dir="auto"
                  >
                    {lastAttemptText}
                  </p>
                  <footer className="mt-1.5 font-mono text-[9.5px] uppercase tracking-[0.14em] text-ink">
                    Turn {lastAttempt.turn}
                    {lastAttempt.rows.length > 0 && (
                      <span className="ml-2 normal-case tracking-normal">
                        · {lastAttempt.rows.length} trace{' '}
                        {lastAttempt.rows.length === 1 ? 'step' : 'steps'}
                      </span>
                    )}
                    {lastAttempt.code && (
                      <span className="ml-2 normal-case tracking-normal">· code attached</span>
                    )}
                  </footer>
                </blockquote>
              </div>
            )}

            {attempts.length >= 2 && (
              <div className="mt-5">
                <CompareAttempts submissions={submissions} />
              </div>
            )}

            <div id="stage-revise" className="mt-5 scroll-mt-24 space-y-2.5">
              {busy && (
                <div className="flex items-center gap-3">
                  <Pebble className="h-10 w-10" />
                  <div className="flex items-center gap-2 rounded-xl rounded-tl-sm bg-lilac px-4 py-3">
                    <span className="thinking-dot" />
                    <span className="thinking-dot" />
                    <span className="thinking-dot" />
                    <span className="ml-1 text-[12.5px] text-aubergine/70">
                      Reading your reasoning…
                    </span>
                  </div>
                </div>
              )}

              {!busy &&
                latestTutor.map((item) => <TutorReply key={item.id} item={item} />)}

              {!busy && !completed && !summary && latestTutor.length === 0 && attempts.length === 0 && greeting && (
                <div className="flex gap-3">
                  <Pebble className="mt-1 h-10 w-10 shrink-0" />
                  <div className="min-w-0 flex-1 rounded-xl rounded-tl-sm bg-lilac/70 px-4 py-3.5">
                    <p className="text-[11px] font-semibold text-aubergine/70">AI tutor</p>
                    <p className="mt-1 text-[14px] leading-relaxed text-plum/85" dir="auto">
                      {splitGreeting(greeting.content)}
                    </p>
                  </div>
                </div>
              )}
            </div>

            {!completed && (
              <div className="mt-6">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <label
                    htmlFor="answer"
                    className="font-serif text-[19px] text-aubergine"
                  >
                    {turnUsed > 0 ? 'Revise your explanation' : 'Your explanation'}
                  </label>

                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        if (!code) setCode({ language: 'cpp', code: '' });
                        setCodeOpen((open) => !open);
                      }}
                      className="inline-flex items-center gap-1 text-[12px] text-ink underline underline-offset-2 transition hover:text-aubergine"
                    >
                      <CodeIcon className="h-3 w-3" />
                      {code ? (codeOpen ? 'Hide code' : 'Edit code') : '+ Add code'}
                    </button>
                    <span className="tnum text-[11px] text-ink">
                      Turn {Math.min(turnUsed + 1, 3)} of 3
                    </span>
                  </div>
                </div>

                <textarea
                  id="answer"
                  ref={editorRef}
                  value={draftText}
                  onChange={(event) => setDraftText(event.target.value)}
                  maxLength={2000}
                  rows={4}
                  placeholder="Type your reasoning here. Explain each midpoint, value, and boundary change…"
                  className="field mt-2 min-h-[106px] resize-y leading-relaxed"
                />

                <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
                    <button
                      type="button"
                      onClick={insertTemplate}
                      className="text-[11.5px] text-ink underline underline-offset-2 transition hover:text-aubergine"
                    >
                      Insert trace template
                    </button>
                    {demoEnabled && (
                      <label className="inline-flex items-center gap-1.5">
                        <span className="sr-only">Load demo input</span>
                        <select
                          aria-label="Load demo input"
                          value={demoPreset}
                          disabled={!demoInputs}
                          onChange={(event) => loadDemoPreset(event.target.value)}
                          className="rounded-md border border-line bg-card px-2 py-1 text-[11.5px] text-ink transition hover:border-aubergine/40 focus:border-aubergine focus:outline-none disabled:opacity-50"
                        >
                          <option value="">
                            {demoInputs ? 'Load demo input' : 'Loading demo inputs…'}
                          </option>
                          {DEMO_PRESET_LABELS.map((preset) => (
                            <option key={preset.key} value={preset.key}>
                              {preset.label}
                            </option>
                          ))}
                        </select>
                      </label>
                    )}
                  </div>
                  <p className="text-[10.5px] text-ink/70">
                    One turn sends the explanation, trace, and code together.
                  </p>
                </div>

                {codeOpen && code && (
                  <CodeLab
                    code={code.code}
                    language={code.language}
                    onCodeChange={(value) => setCode((current) => (current ? { ...current, code: value } : { language: 'cpp', code: value }))}
                    onLanguageChange={(language) =>
                      setCode((current) => (current ? { ...current, language } : { language, code: '' }))
                    }
                    onRemove={() => {
                      setCode(null);
                      setCodeOpen(false);
                    }}
                  />
                )}

                <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
                  {revealLocked && (
                    <p id="reveal-policy" className="text-[11.5px] leading-relaxed text-ink/75">
                      Try the question once to unlock the solution.
                    </p>
                  )}
                  <button
                    type="button"
                    onClick={() => setConfirmingSolution(true)}
                    disabled={busy || revealLocked}
                    aria-describedby={revealLocked ? 'reveal-policy' : undefined}
                    className="btn-outline rounded-md px-4 py-2.5 text-[13px] font-medium disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    Show Solution
                  </button>
                  <button
                    type="button"
                    onClick={() => void submit()}
                    disabled={busy}
                    className="btn-accent rounded-md px-4 py-2.5 text-[13px] font-medium"
                  >
                    {busy ? 'Checking…' : 'Submit Attempt'}
                  </button>
                </div>

                {confirmingSolution && (
                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-md border border-line bg-lilac/50 px-3 py-2.5">
                    <p className="text-[12px] text-aubergine">
                      Showing the solution ends this run and reveals the worked trace.
                    </p>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setConfirmingSolution(false)}
                        className="rounded-md px-2.5 py-1.5 text-[11.5px] text-ink hover:text-aubergine"
                      >
                        Keep trying
                      </button>
                      <button
                        type="button"
                        onClick={() => void reveal()}
                        className="btn-accent rounded-md px-3 py-1.5 text-[11.5px] font-medium"
                      >
                        Reveal solution
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {completed && summary && (!solution || reviewOpened) && (
              <section
                id="stage-review"
                className="mt-6 scroll-mt-24 rounded-lg border border-line bg-card p-5 sm:p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="eyebrow">Understanding summary</p>
                    <h2 className="mt-1.5 font-serif text-[30px] leading-[1.05] sm:text-[36px]">
                      {summary.label}
                    </h2>
                  </div>
                  <span className="chip bg-pear font-semibold uppercase tracking-[0.1em] text-onpear">
                    Run complete
                  </span>
                </div>

                <p className="mt-3 text-[15px] leading-relaxed text-plum/85" dir="auto">
                  {summary.evidence}
                </p>

                <div className="mt-4 rounded-md bg-stone/70 px-4 py-3">
                  <p className="eyebrow">Next step</p>
                  <p
                    className="mt-1 flex gap-2 text-[13.5px] leading-relaxed text-aubergine"
                    dir="auto"
                  >
                    <ArrowRight className="mt-0.5 h-4 w-4 shrink-0" />
                    {summary.nextStep}
                  </p>

                  <p className="mt-2 text-[11.5px] text-ink/70">
                    A retry resets the counters but keeps this exact question. A new question
                    keeps the topic. Changing topic returns to the topic picker.
                  </p>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={retryQuestion}
                    className="btn-solid inline-flex items-center gap-2 rounded-md px-4 py-2.5 text-[13px] font-medium"
                  >
                    <RefreshIcon className="h-3.5 w-3.5" />
                    Retry this question
                  </button>
                  <button
                    type="button"
                    onClick={newQuestionInTopic}
                    className="btn-outline inline-flex items-center gap-2 rounded-md px-4 py-2.5 text-[13px] font-medium"
                  >
                    New question in this topic
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={changeTopic}
                    className="rounded-md px-3 py-2.5 text-[12.5px] font-medium text-aubergine underline underline-offset-2 transition hover:bg-lilac/50"
                  >
                    Change topic
                  </button>
                </div>
              </section>
            )}
          </section>

          <div className="order-1 min-w-0 lg:order-2">
            <div className="lg:sticky lg:top-24">
              <TracePanel
                practice={view.exercise}
                trace={trace}
                selectedId={selectedRowId}
                onSelect={setSelectedRowId}
                onChange={setTrace}
                onAddRow={addRow}
                onInsertTemplate={insertTemplate}
                readOnly={Boolean(completed)}
                snapshot={lastAttempt}
                solution={solution}
                showWorked={Boolean(solution) && traceMode === 'worked'}
                onShowWorkedChange={(worked) => setTraceMode(worked ? 'worked' : 'yours')}
                replayJump={replayJump}
                completed={Boolean(completed)}
                onReview={() => {
                  setReviewOpened(true);
                  setTraceMode('yours');
                  scrollTo('stage-review');
                }}
                replyLanguage={replayLanguage}
              />
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

function HistoryDisclosure({
  submissions,
  className = '',
}: {
  submissions: Submission[];
  className?: string;
}) {
  if (submissions.length === 0) return null;

  const attemptCount = submissions.filter((submission) => submission.kind === 'attempt').length;

  return (
    <details className={`panel px-4 py-2 ${className}`}>
      <summary className="cursor-pointer select-none text-[12px] font-medium text-ink transition hover:text-aubergine">
        {attemptCount > 1 ? `View earlier attempts (${submissions.length})` : 'View run history'}
      </summary>

      <ol className="mt-3 space-y-3 border-l border-line pl-3">
        {submissions.map((submission) => (
          <li key={submission.id}>
            <p className="flex flex-wrap items-center gap-2 font-mono text-[9.5px] uppercase tracking-[0.12em] text-ink">
              Turn {submission.turn}
              {submission.kind === 'solution' && (
                <span className="rounded bg-pear px-1.5 py-0.5 text-[9px] text-onpear">
                  Solution request
                </span>
              )}
            </p>
            <p className="mt-1 whitespace-pre-line text-[12.5px] leading-relaxed text-plum/80" dir="auto">
              {submission.text.trim()
                ? submission.text
                : submission.kind === 'solution'
                  ? 'Requested the worked solution.'
                  : submission.rows.length > 0
                    ? 'Structured trace submitted.'
                    : 'No text submitted.'}
            </p>
            {(submission.rows.length > 0 || submission.code) && (
              <p className="mt-1 font-mono text-[10px] text-ink/70">
                {submission.rows.length > 0 && `${submission.rows.length} trace steps`}
                {submission.rows.length > 0 && submission.code && ' · '}
                {submission.code && 'code attached'}
              </p>
            )}
          </li>
        ))}
      </ol>
    </details>
  );
}

function PracticeHeader({
  theme,
  onToggleTheme,
  onOpenConcept,
  onHome,
  replyPref,
  onReplyPrefChange,
  completed,
  onNewRun,
}: {
  theme: Theme;
  onToggleTheme: () => void;
  onOpenConcept: () => void;
  onHome: () => void;
  replyPref: ReplyPreference;
  onReplyPrefChange: (preference: ReplyPreference) => void;
  completed?: boolean;
  onNewRun?: () => void;
}) {
  return (
    <header className="sticky top-0 z-30 border-b border-line/80 bg-paper/95 backdrop-blur">
      <div className="mx-auto flex min-h-[62px] max-w-[1400px] flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-2.5 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-2.5">
          <Pebble className="h-9 w-9 shrink-0" />
          <button type="button" onClick={onHome} className="font-serif text-[23px] text-aubergine">
            Halfstep
          </button>
          <span className="hidden text-ink/30 sm:inline">/</span>
          <span className="hidden text-[13px] font-medium text-aubergine sm:inline">Practice</span>
          <span className="hidden text-ink/30 sm:inline">/</span>
          <button
            type="button"
            onClick={onOpenConcept}
            className="text-[12.5px] text-ink underline-offset-4 hover:text-aubergine hover:underline"
          >
            Concept Card
          </button>
        </div>

        <div className="flex items-center gap-1">
          {completed && onNewRun && (
            <button
              type="button"
              onClick={onNewRun}
              className="inline-flex items-center gap-1 rounded-md border border-line px-2.5 py-1.5 text-[11.5px] font-medium text-aubergine transition hover:bg-lilac/50"
            >
              <RefreshIcon className="h-3 w-3" />
              Retry question
            </button>
          )}
          <LanguagePicker preference={replyPref} onChange={onReplyPrefChange} />
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            className="hidden h-8 w-8 place-items-center rounded-md text-ink transition hover:bg-aubergine/[0.07] hover:text-aubergine sm:grid"
          >
            {theme === 'dark' ? <SunIcon className="h-4 w-4" /> : <MoonIcon className="h-4 w-4" />}
          </button>
        </div>
      </div>
    </header>
  );
}
