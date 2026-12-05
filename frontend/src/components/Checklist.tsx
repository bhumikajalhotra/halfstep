import { SAMPLES } from '../lib/samples';

const ITEMS = [
  'Initial bounds',
  'Midpoints and values',
  'Boundary updates',
  'Final index',
  'Elements inspected',
];

function DemoInputs({
  onPick,
  disabled,
}: {
  onPick: (text: string) => void;
  disabled: boolean;
}) {
  return (
    <div className="mt-4 flex flex-wrap items-baseline gap-x-3 gap-y-1.5 border-t border-aubergine/10 pt-3">
      <span className="text-[9px] font-semibold uppercase tracking-[0.14em] text-ink/70">
        Demo
      </span>
      {SAMPLES.map((sample) => (
        <button
          key={sample.label}
          type="button"
          title={sample.hint}
          onClick={() => onPick(sample.text)}
          disabled={disabled}
          className="text-[11px] text-ink underline underline-offset-2 transition hover:text-aubergine disabled:cursor-not-allowed disabled:opacity-40"
        >
          {sample.label}
        </button>
      ))}
    </div>
  );
}

export function Checklist({
  onPick,
  disabled,
}: {
  onPick: (text: string) => void;
  disabled: boolean;
}) {
  return (
    <div>
      <h2 className="font-serif text-[20px] font-semibold text-aubergine">What to include</h2>

      <ul className="mt-2 divide-y divide-aubergine/15 border-t border-aubergine/15">
        {ITEMS.map((item) => (
          <li key={item} className="py-2.5 text-[13.5px] leading-snug text-plum/90">
            {item}
          </li>
        ))}
      </ul>

      <DemoInputs onPick={onPick} disabled={disabled} />
    </div>
  );
}
