import type { Theme } from '../lib/theme';
import { MoonIcon, SunIcon } from './icons';
import { SplitCircle } from './SplitCircle';

interface TopBarProps {
  onOpenConcept: () => void;
  theme: Theme;
  onToggleTheme: () => void;
}

export function TopBar({ onOpenConcept, theme, onToggleTheme }: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-aubergine/10 bg-paper/95 backdrop-blur-sm">
      <div className="mx-auto flex h-[60px] max-w-[1400px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-2.5">
          <SplitCircle className="h-6 w-6" />
          <span className="font-serif text-[22px] font-semibold tracking-[-0.01em] text-aubergine">
            Halfstep
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            className="grid h-9 w-9 place-items-center rounded-md border border-aubergine/25 text-aubergine transition hover:bg-aubergine/[0.07]"
          >
            {theme === 'dark' ? <SunIcon className="h-4 w-4" /> : <MoonIcon className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={onOpenConcept}
            className="btn-secondary !px-3.5 !py-2 text-[13px] sm:!px-4"
          >
            Concept Card
          </button>
        </div>
      </div>
    </header>
  );
}
