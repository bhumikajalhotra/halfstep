import { useEffect, useMemo, useState } from 'react';
import { cn } from '../lib/cn';
import type { ConceptCard, Solution } from '../types';
import { CheckIcon, ChevronLeft, ChevronRight } from './icons';

type Practice = ConceptCard['practice'];

interface Step {
  key: string;
  label: string;
  low: number;
  high: number;
  mid: number | null;
  value: number | null;
  decision: string;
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
    <span className="inline-flex shrink-0 items-center rounded-lg bg-pear px-4 py-2.5 text-[15px] font-semibold text-aubergine sm:px-5 sm:text-[17px]">
      Target {target}
    </span>
  );
}

function TraceTable({ solution, step }: { solution: Solution; step: Step }) {
  return (
    <div className="mt-4 overflow-x-auto rounded-lg border border-aubergine/15 bg-card">
      <table className="w-full min-w-[540px] border-collapse text-left">
        <caption className="sr-only">
          Worked trace of Binary Search for target {solution.final.target}: three iterations, found at
          index {solution.final.index}.
        </caption>
        <thead>
          <tr className="border-b border-aubergine/15 text-[10px] uppercase tracking-[0.12em] text-ink">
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
        <tbody className="text-[12.5px]">
          {solution.iterations.map((row) => {
            const active = step.key === `iteration-${row.iteration}`;
            return (
              <tr
                key={row.iteration}
                className={cn(
                  'border-b border-aubergine/10 transition-colors last:border-0',
                  active ? 'bg-lilac/80' : 'bg-transparent'
                )}
              >
                <td className="px-2 py-2 font-mono text-[11.5px] text-ink sm:px-3">{row.iteration}</td>
                <td className="px-2 py-2 font-mono text-aubergine sm:px-3">{row.low}</td>
                <td className="px-2 py-2 font-mono text-aubergine sm:px-3">{row.high}</td>
                <td className="px-2 py-2 font-mono font-semibold text-aubergine sm:px-3">{row.mid}</td>
                <td className="px-2 py-2 font-mono text-aubergine sm:px-3">{row.value}</td>
                <td className="px-2 py-2 text-plum/85 sm:px-3">{row.decision}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function TraceRail({ practice, solution }: { practice: Practice; solution: Solution }) {
  const reduced = useReducedMotion();

  const steps = useMemo<Step[]>(
    () => [
      {
        key: 'start',
        label: 'Start',
        low: 0,
        high: practice.array.length - 1,
        mid: null,
        value: null,
        decision: `Set low = 0 and high = ${practice.array.length - 1}.`,
      },
      ...solution.iterations.map((row) => ({
        key: `iteration-${row.iteration}`,
        label: `Iteration ${row.iteration}`,
        low: row.low,
        high: row.high,
        mid: row.mid,
        value: row.value,
        decision: row.decision,
      })),
    ],
    [practice.array.length, solution.iterations]
  );

  const [stepIndex, setStepIndex] = useState(0);
  const [auto, setAuto] = useState(!reduced);

  useEffect(() => {
    setStepIndex(reduced ? steps.length - 1 : 0);
    setAuto(!reduced);
  }, [solution, reduced, steps.length]);

  useEffect(() => {
    if (!auto || reduced || stepIndex >= steps.length - 1) return;
    const timer = window.setTimeout(
      () => setStepIndex((current) => Math.min(current + 1, steps.length - 1)),
      850
    );
    return () => window.clearTimeout(timer);
  }, [auto, reduced, stepIndex, steps.length]);

  const step = steps[Math.min(stepIndex, steps.length - 1)];
  const isLast = stepIndex === steps.length - 1;
  const found = step.mid !== null && step.value === practice.target;

  const liveText =
    step.mid === null
      ? `Start. low is ${step.low} and high is ${step.high}.`
      : `${step.label}. low ${step.low}, high ${step.high}, mid ${step.mid}, array at mid is ${step.value}. ${step.decision}`;

  return (
    <div className="px-3 py-4 sm:px-5 sm:py-5">
      <div className="mb-3 flex items-center justify-between gap-3">
        <p className="eyebrow !text-aubergine/70">Worked solution</p>
        <div className="flex items-center gap-2 md:hidden">
          <TargetChip target={practice.target} />
        </div>
      </div>

      <div className="flex items-center gap-4">
        <div className="min-w-0 flex-1">
          <div className="grid grid-cols-9 gap-1 sm:gap-2" aria-hidden="true">
            {practice.array.map((value, index) => {
              const inRange = index >= step.low && index <= step.high;
              const isMid = step.mid === index;
              const isFound = isMid && found;

              const markers: string[] = [];
              if (index === step.low) markers.push('low');
              if (index === step.high) markers.push('high');
              if (isMid) markers.push('mid');

              return (
                <div key={index} className="flex min-w-0 flex-col items-center">
                  <span className="mb-1 font-mono text-[9px] text-aubergine/55 sm:text-[11px]">
                    {index}
                  </span>
                  <div
                    className={cn(
                      'grid h-10 w-full place-items-center rounded-md border font-mono text-[13px] font-semibold transition-all duration-500 sm:h-14 sm:rounded-lg sm:text-[22px]',
                      inRange
                        ? 'border-[#D5CABA] bg-card text-aubergine'
                        : 'border-[#E7DDF0] bg-[#FBF8FE] text-aubergine/40',
                      isMid && 'border-aubergine/50 bg-pear text-aubergine',
                      isFound && 'ring-2 ring-aubergine ring-offset-2 ring-offset-[#F4EEF9]'
                    )}
                  >
                    {value}
                  </div>
                  <span className="mt-1 flex h-4 items-center text-[9.5px] uppercase tracking-[0.08em] text-aubergine/60 sm:text-[10px]">
                    <span className="text-[8px] sm:hidden">
                      {markers.map((marker) => marker[0].toUpperCase()).join('·')}
                    </span>
                    <span className="hidden sm:inline">{markers.join(' · ')}</span>
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="hidden h-14 w-px shrink-0 bg-aubergine/15 md:block" />
        <div className="hidden shrink-0 md:block">
          <TargetChip target={practice.target} />
        </div>
      </div>

      <div className="mt-3 rounded-lg border border-aubergine/15 bg-card/80 px-3.5 py-2.5">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <p className="text-[13.5px] text-plum">
            <span className="font-semibold text-aubergine">{step.label}</span>
            <span className="text-ink"> · low </span>
            <span className="font-mono text-aubergine">{step.low}</span>
            <span className="text-ink"> · high </span>
            <span className="font-mono text-aubergine">{step.high}</span>
            {step.mid !== null && (
              <>
                <span className="text-ink"> · mid </span>
                <span className="font-mono text-aubergine">{step.mid}</span>
                <span className="text-ink"> · array[mid] = </span>
                <span className="font-mono text-aubergine">{step.value}</span>
              </>
            )}
          </p>
          <p className="font-mono text-[12px] text-ink">{step.decision}</p>
        </div>
      </div>

      {isLast && (
        <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg bg-pear px-3.5 py-2.5 text-aubergine">
          <CheckIcon className="h-4 w-4" />
          <p className="text-[14px] font-semibold">
            Found {solution.final.target} at index {solution.final.index}
          </p>
          <p className="text-[12.5px] text-aubergine/70">
            {solution.final.inspected} middle elements inspected
          </p>
        </div>
      )}

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            className="grid h-8 w-8 place-items-center rounded-md border border-aubergine/25 text-aubergine transition hover:bg-lilac disabled:opacity-30"
            onClick={() => {
              setAuto(false);
              setStepIndex((current) => Math.max(0, current - 1));
            }}
            disabled={stepIndex === 0}
            aria-label="Previous step"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          <span className="tnum px-1 text-[12px] font-medium text-ink">
            Step {stepIndex + 1} of {steps.length}
          </span>
          <button
            type="button"
            className="grid h-8 w-8 place-items-center rounded-md border border-aubergine/25 text-aubergine transition hover:bg-lilac disabled:opacity-30"
            onClick={() => {
              setAuto(false);
              setStepIndex((current) => Math.min(steps.length - 1, current + 1));
            }}
            disabled={isLast}
            aria-label="Next step"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            className="btn-quiet ml-1"
            onClick={() => {
              setStepIndex(0);
              setAuto(true);
            }}
          >
            Replay
          </button>
        </div>
        <p className="sr-only" aria-live="polite">
          {liveText}
        </p>
      </div>

      <TraceTable solution={solution} step={step} />

      <p className="mt-1.5 text-[10.5px] text-ink sm:hidden">
        Scroll the table sideways for the decision column →
      </p>

      <p className="mt-3 text-[12.5px] leading-relaxed text-ink">{solution.why}</p>
    </div>
  );
}

export function SearchRail({ practice, solution }: { practice: Practice; solution: Solution | null }) {
  return (
    <section aria-label="Search rail" className="panel graph-paper overflow-hidden">
      {solution ? (
        <TraceRail practice={practice} solution={solution} />
      ) : (
        <div className="px-3 py-4 sm:px-5 sm:py-5">
          <div className="mb-3 flex items-center justify-between gap-3 md:hidden">
            <span className="eyebrow">Indexed array</span>
            <TargetChip target={practice.target} />
          </div>

          <div className="flex items-center gap-4">
            <div className="min-w-0 flex-1">
              <div className="grid grid-cols-9 gap-1 sm:gap-2">
                {practice.array.map((value, index) => (
                  <div key={index} className="flex min-w-0 flex-col items-center">
                    <span className="mb-1 font-mono text-[9px] text-aubergine/55 sm:text-[11px]">
                      {index}
                    </span>
                    <div className="grid h-10 w-full place-items-center rounded-md border border-[#D5CABA] bg-card font-mono text-[13px] font-semibold text-aubergine sm:h-14 sm:rounded-lg sm:text-[22px]">
                      {value}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="hidden h-14 w-px shrink-0 bg-aubergine/15 md:block" />
            <div className="hidden shrink-0 md:block">
              <TargetChip target={practice.target} />
            </div>
          </div>

          <p className="mt-2 hidden text-[11.5px] text-aubergine/50 md:block">
            Index labels are zero-based, matching the algorithm.
          </p>
        </div>
      )}
    </section>
  );
}
