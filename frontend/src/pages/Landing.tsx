import { useEffect, useState } from 'react';
import { Pebble } from '../components/Pebble';
import { ArrowRight, BulbIcon, MoonIcon, ReplayIcon, SearchIcon, SunIcon } from '../components/icons';
import { normalisePath, type Route } from '../lib/router';
import { clearSession, hasResumableSession } from '../lib/session';
import type { Theme } from '../lib/theme';

const STOPS = [
  { low: 0, high: 8, mid: 4, range: '0–8' },
  { low: 4, high: 8, mid: 6, range: '4–8' },
  { low: 6, high: 8, mid: 7, range: '6–8' },
];

const RULERS = [
  { left: 6, width: 88, top: 58, height: 56, ticks: 18, mid: 50 },
  { left: 50, width: 44, top: 38, height: 52, ticks: 11, mid: 72 },
  { left: 75, width: 19, top: 18, height: 48, ticks: 6, mid: 84.5 },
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
  const ruler = RULERS[stop];
  const markerX = ruler.mid;
  const markerY = ruler.top;
  const annotationLeft = markerX > 75 ? 58 : 72;
  const annotationTop = markerX > 75 ? 26 : 3;
  const arrowPath =
    markerX > 75
      ? `M ${annotationLeft + 6} ${annotationTop + 1} Q ${markerX - 8} ${markerY + 6} ${
          markerX + 2
        } ${markerY + 1}`
      : `M ${annotationLeft + 5} 9 Q ${markerX + 16} ${Math.max(markerY - 20, 12)} ${
          markerX + 6
        } ${markerY - 4}`;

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

      <main className="mx-auto w-full max-w-[1400px] px-4 pb-6 pt-9 sm:px-6 lg:px-8 lg:pt-10">
        <div className="grid items-start gap-9 lg:grid-cols-[minmax(0,0.86fr)_minmax(0,1.14fr)] lg:gap-12">
          <section className="max-w-[540px] pt-1">
            <h1 className="text-[54px] leading-[0.94] tracking-[-0.02em] sm:text-[72px] lg:text-[86px]">
              A little <em className="italic">closer</em>
              <br />
              with every step.
            </h1>

            <div className="mt-5 h-[3px] w-16 rounded-full bg-pear" aria-hidden="true" />

            <p className="mt-5 max-w-[430px] text-[15px] leading-relaxed text-ink sm:text-[16.5px]">
              Learn Binary Search with Pip. Trace a midpoint, narrow the range, and explain your
              next move.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
              <a
                href="/practice"
                onClick={(event) => {
                  event.preventDefault();
                  start();
                }}
                className="btn-solid inline-flex items-center gap-2 rounded-md px-5 py-3 text-[13.5px] font-medium"
              >
                Start Practice
                <ArrowRight className="h-4 w-4" />
              </a>

              {resumable && (
                <a
                  href="/practice"
                  onClick={(event) => {
                    event.preventDefault();
                    navigate('/practice');
                  }}
                  className="inline-flex items-center gap-1.5 text-[13px] font-medium text-aubergine underline-offset-4 hover:underline"
                >
                  Continue Practice
                  <ArrowRight className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
          </section>

          <section
            aria-label="Interactive range-splitting demo"
            className="relative flex min-h-[470px] flex-col overflow-hidden rounded-[28px] border border-white/[0.06] bg-[radial-gradient(120%_120%_at_16%_0%,#1C4D44_0%,#123E36_46%,#0C2C26_100%)] p-5 shadow-[0_30px_70px_-40px_rgba(18,62,54,0.75)] sm:min-h-[530px] sm:p-7 lg:min-h-[560px]"
          >
            <div
              className="pointer-events-none absolute -right-20 -top-24 h-[340px] w-[340px] rounded-full bg-[#F3EBD9]/[0.06] blur-3xl"
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-[#071E1A]/70 to-transparent"
              aria-hidden="true"
            />

            <div className="relative flex flex-1 flex-col justify-end">
              <div className="relative mt-auto h-[310px] sm:h-[350px]">

              <span
                className="absolute z-20 font-serif text-[15px] italic text-[#F2EBDD]/85 sm:text-[17px]"
                style={{ left: `${annotationLeft}%`, top: `${annotationTop}%` }}
              >
                midpoint
              </span>

              <svg
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                className="pointer-events-none absolute inset-0 z-10 h-full w-full"
                aria-hidden="true"
              >
                <defs>
                  <marker
                    id="replay-arrow"
                    viewBox="0 0 10 10"
                    refX="8"
                    refY="5"
                    markerWidth="5"
                    markerHeight="5"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 0 L 10 5 L 0 10 z" fill="#F2EBDD" opacity="0.85" />
                  </marker>
                </defs>
                <path
                  d={`M 80 9 Q ${Math.min(markerX + 18, 92)} ${Math.max(markerY - 22, 12)} ${
                    markerX + 4
                  } ${markerY - 3}`}
                  fill="none"
                  stroke="#F2EBDD"
                  strokeOpacity="0.75"
                  strokeWidth="1.2"
                  vectorEffect="non-scaling-stroke"
                  markerEnd="url(#replay-arrow)"
                  className="ruler-arrow"
                />
              </svg>

              
                {RULERS.map((layer, index) => {
                  const active = index === stop;
                  return (
                    <div
                      key={layer.mid}
                      className={`absolute rounded-full border transition-all duration-500 ${
                        active
                          ? 'border-[#F7F1E4] bg-gradient-to-b from-[#F6EFDF] via-[#EFE6D3] to-[#DFD3BA] opacity-100'
                          : 'border-[#DFD5C2] bg-gradient-to-b from-[#E9E0CD] via-[#E2D8C3] to-[#D4C8B1] opacity-85'
                      } shadow-[0_24px_38px_-18px_rgba(0,0,0,0.55),inset_0_2px_0_rgba(255,255,255,0.65),inset_0_-7px_0_rgba(0,0,0,0.07)]`}
                      style={{
                        left: `${layer.left}%`,
                        width: `${layer.width}%`,
                        top: `${layer.top}%`,
                        height: `${layer.height}px`,
                      }}
                      aria-hidden="true"
                    >
                      <div className="absolute inset-x-5 top-1/2 flex -translate-y-1/2 justify-between">
                        {Array.from({ length: layer.ticks }).map((_, tick) => (
                          <span
                            key={tick}
                            className="h-[13px] w-[1.5px] rounded-full bg-[#123E36]/25"
                          />
                        ))}
                      </div>
                    </div>
                  );
                })}

                <div
                  className="absolute z-50 h-6 w-5 rounded-[5px] bg-[#FF9A57] shadow-[0_4px_10px_rgba(0,0,0,0.35),inset_0_1px_0_rgba(255,255,255,0.35)] transition-all duration-500"
                  style={{ left: `${markerX}%`, top: `${markerY}%`, transform: 'translate(-50%, -45%)' }}
                  aria-hidden="true"
                >
                  <span className="absolute inset-x-1 top-1 h-[2px] rounded bg-white/25" />
                </div>

                <div
                  className="absolute z-40 transition-all duration-500"
                  style={{ left: `${markerX}%`, top: `${markerY}%`, transform: 'translate(-50%, -88%)' }}
                  aria-hidden="true"
                >
                  <Pebble className="h-[76px] w-[76px] drop-shadow-[0_14px_18px_rgba(0,0,0,0.35)] sm:h-[92px] sm:w-[92px]" />
                </div>
              </div>
            </div>

            <div className="relative z-20 mt-2 border-t border-[#F2EBDD]/15 pt-4">
              <div className="flex items-center gap-3 sm:gap-4">
                <label
                  htmlFor="split-slider"
                  className="shrink-0 font-serif text-[17px] italic text-[#F2EBDD] sm:text-[19px]"
                >
                  Slide to split
                </label>

                <div className="relative mx-1 flex-1">
                  <div className="pointer-events-none absolute inset-x-0 top-1/2 h-[2px] -translate-y-1/2 rounded-full bg-[#E58A4F]/90" />
                  {[0, 50, 100].map((position) => (
                    <span
                      key={position}
                      className="pointer-events-none absolute top-1/2 h-[7px] w-[7px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#E58A4F] bg-[#123E36]"
                      style={{ left: `${position}%` }}
                      aria-hidden="true"
                    />
                  ))}
                  <input
                    id="split-slider"
                    type="range"
                    min={0}
                    max={2}
                    step={1}
                    value={stop}
                    onChange={(event) => setStop(Number(event.target.value))}
                    aria-label="Slide to split the range"
                    aria-valuetext={`Step ${stop + 1} of 3, range ${current.range}, midpoint ${current.mid}`}
                    className="split-slider-stage"
                  />
                </div>

                <span className="hidden h-6 w-px shrink-0 bg-[#F2EBDD]/25 sm:block" aria-hidden="true" />
                <span className="shrink-0 whitespace-nowrap font-mono text-[10px] text-[#F2EBDD]/80 sm:text-[10.5px]">
                  Step {stop + 1} of 3
                </span>
              </div>

              <p className="mt-1.5 font-mono text-[9.5px] uppercase tracking-[0.1em] text-[#F2EBDD]/45">
                range {current.range} · midpoint {current.mid}
              </p>
            </div>
          </section>
        </div>

        <div className="mt-8 border-t border-line/70 py-5 sm:mt-10">
          <div className="grid gap-4 sm:grid-cols-3 sm:gap-0 sm:divide-x sm:divide-line/80">
            {[
              {
                icon: SearchIcon,
                label: 'Trace your thinking',
              },
              {
                icon: BulbIcon,
                label: 'Get a hint',
              },
              {
                icon: ReplayIcon,
                label: 'Replay each step',
              },
            ].map(({ icon: Icon, label }) => (
              <div key={label} className="flex items-center gap-3 sm:justify-center sm:px-6">
                <Icon className="h-5 w-5 text-aubergine/70" />
                <span className="font-serif text-[19px] text-aubergine sm:text-[21px]">{label}</span>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
