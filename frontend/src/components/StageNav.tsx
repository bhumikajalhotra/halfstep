import { Fragment } from 'react';
import { cn } from '../lib/cn';
import { STATE_LABEL, type LearningStage } from '../lib/roadmap';
import { CheckIcon } from './icons';

interface StageNavProps {
  stages: LearningStage[];
  onNavigate: (stage: LearningStage) => void;
}

const stateClass = (stage: LearningStage) => {
  switch (stage.state) {
    case 'current':
      return 'bg-pear text-onpear';
    case 'visited':
      return 'text-aubergine';
    case 'skipped':
      return 'text-ink/40 line-through decoration-aubergine/20';
    case 'available':
      return 'text-aubergine/75';
    default:
      return 'text-ink/55';
  }
};

export function StageNav({ stages, onNavigate }: StageNavProps) {
  return (
    <>
      <nav
        aria-label="Learning stages"
        className="mt-5 hidden items-center gap-0 md:flex"
      >
        {stages.map((stage, index) => (
          <Fragment key={stage.id}>
            {index > 0 && <span className="mx-2 h-px flex-1 bg-line" aria-hidden="true" />}

            <button
              type="button"
              onClick={() => onNavigate(stage)}
              disabled={stage.disabled}
              aria-current={stage.state === 'current' ? 'step' : undefined}
              aria-label={`${stage.label}, ${STATE_LABEL[stage.state]}`}
              title={stage.disabled ? `${stage.label} — ${STATE_LABEL[stage.state].toLowerCase()}` : `Go to ${stage.label}`}
              className={cn(
                'flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[14px] transition',
                stateClass(stage),
                stage.state === 'current' && 'font-medium',
                !stage.disabled && stage.state !== 'current' && 'hover:bg-aubergine/[0.05]',
                stage.disabled && 'cursor-default'
              )}
            >
              {stage.state === 'visited' && <CheckIcon className="h-3 w-3 text-aubergine/60" />}
              {stage.label}
            </button>
          </Fragment>
        ))}
      </nav>

      <nav
        aria-label="Learning stages"
        className="-mx-1 mt-5 flex items-center gap-1.5 overflow-x-auto px-1 pb-1 md:hidden"
      >
        {stages.map((stage) => (
          <button
            key={stage.id}
            type="button"
            onClick={() => onNavigate(stage)}
            disabled={stage.disabled}
            aria-current={stage.state === 'current' ? 'step' : undefined}
            aria-label={`${stage.label}, ${STATE_LABEL[stage.state]}`}
            className={cn(
              'flex shrink-0 items-center gap-1 rounded-full border px-3 py-1.5 text-[12.5px] transition',
              stage.state === 'current'
                ? 'border-pear bg-pear font-medium text-onpear'
                : stage.state === 'visited'
                  ? 'border-aubergine/20 text-aubergine'
                  : stage.state === 'skipped'
                    ? 'border-line text-ink/40 line-through'
                    : 'border-line text-ink/60',
              stage.disabled && 'cursor-default'
            )}
          >
            {stage.state === 'visited' && <CheckIcon className="h-2.5 w-2.5" />}
            {stage.label}
          </button>
        ))}
      </nav>
    </>
  );
}
