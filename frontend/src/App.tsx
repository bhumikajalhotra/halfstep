import { useCallback, useEffect, useState } from 'react';
import { Chat } from './components/Chat';
import { Composer } from './components/Composer';
import { ConceptNotes } from './components/ConceptNotes';
import { Header } from './components/Header';
import { AlertIcon, BookIcon, ShieldIcon, SparkIcon } from './components/Icons';
import { PracticeCard } from './components/PracticeCard';
import { RunStatus } from './components/RunStatus';
import { ApiError, api } from './lib/api';
import { cn } from './lib/cn';
import type { ChatItem, ConceptCard, RunView, Summary, TutorMessage } from './types';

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

export default function App() {
  const [card, setCard] = useState<ConceptCard | null>(null);
  const [messages, setMessages] = useState<ChatItem[]>([]);
  const [view, setView] = useState<RunView | null>(null);
  const [token, setToken] = useState('');
  const [summary, setSummary] = useState<Summary | null>(null);
  const [model, setModel] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);
  const [starting, setStarting] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const start = useCallback(async () => {
    setStarting(true);
    setError(null);
    setBusy(false);
    try {
      const [cardData, run, health] = await Promise.all([
        api.card(),
        api.start(),
        api.health().catch(() => null),
      ]);
      setCard(cardData);
      if (health?.model) setModel(health.model);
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

  const completed = view?.status === 'completed';
  const hintsLeft = Math.max(0, 2 - (view?.hints ?? 0));
  const turnsLeft = Math.max(0, 3 - (view?.turn ?? 0));
  const degraded = messages.some((message) => message.degraded);

  return (
    <div className="relative min-h-dvh">
      <div className="aurora pointer-events-none fixed inset-0 -z-10" aria-hidden="true" />
      <div className="grid-lines pointer-events-none fixed inset-0 -z-10 opacity-70" aria-hidden="true" />

      <a
        href="#conversation"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-emerald-400 focus:px-3 focus:py-2 focus:text-xs focus:font-semibold focus:text-ink-950"
      >
        Skip to conversation
      </a>

      <Header model={model} onNewRun={() => void start()} busy={starting} />

      <main className="mx-auto grid max-w-[1480px] grid-cols-1 gap-5 px-4 py-5 lg:grid-cols-[minmax(340px,392px)_1fr] lg:items-start lg:gap-6 lg:px-8 lg:py-6">
        <aside className="order-2 flex flex-col gap-4 pb-2 lg:order-1 lg:sticky lg:top-20 lg:max-h-[calc(100dvh-6.5rem)] lg:overflow-y-auto lg:pr-1">
          {card ? (
            <>
              <RunStatus view={view} />
              <PracticeCard practice={card.practice} />
              <ConceptNotes sections={card.sections} objective={card.objective} />

              <section className="glass p-4">
                <p className="card-label mb-2.5">Why this is different</p>
                <ul className="space-y-2 text-[11.5px] leading-relaxed text-zinc-500">
                  <li className="flex gap-2">
                    <ShieldIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400/80" />
                    Turns, hints and clarifications are enforced on the server, not by the prompt.
                  </li>
                  <li className="flex gap-2">
                    <BookIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cyan-400/80" />
                    Every reply is grounded in the supplied Binary Search concept card.
                  </li>
                  <li className="flex gap-2">
                    <SparkIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300/80" />
                    Hints are progressive; the worked solution only appears when the flow allows it.
                  </li>
                </ul>
              </section>
            </>
          ) : (
            <div className="space-y-4" aria-label="Loading concept card">
              <div className="h-32 animate-pulse rounded-3xl border border-white/[0.06] bg-white/[0.03]" />
              <div className="h-56 animate-pulse rounded-3xl border border-white/[0.06] bg-white/[0.03]" />
            </div>
          )}
        </aside>

        <section
          id="conversation"
          className="glass order-1 flex h-[calc(100dvh-7rem)] min-h-[520px] flex-col overflow-hidden lg:order-2"
          aria-label="Tutor"
        >
          <div className="flex items-center justify-between gap-3 border-b border-white/[0.06] px-4 py-3">
            <div className="flex items-center gap-2.5">
              <span className="relative flex h-2 w-2">
                <span
                  className={cn(
                    'absolute inline-flex h-full w-full rounded-full opacity-60',
                    completed ? 'bg-zinc-500' : 'animate-ping bg-emerald-400'
                  )}
                />
                <span
                  className={cn(
                    'relative inline-flex h-2 w-2 rounded-full',
                    completed ? 'bg-zinc-500' : 'bg-emerald-400'
                  )}
                />
              </span>
              <div className="leading-tight">
                <p className="text-[13px] font-medium text-white">Bisect tutor</p>
                <p className="hidden text-[11px] text-zinc-500 sm:block">Socratic mode · Binary Search</p>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="chip whitespace-nowrap !py-1">{hintsLeft} hint{hintsLeft === 1 ? '' : 's'} left</span>
              <span
                className={cn(
                  'chip whitespace-nowrap !py-1',
                  completed
                    ? 'border-emerald-400/25 text-emerald-300'
                    : 'border-white/10 text-zinc-400'
                )}
              >
                {completed ? 'complete' : `turn ${view?.turn ?? 0}/3`}
              </span>
            </div>
          </div>

          {card && (
            <div className="flex items-center gap-2 overflow-x-auto border-b border-white/[0.06] px-4 py-2 lg:hidden">
              <span className="shrink-0 text-[10px] uppercase tracking-wider text-zinc-600">array</span>
              <div className="flex shrink-0 gap-1 font-mono text-[11px]">
                {card.practice.array.map((value, index) => (
                  <span
                    key={index}
                    className={cn(
                      'rounded px-1.5 py-0.5',
                      value === card.practice.target
                        ? 'bg-emerald-400/15 text-emerald-300'
                        : 'bg-white/[0.04] text-zinc-400'
                    )}
                  >
                    {value}
                  </span>
                ))}
              </div>
              <span className="shrink-0 font-mono text-[11px] text-emerald-300">
                → {card.practice.target}
              </span>
            </div>
          )}

          {degraded && (
            <div className="border-b border-amber-400/20 bg-amber-400/[0.06] px-4 py-2 text-[11px] text-amber-200/90">
              AI provider unavailable — serving a clearly labelled scripted fallback. Turn and hint limits
              are still enforced.
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 border-b border-rose-400/20 bg-rose-400/[0.07] px-4 py-2.5 text-[12px] text-rose-200"
            >
              <AlertIcon className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <p className="flex-1">{error}</p>
              <button
                type="button"
                onClick={() => setError(null)}
                className="rounded px-1 text-rose-300/70 hover:text-rose-100"
                aria-label="Dismiss error"
              >
                ×
              </button>
            </div>
          )}

          <Chat
            messages={messages}
            busy={busy}
            starting={starting}
            summary={summary}
            onNewRun={() => void start()}
            onSample={(text) => void send(text)}
          />

          <Composer
            onSend={send}
            onShowSolution={reveal}
            onNewRun={() => void start()}
            busy={busy}
            completed={Boolean(completed)}
            hintsLeft={hintsLeft}
            turnsLeft={turnsLeft}
          />
        </section>
      </main>
    </div>
  );
}
