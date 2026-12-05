import { useEffect, useMemo, useRef, useState } from 'react';
import { cn } from '../lib/cn';
import {
  clampCaret,
  decisionLabel,
  newRow,
  parseIndex,
  rowBounds,
  selectedRow,
} from '../lib/trace';
import type { ConceptCard, Submission, TraceDraft, TraceRow } from '../types';
import type { Solution } from '../types';
import { CheckIcon, ChevronLeft, ChevronRight } from './icons';

type Practice = ConceptCard['practice'];
type Phase = 'inspect' | 'discard';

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

function ArrayBoard({
  practice,
  mid,
  bounds,
  marker,
  found = false,
  dimRange = null,
}: {
  practice: Practice;
  mid: number | null;
  bounds: { low: number; high: number } | null;
  marker: string | null;
  found?: boolean;
  dimRange?: { low: number; high: number } | null;
}) {
  const count = practice.array.length;

  return (
    <div className="relative pt-9">
      {marker && mid !== null && (
        <div
          className="absolute top-0 z-10 text-center"
          style={{ left: `${((mid + 0.5) / count) * 100}%`, transform: 'translateX(-50%)' }}
        >
          <span className="whitespace-nowrap text-[11px] font-medium text-[#B65C24]">
            {marker}
          </span>
          <span className="mt-0.5 block text-[10px] text-[#E08A50]">▼</span>
        </div>
      )}

      <div className="grid grid-cols-9 gap-1.5">
        {practice.array.map((value, index) => {
          const isMid = mid === index;
          const dimmed = dimRange ? index < dimRange.low || index > dimRange.high : false;

          return (
            <div
              key={index}
              className={cn(
                'grid h-11 place-items-center rounded-md border border-line bg-card font-mono text-[16px] text-aubergine transition-all duration-500 sm:h-14 sm:text-[21px]',
                isMid && 'border-[#E58A4F] bg-pear/20 ring-1 ring-[#E58A4F]/40',
                found && isMid && 'bg-pear text-onpear ring-[#C56A2E]',
                dimmed && 'opacity-30'
              )}
            >
              {value}
            </div>
          );
        })}
      </div>

      <div className="relative mt-2.5 h-2 rounded-full bg-aubergine/10">
        {bounds && (
          <div
            className="absolute inset-y-0 rounded-full bg-aubergine/55 transition-all duration-500"
            style={{
              left: `${(bounds.low / count) * 100}%`,
              width: `${((bounds.high - bounds.low + 1) / count) * 100}%`,
            }}
          />
        )}
        <span className="absolute -left-1 top-1/2 h-3 w-3 -translate-y-1/2 rounded-full border border-aubergine/40 bg-card" />
        <span className="absolute -right-1 top-1/2 h-3 w-3 -translate-y-1/2 rounded-full border border-aubergine/40 bg-card" />
      </div>

      {bounds && (
        <div className="mt-1 flex items-center justify-between font-mono text-[10px] text-ink">
          <span>low {bounds.low}</span>
          <span>high {bounds.high}</span>
        </div>
      )}

      <div className="mt-2 grid grid-cols-9 gap-1.5">
        {practice.array.map((_, index) => (
          <span
            key={index}
            className={cn(
              'text-center font-mono text-[10.5px] sm:text-[11.5px]',
              index === mid ? 'font-semibold text-[#B65C24]' : 'text-ink/70'
            )}
          >
            {index}
          </span>
        ))}
      </div>
    </div>
  );
}

function StepLine({ row, index }: { row: TraceRow | null; index: number }) {
  const low = row?.low.trim() || '—';
  const high = row?.high.trim() || '—';
  const mid = row?.mid.trim() || '—';
  const value = row?.value.trim() || '—';

  return (
    <div className="mt-3 flex flex-wrap items-baseline gap-x-4 gap-y-1 rounded-md bg-stone/70 px-3 py-2 font-mono text-[11.5px] text-plum/80">
      <span className="font-semibold text-aubergine">Step {index + 1}</span>
      <span>
        low <span className="text-aubergine">{low}</span>
      </span>
      <span>
        high <span className="text-aubergine">{high}</span>
      </span>
      <span>
        mid <span className="text-aubergine">{mid}</span>
      </span>
      <span>
        value <span className="text-aubergine">{value}</span>
      </span>
      <span>
        decision <span className="text-aubergine">{row ? decisionLabel(row) : '—'}</span>
      </span>
    </div>
  );
}

