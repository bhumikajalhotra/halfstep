import { SplitCircle } from './SplitCircle';

export function TopBar({ onOpenConcept }: { onOpenConcept: () => void }) {
  return (
    <header className="sticky top-0 z-30 border-b border-aubergine/10 bg-paper/95 backdrop-blur-sm">
      <div className="mx-auto flex h-[60px] max-w-[1400px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-2.5">
          <SplitCircle className="h-6 w-6" />
          <span className="font-serif text-[22px] font-semibold tracking-[-0.01em] text-aubergine">
            Halfstep
          </span>
        </div>

        <button
          type="button"
          onClick={onOpenConcept}
          className="btn-secondary !px-3.5 !py-2 text-[13px] sm:!px-4"
        >
          Concept Card
        </button>
      </div>
    </header>
  );
}
