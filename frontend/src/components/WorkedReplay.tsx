import { useEffect, useMemo, useState } from 'react';
import { cn } from '../lib/cn';
import { buildReplaySteps, replayExplanation } from '../lib/replay';
import type { Exercise, Solution } from '../types';
import { CheckIcon, ChevronLeft, ChevronRight } from './icons';

interface WorkedReplayProps {
  practice: Exercise;
  solution: Solution;
  replyLanguage: string;
  jumpTo?: { step: number; nonce: number } | null;
  onReview?: () => void;
}

export function WorkedReplay({
  practice,
  solution,
  replyLanguage,
  jumpTo,
  onReview,
}: WorkedReplayProps) {
  const steps = useMemo(() => buildReplaySteps(practice, solution), [practice, solution]);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (!jumpTo) return;
    setIndex(Math.max(0, Math.min(steps.length - 1, jumpTo.step)));
  }, [jumpTo, steps.length]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (event.key === 'ArrowRight') {
        event.preventDefault();
        setIndex((current) => Math.min(steps.length - 1, current + 1));
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        setIndex((current) => Math.max(0, current - 1));
      } else if (event.key === 'Home') {
        event.preventDefault();
        setIndex(0);
      } else if (event.key === 'End') {
        event.preventDefault();
        setIndex(steps.length - 1);
      }
    };

    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [steps.length]);

  const step = steps[Math.min(index, steps.length - 1)];
  const explanation = replayExplanation(step, replyLanguage, practice.target);
  const isFirst = index === 0;
  const isLast = index === steps.length - 1;

  const conditionSteps = steps
    .map((value, position) => ({ value, position }))
    .filter((entry) => entry.value.kind === 'condition');
  const foundStep = steps.find((value) => value.kind === 'found');
  const absentStep = steps.find((value) => value.kind === 'absent');
  const terminalStep = foundStep ?? absentStep;

  const jumpPoints = [
    { label: 'Start', position: 0, active: step.iteration === 0 },
    ...conditionSteps.map((entry) => ({
      label: `Iteration ${entry.value.iteration}`,
      position: entry.position,
      active:
        step.iteration === entry.value.iteration &&
        step.kind !== 'found' &&
        step.kind !== 'absent',
    })),
    ...(terminalStep
      ? [
          {
            label: foundStep ? 'Found' : 'Not found',
            position: steps.indexOf(terminalStep),
            active: step.kind === 'found' || step.kind === 'absent',
          },
        ]
      : []),
  ];

  const target = practice.target;

  return (
    <div className="px-4 pb-4 pt-4">
      <p className="font-serif text-[15px] italic text-ink">
        One calculation at a time — every bound, pointer, and inspection derived from the
        selected step.
      </p>

      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        {jumpPoints.map((point) => (
          <button
            key={point.label}
            type="button"
            onClick={() => setIndex(point.position)}
            aria-current={point.active ? 'step' : undefined}
            className={cn(
              'rounded-md border px-2.5 py-1 text-[11px] font-medium transition',
              point.active
                ? 'border-aubergine bg-aubergine text-paper'
                : 'border-line text-ink hover:border-aubergine/40 hover:text-aubergine'
            )}
          >
            {point.label}
          </button>
        ))}
        <span className="ml-auto font-mono text-[10.5px] text-ink">
          Step {index + 1} of {steps.length}
        </span>
      </div>

      <div
        className="relative mt-3 pt-8"
        style={{
          maxWidth: practice.array.length <= 4 ? `${practice.array.length * 72}px` : undefined,
          marginInline: 'auto',
        }}
      >
        <div className="mb-2 flex items-center justify-between">
          <p className="text-[9.5px] uppercase tracking-[0.14em] text-ink">Indexed array</p>
          <span
            className={cn(
              'chip border font-mono text-[10px] transition-colors',
              step.kind === 'lookup'
                ? 'border-pear bg-pear/25 text-aubergine'
                : 'border-line bg-card text-ink'
            )}
          >
            Inspections {step.inspected} / {solution.final.inspected}
          </span>
        </div>

        {practice.array.length === 0 ? (
          <div className="rounded-md border border-dashed border-aubergine/25 px-3.5 py-4 text-center text-[12.5px] text-ink">
            Empty array — the first loop check fails before any midpoint.
          </div>
        ) : (
          <>
        <div
          className="grid gap-1.5"
          style={{ gridTemplateColumns: `repeat(${practice.array.length}, minmax(0, 1fr))` }}
        >
          {practice.array.map((value, position) => {
            const isMid = step.mid === position;
            const isDimmed = position < step.liveLow || position > step.liveHigh;

            return (
              <div key={position} className="relative flex flex-col items-center">
                {isMid && (
                  <span className="absolute -top-5 whitespace-nowrap text-[9.5px] font-medium text-[#B65C24]">
                    mid {position}
                  </span>
                )}
                <div
                  className={cn(
                    'grid h-10 w-full place-items-center rounded-md border font-mono text-[15px] transition-all duration-300 sm:h-12 sm:text-[18px]',
                    isMid
                      ? 'border-[#E58A4F] bg-pear/20 text-aubergine ring-1 ring-[#E58A4F]/40'
                      : 'border-line bg-card text-aubergine',
                    step.found && isMid && 'bg-pear text-onpear',
                    isDimmed && 'opacity-30'
                  )}
                >
                  {value}
                </div>
              </div>
            );
          })}
        </div>

        <div
          className="mt-1 grid gap-1.5"
          style={{ gridTemplateColumns: `repeat(${practice.array.length}, minmax(0, 1fr))` }}
        >
          {practice.array.map((_, position) => (
            <span
              key={position}
              className={cn(
                'text-center font-mono text-[10px] sm:text-[11px]',
                step.mid === position ? 'font-semibold text-[#B65C24]' : 'text-ink/70'
              )}
            >
              {position}
            </span>
          ))}
        </div>

        <div
          className="mt-0.5 grid gap-1.5"
          style={{ gridTemplateColumns: `repeat(${practice.array.length}, minmax(0, 1fr))` }}
        >
          {practice.array.map((_, position) => {
            const isLow = step.low === position;
            const isHigh = step.high === position;

            return (
              <div
                key={position}
                className="flex min-h-[15px] flex-col items-center font-mono text-[9px] leading-tight text-aubergine/75"
              >
                {isLow && <span>low {position}</span>}
                {isHigh && <span>high {position}</span>}
              </div>
            );
          })}
        </div>
          </>
        )}
      </div>

      <div
        className="mt-3 rounded-md border border-line bg-paper/50"
        aria-live="polite"
        aria-atomic="true"
      >
        <div className="border-b border-line/70 px-3.5 py-2.5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-ink">
              Active calculation
            </p>
            <p className="text-[10px] font-medium text-aubergine/70">{step.title}</p>
          </div>
          <p className="mt-1 font-mono text-[12px] leading-relaxed text-aubergine sm:text-[13px]">
            {step.calculation}
          </p>
        </div>

        <div className="px-3.5 py-3">
          <p className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-ink">
            What this means
          </p>
          <p className="mt-1 text-[13px] leading-relaxed text-plum/85" dir="auto">
            {explanation}
          </p>
        </div>
      </div>

      {step.found && (
        <div className="mt-2 flex flex-wrap items-center gap-2 rounded-md bg-pear px-3 py-2 text-onpear">
          <CheckIcon className="h-4 w-4" />
          <p className="text-[12.5px] font-semibold">
            Found at index {solution.final.index} · {solution.final.inspected} middle elements
            inspected.
          </p>
        </div>
      )}

      {step.kind === 'absent' && (
        <div className="mt-2 flex flex-wrap items-center gap-2 rounded-md border border-aubergine/25 bg-lilac/70 px-3 py-2 text-aubergine">
          <CheckIcon className="h-4 w-4" />
          <p className="text-[12.5px] font-semibold">
            Target absent · low = {solution.final.low} &gt; high = {solution.final.high} ·{' '}
            {solution.final.inspected} middle elements inspected.
          </p>
        </div>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setIndex((current) => Math.max(0, current - 1))}
          disabled={isFirst}
          className="btn-outline inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-[12px] disabled:opacity-30"
        >
          <ChevronLeft className="h-3.5 w-3.5" /> Back
        </button>
        <button
          type="button"
          onClick={() => setIndex((current) => Math.min(steps.length - 1, current + 1))}
          disabled={isLast}
          className="btn-solid inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-[12px] disabled:opacity-30"
        >
          Next Step <ChevronRight className="h-3.5 w-3.5" />
        </button>
        <span className="font-mono text-[10px] text-ink">
          {index + 1} / {steps.length}
        </span>
        <span className="ml-auto hidden text-[10px] text-ink/60 sm:inline">
          ← → · Home · End
        </span>
        {onReview && (
          <button
            type="button"
            onClick={onReview}
            className="text-[11px] font-medium text-aubergine underline underline-offset-2"
          >
            Review your summary →
          </button>
        )}
      </div>

      <details className="mt-3 border-t border-line/70 pt-2.5">
        <summary className="cursor-pointer text-[11.5px] text-ink hover:text-aubergine">
          View the full trace table
        </summary>
        <div className="mt-2 overflow-x-auto rounded-md border border-line">
          <table className="w-full min-w-[520px] border-collapse text-left">
            <caption className="sr-only">
              Binary Search trace for target {target}: {solution.iterations.length}{' '}
              {solution.iterations.length === 1 ? 'iteration' : 'iterations'},{' '}
              {solution.final.successful
                ? `found at index ${solution.final.index}`
                : `absent because low ${solution.final.low} is greater than high ${solution.final.high}`}
              .
            </caption>
            <thead>
              <tr className="border-b border-line text-[9.5px] uppercase tracking-[0.1em] text-ink">
                <th scope="col" className="px-2 py-1.5 font-medium">Iteration</th>
                <th scope="col" className="px-2 py-1.5 font-medium">low</th>
                <th scope="col" className="px-2 py-1.5 font-medium">high</th>
                <th scope="col" className="px-2 py-1.5 font-medium">mid</th>
                <th scope="col" className="px-2 py-1.5 font-medium">array[mid]</th>
                <th scope="col" className="px-2 py-1.5 font-medium">Decision</th>
              </tr>
            </thead>
            <tbody className="font-mono text-[10.5px]">
              {solution.iterations.map((row) => (
                <tr key={row.iteration} className="border-b border-line/60 last:border-0">
                  <td className="px-2 py-1.5 text-ink">{row.iteration}</td>
                  <td className="px-2 py-1.5">{row.low}</td>
                  <td className="px-2 py-1.5">{row.high}</td>
                  <td className="px-2 py-1.5 font-semibold">{row.mid}</td>
                  <td className="px-2 py-1.5">{row.value}</td>
                  <td className="px-2 py-1.5 font-sans text-[10.5px] text-ink">{row.decision}</td>
                </tr>
              ))}
              {!solution.final.successful && (
                <tr className="border-b border-line/60 last:border-0 bg-lilac/40">
                  <td className="px-2 py-1.5 text-ink">{solution.iterations.length + 1}</td>
                  <td className="px-2 py-1.5">{solution.final.low}</td>
                  <td className="px-2 py-1.5">{solution.final.high}</td>
                  <td className="px-2 py-1.5">—</td>
                  <td className="px-2 py-1.5">—</td>
                  <td className="px-2 py-1.5 font-sans text-[10.5px] text-ink">
                    low &gt; high — target absent
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