interface TracePanelProps {
  practice: Practice;
  trace: TraceDraft;
  selectedId: string | null;
  onSelect: (id: string) => void;
  onChange: (trace: TraceDraft) => void;
  onAddRow: () => void;
  onInsertTemplate: () => void;
  readOnly: boolean;
  snapshot: Submission | null;
  solution: Solution | null;
  showWorked: boolean;
  onShowWorkedChange: (worked: boolean) => void;
  replayJump?: { step: number; nonce: number } | null;
  completed: boolean;
  onReview?: () => void;
}

export function TracePanel({
  practice,
  trace,
  selectedId,
  onSelect,
  onChange,
  onAddRow,
  onInsertTemplate,
  readOnly,
  snapshot,
  solution,
  showWorked,
  onShowWorkedChange,
  replayJump,
  completed,
  onReview,
}: TracePanelProps) {
  return (
    <section
      id="trace-panel"
      className="panel scroll-mt-24 overflow-hidden"
      aria-label="Trace inspector"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line/80 px-4 py-3">
        <div>
          <p className="eyebrow">
            {showWorked && solution ? 'Worked solution' : readOnly ? 'Submitted trace' : 'Live trace'}
          </p>
          <h2 className="mt-0.5 font-serif text-[26px] leading-none">
            {showWorked && solution ? 'Worked trace' : 'Your trace'}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {completed && solution && (
            <div className="flex rounded-full border border-line p-0.5 text-[11px]">
              <button
                type="button"
                onClick={() => onShowWorkedChange(false)}
                className={cn(
                  'rounded-full px-2.5 py-1 transition',
                  !showWorked ? 'bg-lilac text-aubergine' : 'text-ink hover:text-aubergine'
                )}
              >
                Your trace
              </button>
              <button
                type="button"
                onClick={() => onShowWorkedChange(true)}
                className={cn(
                  'rounded-full px-2.5 py-1 transition',
                  showWorked ? 'bg-lilac text-aubergine' : 'text-ink hover:text-aubergine'
                )}
              >
                Worked trace
              </button>
            </div>
          )}

          <span className="chip bg-lilac/80 font-mono text-aubergine">
            Target <span className="text-[12px] font-semibold">{practice.target}</span>
          </span>
        </div>
      </div>

      {showWorked && solution ? (
        <WorkedTrace
          practice={practice}
          solution={solution}
          replayJump={replayJump}
          onReview={onReview}
        />
      ) : (
        <YourTrace
          practice={practice}
          trace={trace}
          selectedId={selectedId}
          onSelect={onSelect}
          onChange={onChange}
          onAddRow={onAddRow}
          onInsertTemplate={onInsertTemplate}
          readOnly={readOnly}
          snapshot={snapshot}
        />
      )}
    </section>
  );
}

