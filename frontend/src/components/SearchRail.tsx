import { useEffect, useMemo, useRef, useState } from 'react';
import { cn } from '../lib/cn';
import type { ConceptCard, Solution } from '../types';
import { CheckIcon, ChevronLeft, ChevronRight } from './icons';

type Practice = ConceptCard['practice'];
type Phase = 'inspect' | 'discard';

interface Step {
  key: string;
  low: number;
  high: number;
  mid: number | null;
  value: number | null;
  nextLow: number;
  nextHigh: number;
  sentence: string;
  found: boolean;
}

function useReducedMotion() {
  const [reduced, setReduced] = useState(() =>
    typeof window === 'undefined'
      ? false
      : window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReduced(query.matches);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);

  return reduced;
}

function TargetChip({ target }: { target: number }) {
  return (
    <span className="inline-flex shrink-0 items-center rounded-md bg-pear px-3.5 py-2 text-[14px] font-semibold text-onpear sm:px-5 sm:py-3 sm:text-[17px]">
      Target {target}
    </span>
  );
}

function MobileRailHeader({ target }: { target: number }) {
  return (
    <div className="mb-3 flex items-center justify-between sm:hidden">
      <span className="text-[10px] uppercase tracking-[0.14em] text-white/45">Indexed array</span>
      <TargetChip target={target} />
    </div>
  );
}

function ArrayGutters() {
  return (
    <div className="hidden shrink-0 flex-col sm:flex" aria-hidden="true">
      <span className="flex h-4 items-center font-serif text-[11px] italic text-white/40">index</span>
      <span className="h-2" />
      <span className="mt-1 flex h-10 items-center font-serif text-[11px] italic text-white/40 sm:h-14">
        value
      </span>
    </div>
  );
}

function NeutralRail({ practice }: { practice: Practice }) {
  return (
    <div className="px-3 py-4 sm:px-5 sm:py-4">
      <MobileRailHeader target={practice.target} />

      <div className="flex items-stretch gap-3 sm:gap-4">
        <ArrayGutters />

        <div className="grid min-w-0 flex-1 grid-cols-9 gap-1 sm:gap-2">
          {practice.array.map((value, index) => (
            <div key={index} className="flex flex-col items-center">
              <span className="flex h-4 items-end font-mono text-[9px] text-white/55 sm:text-[12px]">
                {index}
              </span>
              <span className="h-2 w-px bg-white/25" aria-hidden="true" />
              <div className="mt-1 grid h-10 w-full place-items-center rounded-md bg-white/[0.13] font-mono text-[13px] font-semibold text-white sm:h-14 sm:text-[22px]">
                {value}
              </div>
            </div>
          ))}
        </div>

        <span className="hidden w-px shrink-0 bg-white/15 sm:block" aria-hidden="true" />
        <div className="hidden shrink-0 items-center sm:flex">
          <TargetChip target={practice.target} />
        </div>
      </div>
    </div>
  );
}

