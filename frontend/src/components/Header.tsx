import { RefreshIcon } from './Icons';

interface HeaderProps {
  model?: string;
  onNewRun: () => void;
  busy: boolean;
}

export function Header({ model, onNewRun, busy }: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-white/[0.06] bg-ink-950/70 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-[1480px] items-center justify-between gap-3 px-4 lg:px-8">
        <div className="flex items-center gap-3">
          <div className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-emerald-400 to-cyan-400 font-mono text-[13px] font-bold text-ink-950 shadow-[0_0_24px_-6px_rgba(52,211,153,0.8)]">
            [ ]
          </div>
          <div className="leading-tight">
            <h1 className="text-[15px] font-semibold tracking-tight text-white">Bisect</h1>
            <p className="hidden text-[11px] text-zinc-500 sm:block">AI Learning Companion · Binary Search</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="hidden items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-[11px] text-zinc-400 sm:inline-flex">
            <span className="h-1.5 w-1.5 animate-pulse-soft rounded-full bg-emerald-400" />
            <span className="font-mono">{model ?? 'gemini'}</span>
          </span>
          <button type="button" className="btn-ghost whitespace-nowrap px-3 py-2 text-xs" onClick={onNewRun} disabled={busy}>
            <RefreshIcon className="h-3.5 w-3.5" />
            New run
          </button>
        </div>
      </div>
    </header>
  );
}
