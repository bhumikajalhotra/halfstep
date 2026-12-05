import { SAMPLES } from '../lib/samples';
import { cn } from '../lib/cn';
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
    <ul className="space-y-3">
      {ITEMS.map((item) => (
        <li key={item} className="flex items-start gap-3 text-[14px] leading-snug text-plum/90">
          <span
            className={cn(
              'mt-0.5 grid h-[18px] w-[18px] shrink-0 place-items-center rounded-[4px] border transition-colors',
              complete
                ? 'border-aubergine/60 bg-pear text-aubergine'
                : 'border-aubergine/35 bg-card'
            )}
            aria-hidden="true"
          >
            {complete && <CheckIcon className="h-3 w-3" />}
          </span>
          <span>
            {item}
            {complete && <span className="sr-only"> — included in your answer</span>}
          </span>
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
    <div className="mt-5 border-t border-aubergine/10 pt-4">
      <p className="eyebrow">Demo inputs</p>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {SAMPLES.map((sample) => (
          <button
            key={sample.label}
            type="button"
            title={sample.hint}
            onClick={() => onPick(sample.text)}
            disabled={disabled}
            className="rounded-md border border-aubergine/15 bg-card px-2 py-1 text-[11.5px] text-ink transition hover:border-aubergine/35 hover:text-aubergine disabled:cursor-not-allowed disabled:opacity-40"
          >
            {sample.label}
          </button>
        ))}
      </div>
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
      <aside className="panel hidden bg-card/60 p-5 lg:block">
        <h2 className="font-serif text-[21px] font-semibold">What to include</h2>
        <div className="mt-4">
          <ChecklistItems complete={complete} />
        </div>
        <DemoInputs onPick={onPick} disabled={disabled} />
      </aside>

      <details className="panel bg-card/60 lg:hidden">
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
