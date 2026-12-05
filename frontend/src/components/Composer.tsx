import { useEffect, useRef, useState } from 'react';
import { cn } from '../lib/cn';
import { SAMPLES } from '../lib/samples';
import { EyeIcon, RefreshIcon, SendIcon, SparkIcon } from './Icons';

interface ComposerProps {
  onSend: (text: string) => Promise<boolean>;
  onShowSolution: () => Promise<void>;
  onNewRun: () => void;
  busy: boolean;
  completed: boolean;
  hintsLeft: number;
  turnsLeft: number;
}

const MAX = 2000;

export function Composer({
  onSend,
  onShowSolution,
  onNewRun,
  busy,
  completed,
  hintsLeft,
  turnsLeft,
}: ComposerProps) {
  const [text, setText] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [showSamples, setShowSamples] = useState(
    () => typeof window === 'undefined' || window.innerWidth >= 640
  );
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 168)}px`;
  }, [text]);

  const submit = async () => {
    const value = text.trim();
    if (!value || busy || completed) return;
    setText('');
    const ok = await onSend(value);
    if (!ok) setText(value);
  };

  const sendSample = async (value: string) => {
    if (busy || completed) return;
    setText('');
    await onSend(value);
  };

  if (completed) {
    return (
      <div className="border-t border-white/[0.06] bg-ink-950/40 px-4 py-3">
        <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-3">
          <p className="text-[12px] text-zinc-500">
            This run is complete. Every counter is reset when you start again.
          </p>
          <button type="button" className="btn-ghost px-3.5 py-2 text-xs" onClick={onNewRun}>
            <RefreshIcon className="h-3.5 w-3.5" />
            Start new run
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="border-t border-white/[0.06] bg-ink-950/40 px-3 pb-3 pt-2.5 sm:px-4 sm:pb-4">
      <div className="mx-auto max-w-3xl">
        <div className="mb-2 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setShowSamples((v) => !v)}
            className="inline-flex items-center gap-1.5 text-[10.5px] font-medium uppercase tracking-wider text-zinc-500 transition hover:text-zinc-300"
            aria-expanded={showSamples}
          >
            <SparkIcon className="h-3 w-3" />
            Demo shortcuts
            <span className="text-zinc-600">· sends instantly</span>
          </button>
          <span className="hidden text-[10.5px] text-zinc-600 sm:block">
            {turnsLeft} attempt{turnsLeft === 1 ? '' : 's'} left · {hintsLeft} hint{hintsLeft === 1 ? '' : 's'} left
          </span>
        </div>

        {showSamples && (
          <div className="mb-2.5 flex flex-wrap gap-1.5">
            {SAMPLES.map((sample) => (
              <button
                key={sample.label}
                type="button"
                title={sample.hint}
                onClick={() => void sendSample(sample.text)}
                disabled={busy}
                className="group rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1 text-[11px] text-zinc-400 transition hover:border-emerald-400/30 hover:bg-emerald-400/[0.06] hover:text-emerald-200 disabled:opacity-40"
              >
                {sample.label}
              </button>
            ))}
          </div>
        )}

        <div
          className={cn(
            'rounded-2xl border bg-white/[0.03] transition focus-within:border-emerald-400/30 focus-within:bg-white/[0.05]',
            'border-white/[0.09]'
          )}
        >
          <label htmlFor="answer" className="sr-only">
            Your answer to the practice problem
          </label>
          <textarea
            id="answer"
            ref={textareaRef}
            value={text}
            rows={2}
            maxLength={MAX}
            placeholder="Explain how binary search finds 31 — start with low, high and mid…"
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                void submit();
              }
            }}
            disabled={busy}
            className="block max-h-[168px] w-full resize-none bg-transparent px-3.5 pb-1 pt-3 text-[13.5px] leading-relaxed text-zinc-100 placeholder:text-zinc-600 focus:outline-none disabled:opacity-60"
          />

          <div className="flex items-end justify-between gap-2 px-2 pb-2">
            <div className="flex items-center gap-1">
              {confirming ? (
                <>
                  <button
                    type="button"
                    className="btn-base rounded-lg border border-amber-400/30 bg-amber-400/15 px-2.5 py-2 text-[11px] text-amber-200 hover:bg-amber-400/25"
                    onClick={() => {
                      setConfirming(false);
                      void onShowSolution();
                    }}
                    disabled={busy}
                  >
                    Reveal solution
                  </button>
                  <button
                    type="button"
                    className="btn-subtle !px-2 !py-2"
                    onClick={() => setConfirming(false)}
                  >
                    Cancel
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  className="btn-subtle"
                  onClick={() => setConfirming(true)}
                  disabled={busy}
                  title="Ends this run and shows the worked solution"
                >
                  <EyeIcon className="h-3.5 w-3.5" />
                  Show solution
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              {text.length > MAX - 200 && (
                <span className="font-mono text-[10px] text-zinc-600">
                  {text.length}/{MAX}
                </span>
              )}
              <span className="hidden items-center gap-1 text-[10px] text-zinc-600 sm:flex">
                <span className="kbd">Enter</span> send
                <span className="kbd">Shift+Enter</span> newline
              </span>
              <button
                type="button"
                className="btn-primary !rounded-lg px-3 py-2 text-xs"
                onClick={() => void submit()}
                disabled={busy || !text.trim()}
              >
                {busy ? 'Sending…' : 'Send'}
                <SendIcon className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