function YourTrace({
  practice,
  trace,
  selectedId,
  onSelect,
  onChange,
  onAddRow,
  onInsertTemplate,
  readOnly,
  snapshot,
}: {
  practice: Practice;
  trace: TraceDraft;
  selectedId: string | null;
  onSelect: (id: string) => void;
  onChange: (trace: TraceDraft) => void;
  onAddRow: () => void;
  onInsertTemplate: () => void;
  readOnly: boolean;
  snapshot: Submission | null;
}) {
  const source: TraceDraft = readOnly && snapshot
    ? { rows: snapshot.rows, finalIndex: snapshot.finalIndex, inspected: snapshot.inspected }
    : trace;

  const rows = source.rows;
  const current = selectedRow(rows, selectedId);
  const currentIndex = current ? rows.findIndex((row) => row.id === current.id) : -1;
  const mid = parseIndex(current?.mid ?? '');
  const bounds = rowBounds(current);

  const update = (patch: Partial<TraceRow>) => {
    if (!current) return;
    onChange({
      ...trace,
      rows: trace.rows.map((row) => (row.id === current.id ? { ...row, ...patch } : row)),
    });
  };

  const updateRoot = (patch: Partial<TraceDraft>) => onChange({ ...trace, ...patch });

  const remove = () => {
    if (!current) return;
    const next = trace.rows.filter((row) => row.id !== current.id);
    onChange({ ...trace, rows: next });
    onSelect(next[next.length - 1]?.id ?? '');
  };

  return (
    <div className="px-4 pb-4 pt-4">
      <p className="font-serif text-[15px] italic text-ink">
        {readOnly
          ? snapshot
            ? `From your Turn ${snapshot.turn} attempt`
            : 'No submitted trace in this run'
          : 'From your current draft'}
      </p>

      <ArrayBoard
        practice={practice}
        mid={mid}
        bounds={bounds}
        marker={mid !== null ? 'Your midpoint' : null}
      />

      {rows.length === 0 ? (
        <div className="mt-4 rounded-md border border-dashed border-aubergine/25 px-3.5 py-4 text-center">
          <p className="text-[13px] text-ink">
            {readOnly ? 'No structured trace was submitted.' : 'No iteration yet.'}
          </p>
          {!readOnly && (
            <button
              type="button"
              onClick={onInsertTemplate}
              className="mt-2 text-[12.5px] font-medium text-aubergine underline underline-offset-4"
            >
              Insert trace template
            </button>
          )}
        </div>
      ) : (
        <>
          <StepLine row={current} index={Math.max(currentIndex, 0)} />

          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            {rows.map((row, index) => (
              <button
                key={row.id}
                type="button"
                onClick={() => onSelect(row.id)}
                className={cn(
                  'rounded-md border px-2.5 py-1 font-mono text-[11px] transition',
                  row.id === current?.id
                    ? 'border-aubergine bg-aubergine text-paper'
                    : 'border-line text-ink hover:border-aubergine/40 hover:text-aubergine'
                )}
              >
                Step {index + 1}
              </button>
            ))}
            {!readOnly && (
              <button
                type="button"
                onClick={onAddRow}
                className="rounded-md border border-dashed border-aubergine/30 px-2.5 py-1 text-[11px] text-aubergine transition hover:bg-lilac/50"
              >
                + Add iteration
              </button>
            )}
          </div>

          {current && !readOnly && (
            <div className="mt-4 rounded-md border border-line bg-paper/50 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <p className="font-serif text-[17px] text-aubergine">
                  Edit iteration {currentIndex + 1}
                </p>
                <button
                  type="button"
                  onClick={remove}
                  className="text-[11px] text-ink underline underline-offset-2 hover:text-aubergine"
                >
                  Remove
                </button>
              </div>

              <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {(
                  [
                    ['low', current.low, 'low'],
                    ['high', current.high, 'high'],
                    ['mid', current.mid, 'mid'],
                    ['value', current.value, 'inspected value'],
                  ] as const
                ).map(([field, value, label]) => (
                  <label key={field} className="flex flex-col gap-1">
                    <span className="text-[9.5px] uppercase tracking-[0.1em] text-ink">{label}</span>
                    <input
                      value={value}
                      inputMode="numeric"
                      onChange={(event) =>
                        update({ [field]: clampCaret(event.target.value) } as Partial<TraceRow>)
                      }
                      placeholder="—"
                      className="field !py-1.5 font-mono text-[12.5px]"
                    />
                  </label>
                ))}
              </div>

              <div className="mt-2 grid grid-cols-2 gap-2">
                <label className="flex flex-col gap-1">
                  <span className="text-[9.5px] uppercase tracking-[0.1em] text-ink">decision</span>
                  <select
                    value={current.decision}
                    onChange={(event) =>
                      update({
                        decision: event.target.value as TraceRow['decision'],
                        decisionValue: '',
                      })
                    }
                    className="field !py-1.5 text-[12.5px]"
                  >
                    <option value="">—</option>
                    <option value="new-low">New low</option>
                    <option value="new-high">New high</option>
                    <option value="found">Target found</option>
                  </select>
                </label>

                {(current.decision === 'new-low' || current.decision === 'new-high') && (
                  <label className="flex flex-col gap-1">
                    <span className="text-[9.5px] uppercase tracking-[0.1em] text-ink">
                      {current.decision === 'new-low' ? 'new low' : 'new high'}
                    </span>
                    <input
                      value={current.decisionValue}
                      inputMode="numeric"
                      onChange={(event) =>
                        update({ decisionValue: clampCaret(event.target.value) })
                      }
                      placeholder="—"
                      className="field !py-1.5 font-mono text-[12.5px]"
                    />
                  </label>
                )}
              </div>

              <div className="mt-2 grid grid-cols-2 gap-2">
                <label className="flex flex-col gap-1">
                  <span className="text-[9.5px] uppercase tracking-[0.1em] text-ink">
                    final index
                  </span>
                  <input
                    value={trace.finalIndex}
                    inputMode="numeric"
                    onChange={(event) =>
                      updateRoot({ finalIndex: clampCaret(event.target.value) })
                    }
                    placeholder="—"
                    className="field !py-1.5 font-mono text-[12.5px]"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-[9.5px] uppercase tracking-[0.1em] text-ink">
                    elements inspected
                  </span>
                  <input
                    value={trace.inspected}
                    inputMode="numeric"
                    onChange={(event) =>
                      updateRoot({ inspected: clampCaret(event.target.value) })
                    }
                    placeholder="—"
                    className="field !py-1.5 font-mono text-[12.5px]"
                  />
                </label>
              </div>
            </div>
          )}

          {readOnly && (
            <div className="mt-3 space-y-1.5">
              {rows.map((row, index) => (
                <div
                  key={row.id}
                  className="rounded-md bg-stone/60 px-3 py-2 font-mono text-[11px] text-ink"
                >
                  <span className="font-semibold text-aubergine">Step {index + 1}</span>{' '}
                  low {row.low || '—'} · high {row.high || '—'} · mid {row.mid || '—'} · value{' '}
                  {row.value || '—'} · {decisionLabel(row)}
                </div>
              ))}
              <p className="font-mono text-[11px] text-ink">
                final index {source.finalIndex || '—'} · inspected {source.inspected || '—'}
              </p>
            </div>
          )}
        </>
      )}

      {!readOnly && rows.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <p className="font-mono text-[11px] text-ink">
            final index {source.finalIndex || '—'} · inspected {source.inspected || '—'}
          </p>
          <button
            type="button"
            onClick={onInsertTemplate}
            className="text-[11.5px] text-ink underline underline-offset-2 hover:text-aubergine"
          >
            Insert trace template
          </button>
        </div>
      )}
    </div>
  );
}

