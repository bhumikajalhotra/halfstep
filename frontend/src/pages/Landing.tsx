import { useEffect, useState } from 'react';
import { Pebble } from '../components/Pebble';
import { MoonIcon, SunIcon } from '../components/icons';
import { normalisePath, type Route } from '../lib/router';
import { clearSession, hasResumableSession } from '../lib/session';
import type { Theme } from '../lib/theme';

const STOPS = [
  { low: 0, high: 8, mid: 4, range: '0–8' },
  { low: 4, high: 8, mid: 6, range: '4–8' },
  { low: 6, high: 8, mid: 7, range: '6–8' },
];

interface LandingProps {
  navigate: (to: Route) => void;
  theme: Theme;
  onToggleTheme: () => void;
  onOpenConcept: () => void;
}

export function Landing({ navigate, theme, onToggleTheme, onOpenConcept }: LandingProps) {
  const [stop, setStop] = useState(0);
  const [resumable, setResumable] = useState(false);

  useEffect(() => {
    setResumable(hasResumableSession());
  }, []);

  const current = STOPS[stop];
  const pebbleLeft = ((current.mid + 0.5) / 9) * 100;
  const fillLeft = (current.low / 9) * 100;
  const fillWidth = ((current.high - current.low + 1) / 9) * 100;

  const start = () => {
    clearSession();
    navigate('/practice');
  };

  return (
    <div className="flex min-h-dvh flex-col bg-paper paper-grain">
      <header className="border-b border-line/70">
        <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => navigate(normalisePath('/'))}
            className="flex items-center gap-2.5"
            aria-label="Halfstep home"
          >
            <Pebble className="h-9 w-9" />
            <span className="font-serif text-[24px] text-aubergine">Halfstep</span>
          </button>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onOpenConcept}
              className="text-[12.5px] text-aubergine underline-offset-4 hover:underline"
            >
              Concept Card <span aria-hidden="true">↗</span>
            </button>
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

      <main className="mx-auto flex w-full max-w-[1400px] flex-1 flex-col px-4 sm:px-6 lg:px-8">
        <div className="grid flex-1 items-center gap-10 py-10 lg:grid-cols-[1.03fr_0.97fr] lg:gap-12 lg:py-12">
          <div className="max-w-[620px]">
            <h1 className="text-[52px] leading-[0.94] tracking-[-0.02em] sm:text-[76px] lg:text-[92px]">
              A little closer
              <br />
              with every step.
            </h1>

            <div className="mt-6 h-[3px] w-16 rounded-full bg-pear" aria-hidden="true" />

            <p className="mt-6 max-w-[470px] text-[16px] leading-relaxed text-ink sm:text-[17px]">
              Learn Binary Search by tracing your own reasoning with an AI tutor. Every attempt,
              midpoint, and boundary — one careful step at a time.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={start}
                className="btn-solid rounded-md px-6 py-3 text-[14px] font-medium"
              >
                Start Practice
              </button>

              {resumable && (
                <button
                  type="button"
                  onClick={() => navigate('/practice')}
                  className="btn-outline rounded-md px-5 py-3 text-[13.5px] font-medium"
                >
                  Continue Practice
                </button>
              )}
            </div>

            {resumable && (
              <p className="mt-2.5 text-[11.5px] text-ink/70">
                A run from this tab is still open. Continue picks up your draft and counters.
              </p>
            )}
          </div>

          <div className="relative mx-auto w-full max-w-[600px] px-2">
            <div className="relative pt-28">
              <div className="relative h-[76px] rounded-full border border-line bg-stone/80 shadow-[inset_0_2px_6px_rgba(18,62,54,0.06)]">
                <div
                  className="absolute inset-y-0 rounded-full bg-lilac/75 transition-all duration-500"
                  style={{ left: `${fillLeft}%`, width: `${fillWidth}%` }}
                  aria-hidden="true"
                />

                {Array.from({ length: 9 }).map((_, index) => (
                  <span
                    key={index}
                    className="absolute top-1/2 h-7 w-[2px] -translate-y-1/2 rounded-full bg-aubergine/20"
                    style={{ left: `${((index + 0.5) / 9) * 100}%` }}
                    aria-hidden="true"
                  />
                ))}
              </div>

              <div
                className="absolute top-0 -translate-x-1/2 transition-[left] duration-500"
                style={{ left: `calc(4px + (100% - 8px) * ${pebbleLeft / 100})` }}
                aria-hidden="true"
              >
                <Pebble className="h-[112px] w-[112px] drop-shadow-[0_14px_20px_rgba(18,62,54,0.18)] sm:h-[132px] sm:w-[132px]" />
                <div className="mx-auto -mt-2 h-8 w-10 rounded-md bg-pear shadow-sm" />
              </div>
            </div>

            <p className="mt-6 text-center font-mono text-[10.5px] uppercase tracking-[0.14em] text-ink">
              Stop {stop + 1} of 3 · range {current.range} · midpoint {current.mid}
            </p>
          </div>
        </div>

        <div className="border-t border-line/70 py-6 sm:py-7">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-8">
            <label
              htmlFor="split-slider"
              className="shrink-0 font-serif text-[24px] italic text-aubergine sm:text-[27px]"
            >
              Slide to split
            </label>

            <input
              id="split-slider"
              type="range"
              min={0}
              max={2}
              step={1}
              value={stop}
              onChange={(event) => setStop(Number(event.target.value))}
              aria-label="Slide to split the range"
              aria-valuetext={`Stop ${stop + 1} of 3, range ${current.range}, midpoint ${current.mid}`}
              className="split-slider"
            />
          </div>

          <p className="mt-2 text-[12px] text-ink/70">
            Each stop halves the range and moves the pebble to the new midpoint. Nothing here
            touches your practice run.
          </p>
        </div>
      </main>
    </div>
  );
}
