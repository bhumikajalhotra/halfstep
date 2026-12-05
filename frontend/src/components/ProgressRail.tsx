import { cn } from '../lib/cn';
import { CheckIcon } from './icons';

interface ProgressRailProps {
  turn: number;
  hints: number;
  completed: boolean;
}

export function ProgressRail({ turn, hints, completed }: ProgressRailProps) {
  const activeIndex = completed ? -1 : Math.min(turn, 2);
  const currentTurn = completed ? Math.max(1, Math.min(turn, 3)) : Math.min(turn + 1, 3);

  return (
    <div
      className="flex items-center gap-4 sm:gap-5"
      aria-label={`Turn ${currentTurn} of 3, ${hints} of 2 hints used`}
    >
      <span className="hidden h-16 w-px bg-aubergine/15 sm:block" aria-hidden="true" />

      <div>
        <div className="flex items-center">
          {[0, 1, 2].map((index) => {
            const done = index < turn;
            const active = index === activeIndex;
            const linkOn = index <= turn && !(completed && index === turn);

            return (
              <div key={index} className="flex items-center">
                {index > 0 && (
                  <span
                    className={cn(
                      'h-px w-7 transition-colors duration-300 sm:w-11',
                      linkOn ? 'bg-aubergine/70' : 'bg-aubergine/20'
                    )}
                  />
                )}
                <span
                  className={cn(
                    'grid h-6 w-6 place-items-center rounded-full border-2 transition-colors duration-300',
                    done
                      ? 'border-aubergine bg-aubergine text-paper'
                      : active
                        ? 'border-aubergine/40 bg-pear text-aubergine'
                        : 'border-aubergine/25 bg-transparent'
                  )}
                  aria-current={active ? 'step' : undefined}
                  aria-label={`Turn ${index + 1}${done ? ', completed' : active ? ', in progress' : ''}`}
                >
                  {done ? (
                    <CheckIcon className="h-3 w-3" />
                  ) : active ? (
                    <span className="h-2 w-2 rounded-full bg-aubergine" />
                  ) : null}
                </span>
              </div>
            );
          })}
        </div>

        <p className="mt-2 text-[13.5px] text-aubergine sm:text-[14px]">
          Turn {currentTurn} of 3 <span className="mx-2 text-aubergine/25">|</span> Hints {hints} of 2
        </p>
      </div>
    </div>
  );
}
