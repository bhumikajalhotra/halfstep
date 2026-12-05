import { cn } from '../lib/cn';
import type { Summary, UnderstandingLabel } from '../types';
import { ArrowIcon, FlagIcon, RefreshIcon, SparkIcon, TrendIcon, TrophyIcon } from './Icons';

const LABEL_META: Record<
  UnderstandingLabel,
  { icon: typeof TrophyIcon; badge: string; tile: string; border: string }
> = {
  'Demonstrated Understanding': {
    icon: TrophyIcon,
    badge: 'border-emerald-400/30 bg-emerald-400/10 text-emerald-300',
    tile: 'from-emerald-400 to-teal-300',
    border: 'border-emerald-400/25',
  },
  Developing: {
    icon: TrendIcon,
    badge: 'border-cyan-400/30 bg-cyan-400/10 text-cyan-300',
    tile: 'from-cyan-400 to-sky-300',
    border: 'border-cyan-400/25',
  },
  'Getting Started': {
    icon: FlagIcon,
    badge: 'border-amber-400/30 bg-amber-400/10 text-amber-300',
    tile: 'from-amber-400 to-orange-300',
    border: 'border-amber-400/25',
  },
};

export function SummaryCard({ summary, onNewRun }: { summary: Summary; onNewRun: () => void }) {
  const meta = LABEL_META[summary.label] ?? LABEL_META.Developing;
  const Icon = meta.icon;

  return (
    <section
      className={cn(
        'animate-fade-up overflow-hidden rounded-2xl border bg-gradient-to-br from-white/[0.05] via-transparent to-transparent',
        meta.border
      )}
      aria-label="Understanding summary"
    >
      <div className="flex items-center gap-3 border-b border-white/[0.06] px-4 py-3.5">
        <div
          className={cn(
            'grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br text-ink-950',
            meta.tile
          )}
        >
          <Icon className="h-4 w-4" />
        </div>
        <div className="min-w-0">
          <p className="card-label">Understanding summary</p>
          <h3 className="truncate text-[14px] font-semibold text-white">{summary.label}</h3>
        </div>
        <span className={cn('chip ml-auto hidden !py-1 sm:inline-flex', meta.badge)}>
          <SparkIcon className="h-3 w-3" /> assessed
        </span>
      </div>

      <div className="space-y-3.5 px-4 py-4">
        <p className="text-[12.5px] leading-relaxed text-zinc-400">{summary.reason}</p>

        <div>
          <p className="card-label mb-1.5">Evidence from this run</p>
          <p className="border-l-2 border-white/15 pl-3 text-[12.5px] italic leading-relaxed text-zinc-400">
            &ldquo;{summary.evidence}&rdquo;
          </p>
        </div>

        {summary.gap && (
          <p className="text-[11.5px] text-zinc-500">
            <span className="text-zinc-400">Gap detected:</span> {summary.gap}
          </p>
        )}

        <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-3.5">
          <p className="card-label mb-1.5 !text-emerald-300/80">Recommended next step</p>
          <p className="flex gap-2 text-[12.5px] leading-relaxed text-zinc-300">
            <ArrowIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
            {summary.nextStep}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.06] px-4 py-3">
        <span className="text-[11px] text-zinc-500">Run complete · counters reset on a new run</span>
        <button type="button" className="btn-primary px-3.5 py-2 text-xs" onClick={onNewRun}>
          <RefreshIcon className="h-3.5 w-3.5" />
          Start new run
        </button>
      </div>
    </section>
  );
}