type Step = {
  key: string;
  low: number;
  high: number;
  mid: number | null;
  value: number | null;
  nextLow: number;
  nextHigh: number;
  sentence: string;
  found: boolean;
};

function WorkedTrace({
  practice,
  solution,
  replayJump,
  onReview,
}: {
  practice: Practice;
  solution: Solution;
  replayJump?: { step: number; nonce: number } | null;
  onReview?: () => void;
}) {
  const reduced = useReducedMotion();
  const last = practice.array.length - 1;

  const steps = useMemo<Step[]>(() => {
    const build: Step[] = [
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
      const compare =
        row.value === practice.target
          ? `Target found at index ${row.mid}.`
          : row.value < practice.target
            ? `Since ${practice.target} > ${row.value}, set low = ${row.mid + 1}.`
            : `Since ${practice.target} < ${row.value}, set high = ${row.mid - 1}.`;

      const next = solution.iterations[index + 1];

      build.push({
        key: `iteration-${row.iteration}`,
        low: row.low,
        high: row.high,
        mid: row.mid,
        value: row.value,
        nextLow: next ? next.low : row.low,
        nextHigh: next ? next.high : row.high,
        sentence: `Bounds ${row.low}–${row.high}, mid ${row.mid}, value ${row.value}. ${compare}`,
        found: row.value === practice.target,
      });
    });

    return build;
  }, [solution.iterations, practice.target, last]);

  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>(reduced ? 'discard' : 'inspect');
  const skipFade = useRef(false);

  useEffect(() => {
    setIndex(0);
    setPhase(reduced ? 'discard' : 'inspect');
  }, [solution, reduced]);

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
    const timer = window.setTimeout(() => setPhase('discard'), 500);
    return () => window.clearTimeout(timer);
  }, [index, reduced]);

  useEffect(() => {
    if (!replayJump) return;
    setIndex(Math.max(0, Math.min(steps.length - 1, replayJump.step)));
  }, [replayJump, steps.length]);

  const step = steps[Math.min(index, steps.length - 1)];
  const isLast = index === steps.length - 1;
  const dimRange =
    phase === 'discard' ? { low: step.nextLow, high: step.nextHigh } : null;

  return (
    <div className="px-4 pb-4 pt-4">
      <p className="font-serif text-[15px] italic text-ink">
        The official midpoint sequence, one comparison at a time.
      </p>

      <ArrayBoard
        practice={practice}
        mid={step.mid}
        bounds={{ low: step.low, high: step.high }}
        marker={step.mid !== null ? 'Inspected midpoint' : null}
        found={step.found}
        dimRange={dimRange}
      />

      <div className="mt-3 rounded-md bg-stone/70 px-3 py-2.5">
        <p className="text-[13.5px] leading-relaxed text-plum/85" aria-live="polite">
          {step.sentence}
        </p>
      </div>

      {isLast && (
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md bg-pear px-3 py-2 text-onpear">
          <CheckIcon className="h-4 w-4" />
          <p className="text-[13px] font-semibold">
            Found {solution.final.target} at index {solution.final.index}
          </p>
          <p className="text-[12px] text-onpear/70">
            after {solution.final.inspected} inspections
          </p>
        </div>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => {
            skipFade.current = true;
            setIndex((current) => Math.max(0, current - 1));
          }}
          disabled={index === 0}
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
          Next <ChevronRight className="h-3.5 w-3.5" />
        </button>
        <span className="font-mono text-[10.5px] text-ink">
          {index + 1} / {steps.length}
        </span>
        {onReview && (
          <button
            type="button"
            onClick={onReview}
            className="ml-auto text-[11.5px] font-medium text-aubergine underline underline-offset-2"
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
              Official Binary Search trace for target {solution.final.target}.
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
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
