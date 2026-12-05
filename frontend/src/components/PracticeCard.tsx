import { cn } from '../lib/cn';
import type { ConceptCard } from '../types';

interface PracticeCardProps {
  practice: ConceptCard['practice'];
  compact?: boolean;
}

export function PracticeCard({ practice, compact = false }: PracticeCardProps) {
  const { array, target, prompt, requiredElements } = practice;

  return (
    <section className={cn('glass', compact ? 'p-3.5' : 'p-4')} aria-label="Practice problem">
      <div className="flex items-center justify-between">
        <span className="card-label">Practice problem</span>
        <span className="chip !py-0.5 border-emerald-400/25 text-emerald-300">target {target}</span>
      </div>

      {!compact && <p className="mt-2 text-[12px] leading-relaxed text-zinc-400">{prompt}</p>}

      <div className={cn('flex flex-wrap gap-1 pb-1', compact ? 'mt-3' : 'mt-4')}>
        {array.map((value, index) => {
          const isTarget = value === target;
          return (
            <div key={index} className="flex shrink-0 flex-col items-center gap-1">
              <span className="font-mono text-[9px] text-zinc-600">{index}</span>
              <div
                className={cn(
                  'grid place-items-center rounded-lg border font-mono transition',
                  compact ? 'h-8 w-8 text-[11px]' : 'h-9 w-9 text-[12px]',
                  isTarget
                    ? 'border-emerald-400/60 bg-emerald-400/10 text-emerald-200 shadow-[0_0_18px_-6px_rgba(52,211,153,0.9)]'
                    : 'border-white/10 bg-white/[0.04] text-zinc-200'
                )}
                aria-label={isTarget ? `${value}, the target, at index ${index}` : `${value} at index ${index}`}
              >
                {value}
              </div>
            </div>
          );
        })}
      </div>

      {!compact && (
        <div className="mt-4 border-t border-white/[0.06] pt-3">
          <p className="card-label mb-2">A complete answer covers</p>
          <ul className="space-y-1.5">
            {requiredElements.map((item) => (
              <li key={item} className="flex gap-2 text-[11.5px] leading-snug text-zinc-500">
                <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-emerald-400/60" />
                {item}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
