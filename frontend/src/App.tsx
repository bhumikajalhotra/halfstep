import { useCallback, useEffect, useState } from 'react';
import { Checklist } from './components/Checklist';
import { ConceptDrawer } from './components/ConceptDrawer';
import { SearchRail } from './components/SearchRail';
import { TopBar } from './components/TopBar';
import { Workspace } from './components/Workspace';
import { ApiError, api } from './lib/api';
import { cn } from './lib/cn';
import type { ChatItem, ConceptCard, RunView, Solution, Summary, TutorMessage } from './types';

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
    <div className="panel graph-paper h-[126px] animate-pulse sm:h-[152px]" aria-label="Loading search rail" />
  );
}

function WorkspaceSkeleton() {
  return (
    <div className="space-y-3" aria-label="Loading tutor workspace">
      <div className="h-20 animate-pulse rounded-lg border border-aubergine/10 bg-stone/70" />
      <div className="h-36 animate-pulse rounded-xl border border-[#DCCBEF] bg-lilac/50" />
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

  const start = useCallback(async () => {
    setStarting(true);
    setError(null);
    setBusy(false);
    setDrawerOpen(false);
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
  const turnNumber = completed
    ? Math.max(1, Math.min(view?.turn ?? 1, 3))
    : Math.min((view?.turn ?? 0) + 1, 3);
  const hints = view?.hints ?? 0;
  const checklistComplete = Boolean(summary) && summary?.label !== 'Getting Started';

  const reviewTrace = () => {
    document.getElementById('search-rail')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="paper-grain min-h-dvh bg-paper">
      <TopBar onOpenConcept={() => setDrawerOpen(true)} />

      <main className="mx-auto w-full max-w-[1400px] px-4 pb-14 pt-7 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
          <div>
            <h1 className="text-[38px] font-semibold leading-[1.02] tracking-[-0.02em] sm:text-[52px]">
              Trace Binary Search
            </h1>
            <p className="mt-2 text-[15px] text-ink sm:text-[16.5px]">
              Explain how the search finds 31.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 pb-1">
            <span className="pill">{completed ? `${turnNumber}/3 turns used` : `Turn ${turnNumber} of 3`}</span>
            <span className="pill">Hints used {hints}/2</span>
            {view?.clarificationUsed && (
              <span className="pill !bg-stone !text-ink">Clarification used</span>
            )}
            {completed && <span className="pill !bg-pear">Run complete</span>}
          </div>
        </div>

        <div
          id="search-rail"
          className={cn(
            'mt-6 scroll-mt-24',
            !solution && 'lg:sticky lg:top-[68px] lg:z-20 lg:bg-paper lg:pb-3'
          )}
        >
          {card ? (
            <SearchRail practice={card.practice} solution={solution} />
          ) : (
            <RailSkeleton />
          )}
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#D9A9A1] bg-[#FBEDEA] px-3.5 py-2.5 text-[12.5px] text-[#7B3B33]"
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

        <div className="mt-6 grid items-start gap-6 lg:grid-cols-[236px_minmax(0,1fr)] lg:gap-8">
          <div>
            {card ? (
              <Checklist
                complete={checklistComplete}
                onPick={(text) => void send(text)}
                disabled={busy || Boolean(completed) || starting}
              />
            ) : (
              <div className="h-64 animate-pulse rounded-xl border border-aubergine/10 bg-card/50" />
            )}
          </div>

          <div>
            {starting || !view ? (
              <WorkspaceSkeleton />
            ) : (
              <Workspace
                messages={messages}
                summary={summary}
                attemptNumber={view.turn}
                target={card?.practice.target ?? 31}
                busy={busy}
                onSubmit={send}
                onShowSolution={reveal}
                onNewRun={() => void start()}
                onReviewTrace={reviewTrace}
              />
            )}
          </div>
        </div>
      </main>

      <footer className="mx-auto w-full max-w-[1400px] px-4 pb-8 text-center text-[11.5px] text-ink/70 sm:px-6 lg:px-8">
        Halfstep · a learning companion for Binary Search
      </footer>

      <ConceptDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} card={card} />
    </div>
  );
}