function TraceTable({ solution, stepKey }: { solution: Solution; stepKey: string }) {
  return (
    <details className="mt-4 border-t border-white/10 pt-3">
      <summary className="cursor-pointer select-none text-[12px] font-medium text-white/55 hover:text-white">
        View the full trace table
      </summary>

      <div className="mt-2 overflow-x-auto rounded-md border border-white/10">
        <table className="w-full min-w-[540px] border-collapse text-left">
          <caption className="sr-only">
            Binary search trace for target {solution.final.target}: three iterations, found at index{' '}
            {solution.final.index}.
          </caption>
          <thead>
            <tr className="border-b border-white/10 text-[10px] uppercase tracking-[0.12em] text-white/40">
              <th scope="col" className="px-2 py-2 font-semibold sm:px-3">
                Iteration
              </th>
              <th scope="col" className="px-2 py-2 font-semibold sm:px-3">
                low
              </th>
              <th scope="col" className="px-2 py-2 font-semibold sm:px-3">
                high
              </th>
              <th scope="col" className="px-2 py-2 font-semibold sm:px-3">
                mid
              </th>
              <th scope="col" className="px-2 py-2 font-semibold sm:px-3">
                array[mid]
              </th>
              <th scope="col" className="px-2 py-2 font-semibold sm:px-3">
                Decision
              </th>
            </tr>
          </thead>
          <tbody className="text-[12px]">
            {solution.iterations.map((row) => {
              const active = stepKey === `iteration-${row.iteration}`;
              const found = row.value === solution.final.target;
              return (
                <tr
                  key={row.iteration}
                  className={cn(
                    'border-b border-white/[0.07] transition-colors last:border-0',
                    active ? 'bg-white/[0.07]' : found ? 'bg-pear/[0.07]' : 'bg-transparent'
                  )}
                >
                  <td className="px-2 py-2 font-mono text-white/50 sm:px-3">{row.iteration}</td>
                  <td className="px-2 py-2 font-mono text-white/85 sm:px-3">{row.low}</td>
                  <td className="px-2 py-2 font-mono text-white/85 sm:px-3">{row.high}</td>
                  <td className="px-2 py-2 font-mono font-semibold text-white sm:px-3">{row.mid}</td>
                  <td className="px-2 py-2 font-mono text-white sm:px-3">{row.value}</td>
                  <td className="px-2 py-2 text-white/65 sm:px-3">{row.decision}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </details>
  );
}

function ReplayRail({
  practice,
  solution,
  jumpTo,
  onReview,
}: {
  practice: Practice;
  solution: Solution;
  jumpTo?: { step: number; nonce: number } | null;
  onReview?: () => void;
}) {
  const reduced = useReducedMotion();

  const steps = useMemo<Step[]>(() => {
    const last = practice.array.length - 1;

    const compare = (value: number, mid: number) =>
      value === practice.target
        ? `Target found at index ${mid}.`
        : value < practice.target
          ? `Since ${practice.target} > ${value}, set low = ${mid + 1}.`
          : `Since ${practice.target} < ${value}, set high = ${mid - 1}.`;

    const built: Step[] = [
      {
        key: 'start',
        low: 0,
        high: last,
        mid: null,
        value: null,
        nextLow: 0,
        nextHigh: last,
        sentence: `Bounds 0–${last}. Find the middle before comparing.`,
        found: false,
      },
    ];

    solution.iterations.forEach((row, index) => {
      const next = solution.iterations[index + 1];
      built.push({
        key: `iteration-${row.iteration}`,
        low: row.low,
        high: row.high,
        mid: row.mid,
        value: row.value,
        nextLow: next ? next.low : row.low,
        nextHigh: next ? next.high : row.high,
        sentence: `Bounds ${row.low}–${row.high}, mid ${row.mid}, value ${row.value}. ${compare(
          row.value,
          row.mid
        )}`,
        found: row.value === practice.target,
      });
    });

    return built;
  }, [practice.array.length, practice.target, solution.iterations]);

  const [stepIndex, setStepIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>(reduced ? 'discard' : 'inspect');
  const [auto, setAuto] = useState(!reduced);
  const skipFade = useRef(false);

  // reset whenever the revealed solution changes (new run)
  useEffect(() => {
    setStepIndex(0);
    setAuto(!reduced);
    setPhase(reduced ? 'discard' : 'inspect');
  }, [solution, reduced]);

  // two-beat step: highlight the midpoint, then fade the discarded half
  useEffect(() => {
    if (reduced) {
      setPhase('discard');
      return;
    }
    if (skipFade.current) {
      skipFade.current = false;
      setPhase('discard');
      return;
    }
    setPhase('inspect');
    const timer = window.setTimeout(() => setPhase('discard'), 520);
    return () => window.clearTimeout(timer);
  }, [stepIndex, reduced]);

  useEffect(() => {
    if (!jumpTo) return;
    setAuto(false);
    setStepIndex(Math.max(0, Math.min(steps.length - 1, jumpTo.step)));
  }, [jumpTo, steps.length]);

  useEffect(() => {
    if (!auto || reduced || stepIndex >= steps.length - 1) return;
    const timer = window.setTimeout(
      () => setStepIndex((current) => Math.min(current + 1, steps.length - 1)),
      1500
    );
    return () => window.clearTimeout(timer);
  }, [auto, reduced, stepIndex, steps.length]);

  const step = steps[Math.min(stepIndex, steps.length - 1)];
  const isLast = stepIndex === steps.length - 1;

  const liveLow = phase === 'discard' ? step.nextLow : step.low;
  const liveHigh = phase === 'discard' ? step.nextHigh : step.high;

  const back = () => {
    setAuto(false);
    skipFade.current = true;
    setStepIndex((current) => Math.max(0, current - 1));
  };

  const next = () => {
    setAuto(false);
    setStepIndex((current) => Math.min(steps.length - 1, current + 1));
  };

  return (
    <div className="px-3 py-4 sm:px-5 sm:py-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-[10px] uppercase tracking-[0.16em] text-white/45">Replay</p>
          <h2 className="font-serif text-[21px] leading-tight text-white sm:text-[23px]">
            Why This Half?
          </h2>
        </div>
        <p className="font-mono text-[11px] text-white/45">
          Step {stepIndex + 1} of {steps.length}
        </p>
      </div>

      <div className="mt-4">
        <MobileRailHeader target={practice.target} />

        <div className="flex items-stretch gap-3 sm:gap-4">
          <ArrayGutters />

          <div className="grid min-w-0 flex-1 grid-cols-9 gap-1 sm:gap-2">
            {practice.array.map((value, index) => {
              const live = index >= liveLow && index <= liveHigh;
              const isMid = step.mid === index;

              const markers: string[] = [];
              if (step.mid !== null) {
                if (index === step.low) markers.push('low');
                if (index === step.high) markers.push('high');
              }

              return (
                <div key={index} className="flex flex-col items-center">
                  <span className="flex h-4 items-end font-mono text-[9px] text-white/55 sm:text-[12px]">
                    {index}
                  </span>
                  <span className="h-2 w-px bg-white/20" aria-hidden="true" />
                  <div
                    className={cn(
                      'mt-1 grid h-10 w-full place-items-center rounded-md font-mono text-[13px] font-semibold transition-all duration-500 sm:h-14 sm:text-[22px]',
                      isMid
                        ? 'bg-pear text-onpear'
                        : live
                          ? 'bg-white/[0.13] text-white'
                          : 'bg-white/[0.03] text-white/22',
                      isMid && step.found && 'ring-2 ring-pear/60 ring-offset-2 ring-offset-[#21192D]'
                    )}
                  >
                    {value}
                  </div>
                  <span className="mt-1 flex h-4 items-center text-[8px] uppercase tracking-[0.08em] text-white/40 sm:text-[9.5px]">
                    <span className="sm:hidden">
                      {markers.map((marker) => marker[0].toUpperCase()).join('·')}
                    </span>
                    <span className="hidden sm:inline">{markers.join(' · ')}</span>
                  </span>
                </div>
              );
            })}
          </div>

          <span className="hidden w-px shrink-0 bg-white/15 sm:block" aria-hidden="true" />
          <div className="hidden shrink-0 items-center sm:flex">
            <TargetChip target={practice.target} />
          </div>
        </div>
      </div>

      <div className="mt-4 rounded-md bg-white/[0.06] px-4 py-3">
        <p className="text-[14px] leading-relaxed text-white/90 sm:text-[14.5px]" aria-live="polite">
          {step.sentence}
        </p>
      </div>

      {isLast && (
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md bg-pear px-4 py-2.5 text-onpear">
          <CheckIcon className="h-4 w-4" />
          <p className="text-[13.5px] font-semibold">
            Found {solution.final.target} at index {solution.final.index}
          </p>
          <p className="text-[12.5px] text-onpear/70">
            after {solution.final.inspected} inspections
          </p>
        </div>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={back}
          disabled={stepIndex === 0}
          className="inline-flex items-center gap-1 rounded-md border border-white/25 px-3 py-1.5 text-[12.5px] font-medium text-white transition hover:bg-white/10 disabled:opacity-30"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          Back
        </button>
        <button
          type="button"
          onClick={next}
          disabled={isLast}
          className="inline-flex items-center gap-1 rounded-md bg-pear px-3 py-1.5 text-[12.5px] font-semibold text-onpear transition hover:bg-pear/90 disabled:bg-white/10 disabled:text-white/35"
        >
          Next Step
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
        <div className="ml-auto flex flex-wrap items-center gap-x-3 gap-y-1">
          <button
            type="button"
            onClick={() => {
              setStepIndex(0);
              setAuto(true);
            }}
            className="text-[12px] text-white/50 underline underline-offset-2 transition hover:text-white"
          >
            Play again
          </button>
          {onReview && (
            <button
              type="button"
              onClick={onReview}
              className="text-[12px] font-medium text-pear underline underline-offset-2 transition hover:text-pear/80"
            >
              Review your summary →
            </button>
          )}
        </div>
      </div>

      <TraceTable solution={solution} stepKey={step.key} />
    </div>
  );
}

export function SearchRail({
  practice,
  solution,
  jumpTo,
  onReview,
}: {
  practice: Practice;
  solution: Solution | null;
  jumpTo?: { step: number; nonce: number } | null;
  onReview?: () => void;
}) {
  return (
    <section aria-label="Search rail" className="graph-paper-dark overflow-hidden rounded-md border border-black/5 dark:border-white/10">
      {solution ? (
        <ReplayRail practice={practice} solution={solution} jumpTo={jumpTo} onReview={onReview} />
      ) : (
        <NeutralRail practice={practice} />
      )}
    </section>
  );
}
