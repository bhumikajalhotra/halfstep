import { Fragment } from 'react';
import { cn } from '../lib/cn';
import { activeStage, type RoadmapStage, type StageStatus } from '../lib/roadmap';
import { CheckIcon } from './icons';

interface RoadmapProps {
  stages: RoadmapStage[];
  onNavigate: (stage: RoadmapStage) => void;
}

const circleStyles: Record<StageStatus, string> = {
  complete: 'border-aubergine bg-aubergine text-paper',
  active: 'border-aubergine/60 bg-pear text-onpear',
  skipped: 'border-aubergine/20 bg-transparent text-aubergine/35',
  upcoming: 'border-aubergine/20 bg-transparent text-aubergine/30',
};

const labelStyles: Record<StageStatus, string> = {
  complete: 'text-ink',
  active: 'font-semibold text-aubergine',
  skipped: 'text-ink/45 line-through decoration-aubergine/25',
  upcoming: 'text-ink/55',
};

function StageDot({ status }: { status: StageStatus }) {
  if (status === 'complete') return <CheckIcon className="h-3 w-3" />;
  if (status === 'active') return <span className="h-2 w-2 rounded-full bg-onpear" />;
  if (status === 'skipped') return <span className="h-px w-2 bg-current" />;
  return null;
}

export function Roadmap({ stages, onNavigate }: RoadmapProps) {
  const current = activeStage(stages);
  const currentIndex = stages.findIndex((stage) => stage.id === current.id);

  return (
    <>
      {/* Desktop: horizontal rail */}
      <nav
        aria-label="Run roadmap"
        className="hidden items-center gap-0 lg:flex"
      >
        {stages.map((stage, index) => {
          const previous = stages[index - 1];
          const connectorOn =
            previous && (previous.status === 'complete' || previous.status === 'active');

          return (
          <Fragment key={stage.id}>
            {index > 0 && (
              <span
                className={cn(
                  'mx-2.5 h-px flex-1',
                  connectorOn ? 'bg-aubergine/40' : 'bg-aubergine/15'
                )}
                aria-hidden="true"
              />
            )}

            <button
              type="button"
              onClick={() => onNavigate(stage)}
              disabled={stage.disabled}
              aria-current={stage.status === 'active' ? 'step' : undefined}
              aria-label={`${stage.label}, ${stage.status}`}
              title={stage.disabled ? `${stage.label} — not reached yet` : `Go to ${stage.label}`}
              className={cn(
                'group flex shrink-0 items-center gap-2 rounded-md py-0.5 transition',
                !stage.disabled && 'hover:opacity-90',
                stage.disabled && 'cursor-default'
              )}
            >
              <span
                className={cn(
                  'grid h-5 w-5 place-items-center rounded-full border-2 transition-colors duration-300',
                  circleStyles[stage.status],
                  !stage.disabled && stage.status === 'upcoming' && 'border-aubergine/40'
                )}
              >
                <StageDot status={stage.status} />
              </span>
              <span className={cn('text-[12.5px]', labelStyles[stage.status])}>{stage.label}</span>
              {stage.status === 'skipped' && (
                <span className="text-[9.5px] uppercase tracking-[0.1em] text-ink/40">skipped</span>
              )}
            </button>
          </Fragment>
          );
        })}
      </nav>

      {/* Mobile: compact current-stage indicator */}
      <button
        type="button"
        onClick={() => onNavigate(current)}
        className="flex w-full items-center justify-between gap-3 rounded-md border border-aubergine/15 bg-card/40 px-3 py-2.5 text-left lg:hidden"
        aria-label={`Current stage: ${current.label}, ${currentIndex + 1} of 5`}
      >
        <span className="flex items-baseline gap-2">
          <span className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-ink/70">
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
                stage.status === 'active'
                  ? 'w-5 bg-pear'
                  : stage.status === 'complete'
                    ? 'w-1.5 bg-aubergine/60'
                    : stage.status === 'skipped'
                      ? 'w-1.5 bg-aubergine/15'
                      : 'w-1.5 bg-aubergine/20'
              )}
            />
          ))}
        </span>
      </button>
    </>
  );
}
