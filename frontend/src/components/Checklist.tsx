import { cn } from '../lib/cn';
import { SAMPLES } from '../lib/samples';
import { CheckIcon } from './icons';

const ITEMS = [
  'Initial bounds',
  'Midpoints and values',
  'Boundary updates',
  'Final index',
  'Elements inspected',
];

function ChecklistItems({ complete }: { complete: boolean }) {
  return (
    <ul className="mt-3 divide-y divide-aubergine/15 border-t border-aubergine/15">
      {ITEMS.map((item) => (
        <li key={item} className="flex items-center justify-between gap-3 py-2.5">
          <span className="text-[14px] leading-snug text-plum/90">
            {item}
            {complete && <span className="sr-only"> — included in your answer</span>}
          </span>
          {complete && <CheckIcon className="h-3.5 w-3.5 shrink-0 text-aubergine/70" />}
        </li>
      ))}
    </ul>
  );
}

function DemoInputs({
  onPick,
  disabled,
}: {
  onPick: (text: string) => void;
  disabled: boolean;
}) {
  return (
    <div className="mt-4 flex flex-wrap items-baseline gap-x-3 gap-y-1.5 border-t border-aubergine/10 pt-3">
      <span className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-ink/70">
        Demo
      </span>
      {SAMPLES.map((sample) => (
        <button
          key={sample.label}
          type="button"
          title={sample.hint}
          onClick={() => onPick(sample.text)}
          disabled={disabled}
          className="text-[11.5px] text-ink underline underline-offset-2 transition hover:text-aubergine disabled:cursor-not-allowed disabled:opacity-40"
        >
          {sample.label}
        </button>
      ))}
    </div>
  );
}

interface ChecklistProps {
  complete: boolean;
  onPick: (text: string) => void;
  disabled: boolean;
}

export function Checklist({ complete, onPick, disabled }: ChecklistProps) {
  return (
    <>
      <aside className="hidden rounded-md border border-aubergine/20 bg-card/40 p-5 lg:block">
        <h2 className="font-serif text-[22px] font-semibold">What to include</h2>
        <ChecklistItems complete={complete} />
        <DemoInputs onPick={onPick} disabled={disabled} />
      </aside>

      <details className="rounded-md border border-aubergine/20 bg-card/40 lg:hidden">
        <summary className="flex cursor-pointer items-center justify-between gap-3 px-4 py-3">
          <span className="font-serif text-[18px] font-semibold text-aubergine">
            What to include
          </span>
          <span className="text-[12px] text-ink">{ITEMS.length} points</span>
        </summary>
        <div className="px-4 pb-4">
          <ChecklistItems complete={complete} />
          <DemoInputs onPick={onPick} disabled={disabled} />
        </div>
      </details>
    </>
  );
}
