import { useState } from 'react';
import { Pebble } from '../components/Pebble';
import { ArrowRight, CheckIcon, MoonIcon, RefreshIcon, SearchIcon, SunIcon } from '../components/icons';
import { ApiError, api } from '../lib/api';
import {
  formatArray,
  parseArrayInput,
  recentSignatures,
  rememberSignature,
} from '../lib/exercises';
import { hasResumableSession } from '../lib/session';
import { savePendingRun } from '../lib/session';
import type { ConceptCard, TopicId } from '../types';
import type { Theme } from '../lib/theme';
import type { Route } from '../lib/router';

interface TopicsProps {
  card: ConceptCard;
  theme: Theme;
  onToggleTheme: () => void;
  onOpenConcept: () => void;
  navigate: (to: Route) => void;
}

const errorMessage = (error: unknown) =>
  error instanceof ApiError
    ? error.message
    : error instanceof Error
      ? error.message
      : 'Could not prepare that question. Please try again.';

export function Topics({ card, theme, onToggleTheme, onOpenConcept, navigate }: TopicsProps) {
  const [selected, setSelected] = useState<TopicId | null>(null);
  const [busy, setBusy] = useState<'generate' | 'original' | 'custom' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [arrayDraft, setArrayDraft] = useState('2, 5, 9, 14');
  const [targetDraft, setTargetDraft] = useState('14');
  const [promptDraft, setPromptDraft] = useState('');
  const [customError, setCustomError] = useState<string | null>(null);
  const resumable = hasResumableSession();

  const selectedTopic = card.topics.find((topic) => topic.id === selected) ?? null;

  const launch = async (
    kind: 'generate' | 'original' | 'custom',
    payload: Parameters<typeof api.start>[0]
  ) => {
    setBusy(kind);
    setError(null);
    setCustomError(null);
    try {
      const run = await api.start(payload);
      rememberSignature(run.state.exercise.topic, run.state.exercise.signature);
      savePendingRun(run);
      navigate('/practice');
    } catch (err) {
      if (kind === 'custom') setCustomError(errorMessage(err));
      else setError(errorMessage(err));
      setBusy(null);
    }
  };

  const generate = () => {
    if (!selectedTopic || busy) return;
    void launch('generate', {
      mode: 'generated',
      topic: selectedTopic.id,
      exclude: recentSignatures(selectedTopic.id),
    });
  };

  const startOriginal = () => {
    if (busy) return;
    void launch('original', { mode: 'original' });
  };

  const startCustom = () => {
    if (busy) return;
    const parsed = parseArrayInput(arrayDraft);
    if (parsed.error) {
      setCustomError(parsed.error);
      return;
    }
    const target = Number(targetDraft.trim());
    if (targetDraft.trim() === '' || !Number.isInteger(target)) {
      setCustomError('Target must be a whole number.');
      return;
    }
    if (!promptDraft.trim()) {
      setCustomError('Add the question wording for this practice.');
      return;
    }
    void launch('custom', {
      mode: 'custom',
      array: parsed.array,
      target,
      prompt: promptDraft,
    });
  };

  return (
    <div className="min-h-dvh bg-paper paper-grain">
      <header className="sticky top-0 z-30 border-b border-line/80 bg-paper/95 backdrop-blur">
        <div className="mx-auto flex min-h-[62px] max-w-[1400px] flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-2.5 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-2.5">
            <Pebble className="h-9 w-9 shrink-0" />
            <button
              type="button"
              onClick={() => navigate('/')}
              className="font-serif text-[23px] text-aubergine"
            >
              Halfstep
            </button>
            <span className="hidden text-ink/30 sm:inline">/</span>
            <span className="hidden text-[13px] font-medium text-aubergine sm:inline">
              Binary Search
            </span>
            <span className="hidden text-ink/30 sm:inline">/</span>
            <button
              type="button"
              onClick={onOpenConcept}
              className="text-[12.5px] text-ink underline-offset-4 hover:text-aubergine hover:underline"
            >
              Concept Card
            </button>
          </div>

          <div className="flex items-center gap-2">
            {resumable && (
              <button
                type="button"
                onClick={() => navigate('/practice')}
                className="inline-flex items-center gap-1 rounded-md border border-line px-2.5 py-1.5 text-[11.5px] font-medium text-aubergine transition hover:bg-lilac/50"
              >
                <RefreshIcon className="h-3 w-3" />
                Continue Practice
              </button>
            )}
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              className="grid h-8 w-8 place-items-center rounded-md text-ink transition hover:bg-aubergine/[0.07] hover:text-aubergine"
            >
              {theme === 'dark' ? <SunIcon className="h-4 w-4" /> : <MoonIcon className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1240px] px-4 pb-20 pt-8 sm:px-6 lg:px-8 lg:pt-10">
        <div className="max-w-[700px]">
          <p className="eyebrow">Binary Search · guided practice</p>
          <h1 className="mt-2 text-[44px] leading-[0.94] tracking-[-0.02em] sm:text-[58px]">
            Choose what to <em className="italic">practise.</em>
          </h1>
          <p className="mt-3 max-w-[560px] text-[15px] leading-relaxed text-ink">
            Pick a topic and Halfstep generates a fresh, verified question. You trace it, Pip reads
            your reasoning, and the worked answer stays locked until you have had a genuine try.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-5 flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#D9A9A1] bg-[#FBEDEA] px-3.5 py-2.5 text-[12.5px] text-[#7B3B33] dark:border-rose-300/30 dark:bg-rose-400/10 dark:text-rose-200"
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

        <div className="mt-7 grid items-start gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(300px,0.8fr)]">
          <section aria-label="Binary Search topics" className="grid gap-3 sm:grid-cols-2">
            {card.topics.map((topic, index) => {
              const active = selected === topic.id;
              return (
                <button
                  key={topic.id}
                  type="button"
                  onClick={() => setSelected(topic.id)}
                  aria-pressed={active}
                  className={`group rounded-xl border p-4 text-left transition ${
                    active
                      ? 'border-aubergine bg-lilac/70 shadow-[0_14px_30px_-24px_rgba(36,28,42,0.6)]'
                      : 'border-line bg-card hover:border-aubergine/35 hover:bg-lilac/30'
                  }`}
                >
                  <span className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink">
                      Topic {index + 1}
                    </span>
                    <span
                      className={`grid h-5 w-5 place-items-center rounded-full border ${
                        active
                          ? 'border-aubergine bg-aubergine text-paper'
                          : 'border-aubergine/25 text-transparent'
                      }`}
                      aria-hidden="true"
                    >
                      <CheckIcon className="h-3 w-3" />
                    </span>
                  </span>
                  <span className="mt-2 block font-serif text-[24px] leading-tight text-aubergine">
                    {topic.label}
                  </span>
                  <span className="mt-1.5 block text-[12.5px] leading-relaxed text-ink">
                    {topic.description}
                  </span>
                </button>
              );
            })}
          </section>

          <aside className="lg:sticky lg:top-24">
            <section className="rounded-xl border border-aubergine/20 bg-card p-5">
              <p className="eyebrow">Generate question</p>
              {selectedTopic ? (
                <>
                  <h2 className="mt-1.5 font-serif text-[28px] leading-tight text-aubergine">
                    {selectedTopic.label}
                  </h2>
                  <p className="mt-2 text-[13px] leading-relaxed text-ink">
                    {selectedTopic.description}
                  </p>
                  <div className="mt-3 rounded-md bg-stone/70 px-3 py-2 text-[11.5px] leading-relaxed text-plum/80">
                    The server verifies the reference trace before this question is shown. A new
                    array, target and wording are generated; the previous question is avoided.
                  </div>
                  <button
                    type="button"
                    onClick={generate}
                    disabled={Boolean(busy)}
                    className="btn-solid mt-4 inline-flex w-full items-center justify-center gap-2 rounded-md px-4 py-2.5 text-[13px] font-medium disabled:opacity-50"
                  >
                    {busy === 'generate' ? 'Generating…' : 'Generate Question'}
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </>
              ) : (
                <div className="mt-2 rounded-md border border-dashed border-aubergine/25 px-3.5 py-5 text-center">
                  <SearchIcon className="mx-auto h-5 w-5 text-aubergine/50" />
                  <p className="mt-2 text-[13px] leading-relaxed text-ink">
                    Select a topic to generate a verified question.
                  </p>
                </div>
              )}
            </section>

            <section className="mt-3 rounded-xl border border-line bg-card p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="eyebrow">Preset</p>
                  <h2 className="mt-1 font-serif text-[23px] text-aubergine">
                    Original challenge
                  </h2>
                </div>
                <span className="chip bg-pear text-[10px] font-semibold uppercase tracking-[0.1em] text-onpear">
                  Immediate reveal
                </span>
              </div>
              <p className="mt-2 text-[12.5px] leading-relaxed text-ink">
                The nine-element problem from the brief: [{formatArray(card.original.array)}],
                target {card.original.target}.
              </p>
              <button
                type="button"
                onClick={startOriginal}
                disabled={Boolean(busy)}
                className="mt-3 inline-flex items-center gap-1.5 rounded-md border border-aubergine/30 px-3 py-2 text-[12px] font-medium text-aubergine transition hover:bg-lilac/60 disabled:opacity-50"
              >
                {busy === 'original' ? 'Opening…' : 'Practise original'}
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </section>
          </aside>
        </div>

        <section className="mt-8 rounded-xl border border-line bg-card p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="eyebrow">Custom question</p>
              <h2 className="mt-1 font-serif text-[28px] leading-tight text-aubergine">
                Bring your own sorted array.
              </h2>
              <p className="mt-1.5 text-[13px] leading-relaxed text-ink">
                Enter a sorted array, a target, and the wording you want Pip to assess. Custom
                questions use guided practice.
              </p>
            </div>
          </div>

          <div className="mt-4 grid gap-3 lg:grid-cols-[1.2fr_0.55fr_1.25fr_auto] lg:items-end">
            <label className="flex flex-col gap-1">
              <span className="text-[10px] uppercase tracking-[0.1em] text-ink">
                Sorted array
              </span>
              <input
                value={arrayDraft}
                onChange={(event) => {
                  setArrayDraft(event.target.value);
                  setCustomError(null);
                }}
                placeholder="2, 5, 9, 14"
                className="field font-mono text-[13px]"
              />
              <span className="text-[10.5px] text-ink/70">Leave blank for an empty array.</span>
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-[10px] uppercase tracking-[0.1em] text-ink">Target</span>
              <input
                value={targetDraft}
                onChange={(event) => {
                  setTargetDraft(event.target.value);
                  setCustomError(null);
                }}
                inputMode="numeric"
                placeholder="14"
                className="field font-mono text-[13px]"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-[10px] uppercase tracking-[0.1em] text-ink">
                Question wording
              </span>
              <input
                value={promptDraft}
                onChange={(event) => {
                  setPromptDraft(event.target.value);
                  setCustomError(null);
                }}
                maxLength={320}
                placeholder="Trace how Binary Search finds 14."
                className="field text-[13px]"
              />
            </label>

            <button
              type="button"
              onClick={startCustom}
              disabled={Boolean(busy)}
              className="btn-solid inline-flex items-center justify-center gap-2 rounded-md px-4 py-2.5 text-[13px] font-medium disabled:opacity-50"
            >
              {busy === 'custom' ? 'Preparing…' : 'Start custom practice'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          {customError && (
            <p role="alert" className="mt-3 rounded-md bg-[#FBEDEA] px-3 py-2 text-[12px] text-[#7B3B33]">
              {customError}
            </p>
          )}
        </section>
      </main>
    </div>
  );
}
