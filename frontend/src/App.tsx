import { useCallback, useEffect, useRef, useState } from 'react';
import { Checklist } from './components/Checklist';
import { ConceptDrawer } from './components/ConceptDrawer';
import { MobileLearning, PathList } from './components/LearningPath';
import { SearchRail } from './components/SearchRail';
import { TopBar } from './components/TopBar';
import { Workspace } from './components/Workspace';
import { ApiError, api } from './lib/api';
import { cn } from './lib/cn';
import { currentStage, deriveStages, type LearningStage } from './lib/roadmap';
import { applyTheme, getInitialTheme, type Theme } from './lib/theme';
import type {
  AttemptEntry,
  ChatItem,
  ConceptCard,
  RunView,
  Solution,
  Summary,
  TutorMessage,
} from './types';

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

function RailSkeleton() {
  return (
    <div className="panel graph-paper-dark h-[126px] animate-pulse sm:h-[152px]" aria-label="Loading search rail" />
  );
}

function WorkspaceSkeleton() {
  return (
    <div className="space-y-3" aria-label="Loading tutor workspace">
      <div className="h-20 animate-pulse rounded-lg border border-aubergine/10 bg-stone/70" />
      <div className="h-36 animate-pulse rounded-xl border border-aubergine/15 bg-lilac/50" />
      <div className="h-56 animate-pulse rounded-xl border border-aubergine/10 bg-card/60" />
    </div>
  );
}

