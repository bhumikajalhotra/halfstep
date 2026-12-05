import { cn } from '../lib/cn';
import {
  STATE_LABEL,
  currentStage,
  type LearningStage,
  type StageState,
} from '../lib/roadmap';
import { CheckIcon } from './icons';

const markerStyles: Record<StageState, string> = {
  current:
    'border-aubergine bg-pear text-onpear ring-2 ring-aubergine/20 ring-offset-2 ring-offset-paper',
  visited: 'border-aubergine bg-aubergine text-paper',
  skipped: 'border-dashed border-aubergine/25 bg-transparent text-aubergine/35',
  available: 'border-pear bg-card text-aubergine',
  upcoming: 'border-aubergine/20 bg-transparent text-aubergine/30',
};

const labelStyles: Record<StageState, string> = {
  current: 'font-semibold text-aubergine',
  visited: 'text-plum/85',
  skipped: 'text-ink/50 line-through decoration-aubergine/25',
  available: 'text-aubergine/80',
  upcoming: 'text-ink/55',
};

function StageMarker({ state }: { state: StageState }) {
  if (state === 'visited') return <CheckIcon className="h-3 w-3" />;
  if (state === 'current') return <span className="h-2 w-2 rounded-full bg-onpear" />;
  if (state === 'skipped') return <span className="h-px w-2 bg-current" />;
  return null;
}

export function PathList({
  stages,
  onNavigate,
}: {
  stages: LearningStage[];
  onNavigate: (stage: LearningStage) => void;
}) {
  return (
    <nav aria-label="Learning path">
      <ol className="relative">
      {stages.map((stage, index) => (
        <li key={stage.id} className="relative flex gap-3 pb-4 last:pb-0">
          {index < stages.length - 1 && (
            <span
              className="absolute bottom-0 left-[9px] top-5 w-px bg-aubergine/20"
              aria-hidden="true"
            />
          )}

          <button
            type="button"
            onClick={() => onNavigate(stage)}
            disabled={stage.disabled}
            aria-current={stage.state === 'current' ? 'step' : undefined}
            aria-label={`${stage.label}, ${STATE_LABEL[stage.state]}`}
            title={
              stage.disabled
                ? `${stage.label} — ${STATE_LABEL[stage.state].toLowerCase()}`
                : `Go to ${stage.label}`
            }
            className={cn(
              'relative z-10 flex flex-1 items-start gap-3 rounded-md py-0.5 text-left transition',
              !stage.disabled && 'hover:opacity-85',
              stage.disabled && 'cursor-default'
            )}
          >
            <span
              className={cn(
                'mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border-2 transition-colors duration-300',
                markerStyles[stage.state]
              )}
            >
              <StageMarker state={stage.state} />
            </span>

            <span className="min-w-0">
              <span className={cn('block text-[13px] leading-tight', labelStyles[stage.state])}>
                {stage.label}
              </span>
              <span
                className={cn(
                  'mt-0.5 block text-[9px] font-medium uppercase tracking-[0.12em]',
                  stage.state === 'current'
                    ? 'text-aubergine/70'
                    : stage.state === 'skipped'
                      ? 'text-ink/40'
                      : 'text-ink/55'
                )}
              >
                {STATE_LABEL[stage.state]}
              </span>
            </span>
          </button>
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function MobileLearning({
  stages,
  onNavigate,
  children,
}: {
  stages: LearningStage[];
  onNavigate: (stage: LearningStage) => void;
  children: React.ReactNode;
}) {
  const current = currentStage(stages);
  const currentIndex = stages.findIndex((stage) => stage.id === current.id);

  return (
    <div className="lg:hidden">
      <div
        className="flex items-center justify-between gap-3 rounded-md border border-aubergine/15 bg-card/40 px-3 py-2.5"
        aria-label={`Current stage: ${current.label}, ${currentIndex + 1} of 5`}
      >
        <span className="flex items-baseline gap-2">
          <span className="text-[9px] font-semibold uppercase tracking-[0.14em] text-ink/70">
            Stage {currentIndex + 1} of 5
          </span>
          <span className="text-[13px] font-semibold text-aubergine">{current.label}</span>
        </span>

        <span className="flex items-center gap-1" aria-hidden="true">
          {stages.map((stage) => (
            <span
              key={stage.id}
              className={cn(
                'h-1.5 rounded-full transition-colors',
                stage.state === 'current'
                  ? 'w-5 bg-pear'
                  : stage.state === 'visited'
                    ? 'w-1.5 bg-aubergine/60'
                    : stage.state === 'skipped'
                      ? 'w-1.5 bg-aubergine/15'
                      : 'w-1.5 bg-aubergine/25'
              )}
            />
          ))}
        </span>
      </div>

      <details id="mobile-learning" className="mt-2 rounded-md border border-aubergine/15 bg-card/40">
        <summary className="cursor-pointer select-none px-3.5 py-2.5 text-[12.5px] font-medium text-aubergine">
          Learning path and checklist
        </summary>
        <div className="border-t border-aubergine/10 px-4 py-4">
          <PathList stages={stages} onNavigate={onNavigate} />
          <div className="mt-6 border-t border-aubergine/15 pt-4">{children}</div>
        </div>
      </details>
    </div>
  );
}
