import { cn } from '../lib/cn';
import type { RunView } from '../types';

export function RunStatus({ view }: { view: RunView | null }) {
  const turn = view?.turn ?? 0;
  const hints = view?.hints ?? 0;
  const completed = view?.status === 'completed';

  return (
    <section className="glass p-4" aria-label="Run progress">
      <div className="flex items-center justify-between">
        <span className="card-label">Run progress</span>
        <span className="font-mono text-[11px] text-zinc-500">
          turn {turn} / 3
        </span>
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2">
        {[1, 2, 3].map((n) => {
          const used = turn >= n;
          return (
            <div key={n} className="space-y-1.5">
              <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
                <div
                  className={cn(
                    'h-full origin-left rounded-full transition-all duration-500',
                    used ? 'bg-gradient-to-r from-emerald-400 to-cyan-400' : 'bg-transparent'
                  )}
                  style={{ transform: used ? 'scaleX(1)' : 'scaleX(0)' }}
                />
              </div>
              <span className={cn('block text-[10px]', used ? 'text-zinc-400' : 'text-zinc-600')}>
                Attempt {n}
              </span>
            </div>
          );
        })}
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-white/[0.06] pt-3">
        <div className="flex items-center gap-2">
          <span className="text-[11px] text-zinc-500">Hints</span>
          <div className="flex gap-1.5" aria-label={`${hints} of 2 hints used`}>
            {[0, 1].map((i) => (
              <span
                key={i}
                className={cn(
                  'h-2 w-2 rounded-full transition-colors',
                  i < hints ? 'bg-amber-300 shadow-[0_0_10px_-1px_rgba(252,211,77,0.9)]' : 'bg-white/15'
                )}
              />
            ))}
          </div>
          <span className="font-mono text-[10px] text-zinc-600">{hints}/2</span>
        </div>

        <div className="flex flex-wrap justify-end gap-1.5">
          {view?.clarificationUsed && <span className="chip !py-0.5 text-sky-300/90">clarified</span>}
          {completed && (
            <span className="chip !py-0.5 border-emerald-400/30 text-emerald-300">complete</span>
          )}
          {view?.solutionShown && (
            <span className="chip !py-0.5 border-cyan-400/30 text-cyan-300">solution</span>
          )}
        </div>
      </div>
    </section>
  );
}