export default function App() {
  const [card, setCard] = useState<ConceptCard | null>(null);
  const [messages, setMessages] = useState<ChatItem[]>([]);
  const [view, setView] = useState<RunView | null>(null);
  const [token, setToken] = useState('');
  const [summary, setSummary] = useState<Summary | null>(null);
  const [busy, setBusy] = useState(false);
  const [starting, setStarting] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [theme, setTheme] = useState<Theme>(() => getInitialTheme());
  const [reviewOpened, setReviewOpened] = useState(false);
  const [replayRequest, setReplayRequest] = useState<{ step: number; nonce: number } | null>(null);
  const [conceptRuleNonce, setConceptRuleNonce] = useState(0);
  const [solutionRequested, setSolutionRequested] = useState(false);
  const [textSolutionId, setTextSolutionId] = useState<string | null>(null);

  const editorApi = useRef<{ focus: () => void } | null>(null);
  const registerEditor = useCallback((apiRef: { focus: () => void } | null) => {
    editorApi.current = apiRef;
  }, []);

  const start = useCallback(async () => {
    setStarting(true);
    setError(null);
    setBusy(false);
    setDrawerOpen(false);
    setReviewOpened(false);
    setReplayRequest(null);
    setConceptRuleNonce(0);
    setSolutionRequested(false);
    setTextSolutionId(null);
    try {
      const [cardData, run] = await Promise.all([api.card(), api.start()]);
      setCard(cardData);
      setToken(run.token);
      setView(run.state);
      setSummary(null);
      setMessages(run.messages.map(toChat));
    } catch (err) {
      setError(messageOf(err));
    } finally {
      setStarting(false);
    }
  }, []);

  useEffect(() => {
    void start();
  }, [start]);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  const send = async (text: string): Promise<boolean> => {
    if (!token || busy || view?.status !== 'active') return false;

    const optimisticId = crypto.randomUUID();
    setBusy(true);
    setError(null);
    setMessages((prev) => [
      ...prev,
      { id: optimisticId, role: 'learner', kind: 'feedback', content: text },
    ]);

    try {
      const result = await api.message(token, text);
      if (result.meta?.guarded === 'solution_request') setTextSolutionId(optimisticId);
      setToken(result.token);
      setView(result.state);
      setSummary(result.summary);
      setMessages((prev) => [...prev, ...result.messages.map(toChat)]);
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
    setBusy(true);
    setError(null);
    try {
      const result = await api.solution(token);
      setSolutionRequested(true);
      setToken(result.token);
      setView(result.state);
      setSummary(result.summary);
      setMessages((prev) => [...prev, ...result.messages.map(toChat)]);
    } catch (err) {
      setError(messageOf(err));
    } finally {
      setBusy(false);
    }
  };

  const solution = (messages.find((item) => item.solution)?.solution ?? null) as Solution | null;
  const completed = view?.status === 'completed';
  const attempts = messages.filter((item) => item.role === 'learner').length;
  const correct = Boolean(summary) && summary?.label !== 'Getting Started';
  const hintsUsed = view?.hints ?? 0;
  const turnsUsed = view?.turn ?? 0;
  const currentTurn = completed ? turnsUsed : Math.min(turnsUsed + 1, 3);

  const learnerHistory: AttemptEntry[] = messages
    .filter((item) => item.role === 'learner')
    .map((item, index) => ({
      id: item.id,
      turn: index + 1,
      text: item.content,
      kind: item.id === textSolutionId ? ('solution' as const) : ('attempt' as const),
    }));

  const history: AttemptEntry[] = solutionRequested
    ? [
        ...learnerHistory,
        {
          id: 'solution-request',
          turn: learnerHistory.length + 1,
          text: '',
          kind: 'solution' as const,
        },
      ]
    : learnerHistory;

  const stages = deriveStages({
    attempts,
    hints: hintsUsed,
    clarificationUsed: Boolean(view?.clarificationUsed),
    completed: Boolean(completed),
    solutionShown: Boolean(solution),
    correct,
    reviewOpened,
  });
  const reviewStage = stages.find((stage) => stage.id === 'review') ?? currentStage(stages);

  const navigateStage = (stage: LearningStage) => {
    if (stage.id === 'attempt' && editorApi.current) {
      editorApi.current.focus();
      return;
    }

    if (stage.id === 'problem' && typeof window !== 'undefined' && window.innerWidth < 1024) {
      const panel = document.getElementById('mobile-learning') as HTMLDetailsElement | null;
      if (panel) panel.open = true;
    }

    if (stage.id === 'review') setReviewOpened(true);

    requestAnimationFrame(() => {
      document.getElementById(stage.targetId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const openReplayStep = (step: number) => {
    setReviewOpened(true);
    setReplayRequest({ step, nonce: Date.now() });
    requestAnimationFrame(() => {
      document.getElementById('search-rail')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const openConceptRule = () => {
    setDrawerOpen(true);
    setConceptRuleNonce((current) => current + 1);
  };

  return (
    <div className="paper-grain min-h-dvh bg-paper">
      <TopBar
        onOpenConcept={() => setDrawerOpen(true)}
        theme={theme}
        onToggleTheme={() => setTheme((current) => (current === 'dark' ? 'light' : 'dark'))}
      />

      <main className="mx-auto w-full max-w-[1400px] px-4 pb-14 pt-5 sm:px-6 lg:px-8">
        <div id="stage-problem" className="scroll-mt-24">
          <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
            <div>
              <h1 className="text-[40px] font-semibold leading-[1.0] tracking-[-0.02em] sm:text-[52px]">
                Trace Binary Search
              </h1>
              <p className="mt-1.5 text-[15.5px] text-ink sm:text-[17px]">
                Explain how the search finds 31.
              </p>
            </div>

            <div className="flex flex-col gap-0.5 text-[12.5px] lg:items-end lg:text-right">
              <p className="tnum font-medium text-aubergine">
                {completed
                  ? `Run complete · ${turnsUsed} ${turnsUsed === 1 ? 'turn' : 'turns'} used`
                  : `Turn ${currentTurn} of 3`}
              </p>
              <p className="tnum text-ink">Hints used {hintsUsed} of 2</p>
              {view?.clarificationUsed && <p className="tnum text-ink">Clarification used</p>}
            </div>
          </div>
        </div>

        <div id="search-rail" className="mt-4 scroll-mt-24">
          {card ? (
            <SearchRail
              practice={card.practice}
              solution={solution}
              jumpTo={replayRequest}
              onReview={() => navigateStage(reviewStage)}
            />
          ) : (
            <RailSkeleton />
          )}
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-rose-400/40 bg-rose-100 px-3.5 py-2.5 text-[12.5px] text-rose-900 dark:border-rose-400/30 dark:bg-rose-400/10 dark:text-rose-200"
          >
            <span>{error}</span>
            <button
              type="button"
              className="font-semibold underline underline-offset-2"
              onClick={() => setError(null)}
            >
              Dismiss
            </button>
          </div>
        )}

        <div className="mt-5 grid items-start gap-6 lg:grid-cols-[252px_minmax(0,1fr)] lg:gap-7">
          <aside className="hidden lg:block">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-ink">
              Learning path
            </p>
            <div className="mt-3">
              <PathList stages={stages} onNavigate={navigateStage} />
            </div>

            <div className="mt-7 border-t border-aubergine/15 pt-5">
              {card ? (
                <Checklist
                  onPick={(text) => void send(text)}
                  disabled={busy || Boolean(completed) || starting}
                />
              ) : (
                <div className="h-64 animate-pulse rounded-xl border border-aubergine/10 bg-card/50" />
              )}
            </div>
          </aside>

          {card && (
            <MobileLearning stages={stages} onNavigate={navigateStage}>
              <Checklist
                onPick={(text) => void send(text)}
                disabled={busy || Boolean(completed) || starting}
              />
            </MobileLearning>
          )}

          <div className={cn('min-w-0', starting && 'opacity-100')}>
            {starting || !view ? (
              <WorkspaceSkeleton />
            ) : (
              <Workspace
                key={view.runId}
                messages={messages}
                summary={summary}
                attemptNumber={view.turn}
                target={card?.practice.target ?? 31}
                busy={busy}
                onSubmit={send}
                onShowSolution={reveal}
                onNewRun={() => void start()}
                onReplayStep={openReplayStep}
                onFreshRun={() => void start()}
                onOpenConceptRule={openConceptRule}
                history={history}
                registerEditor={registerEditor}
              />
            )}
          </div>
        </div>
      </main>

      <footer className="mx-auto w-full max-w-[1400px] px-4 pb-8 text-center text-[11.5px] text-ink/70 sm:px-6 lg:px-8">
        Halfstep · a learning companion for Binary Search
      </footer>

      <ConceptDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        card={card}
        highlightRule={conceptRuleNonce}
      />
    </div>
  );
}
