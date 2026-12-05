import { useEffect, useRef } from 'react';
import { cn } from '../lib/cn';
import type { ConceptCard, Exercise } from '../types';
import { Pebble } from './Pebble';
import { XIcon } from './icons';

interface ConceptDrawerProps {
  open: boolean;
  onClose: () => void;
  card: ConceptCard | null;
  practice?: Exercise | null;
  highlightRule?: number;
}

export function ConceptDrawer({
  open,
  onClose,
  card,
  practice,
  highlightRule = 0,
}: ConceptDrawerProps) {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  useEffect(() => {
    if (!open || !highlightRule) return;

    const timer = window.setTimeout(() => {
      const rule = document.getElementById('absent-target-rule');
      if (!rule) return;

      rule.scrollIntoView({ block: 'center', behavior: 'smooth' });
      rule.classList.add('bg-pear/30', 'ring-2', 'ring-pear/60');
      window.setTimeout(
        () => rule.classList.remove('bg-pear/30', 'ring-2', 'ring-pear/60'),
        2400
      );
    }, 80);

    return () => window.clearTimeout(timer);
  }, [open, highlightRule]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50">
      <button
        type="button"
        aria-label="Close concept card"
        className="absolute inset-0 h-full w-full cursor-default bg-plum/30 backdrop-blur-[2px]"
        onClick={onClose}
        tabIndex={-1}
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="concept-title"
        className="absolute right-0 top-0 flex h-full w-full max-w-[460px] flex-col border-l border-aubergine/15 bg-paper shadow-[-24px_0_60px_-30px_rgba(36,28,42,0.35)]"
      >
        <div className="flex items-center justify-between border-b border-aubergine/10 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <Pebble className="h-5 w-5" />
            <h2 id="concept-title" className="font-serif text-[20px] font-semibold">
              Concept Card
            </h2>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            className="grid h-8 w-8 place-items-center rounded-md text-ink hover:bg-aubergine/[0.06] hover:text-aubergine"
            aria-label="Close concept card"
          >
            <XIcon className="h-4 w-4" />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">
          {card ? (
            <>
              <p className="text-[14px] leading-relaxed text-ink">{card.objective}</p>

              {(() => {
                const active = practice ?? card.practice;
                return (
                  <div className="mt-5 rounded-lg border border-aubergine/15 bg-card p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="eyebrow">Practice problem</p>
                      <span className="chip bg-lilac/70 text-[10px] text-aubergine">
                        {active.topicLabel}
                      </span>
                    </div>
                    <p className="mt-2 font-serif text-[15px] leading-snug text-aubergine">
                      {active.prompt}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-1.5 font-mono text-[12.5px] text-aubergine">
                      {active.array.length === 0 ? (
                        <span className="rounded bg-stone px-1.5 py-0.5 italic text-ink">
                          empty array
                        </span>
                      ) : (
                        active.array.map((value, index) => (
                          <span
                            key={`${value}-${index}`}
                            className={
                              value === active.target
                                ? 'rounded bg-pear px-1.5 py-0.5 font-semibold text-onpear'
                                : 'rounded bg-stone px-1.5 py-0.5'
                            }
                          >
                            {value}
                          </span>
                        ))
                      )}
                      <span className="ml-1 text-ink">target {active.target}</span>
                    </div>
                  </div>
                );
              })()}

              <div className="mt-6 space-y-6">
                {card.sections.map((section) => (
                  <section key={section.heading}>
                    <h3 className="font-serif text-[19px] font-semibold">{section.heading}</h3>
                    {section.body && (
                      <p className="mt-1.5 text-[13.5px] leading-relaxed text-ink">{section.body}</p>
                    )}
                    {section.steps && (
                      <ol className="mt-2 space-y-1.5">
                        {section.steps.map((step, index) => (
                          <li
                            key={step}
                            id={step.includes('low > high') ? 'absent-target-rule' : undefined}
                            className={cn(
                              '-mx-1.5 flex gap-2.5 rounded-md px-1.5 py-0.5 text-[13.5px] leading-relaxed text-ink transition-colors duration-300',
                              step.includes('low > high') && 'scroll-mt-24'
                            )}
                          >
                            <span className="mt-0.5 font-mono text-[11px] text-aubergine/60">
                              {index + 1}.
                            </span>
                            <span>{step}</span>
                          </li>
                        ))}
                      </ol>
                    )}
                    {section.bullets && (
                      <ul className="mt-2 space-y-1.5">
                        {section.bullets.map((bullet) => (
                          <li key={bullet} className="flex gap-2.5 text-[13.5px] leading-relaxed text-ink">
                            <span className="mt-[9px] h-1 w-1 shrink-0 rounded-full bg-aubergine/40" />
                            <span>{bullet}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>
                ))}
              </div>

              <div className="mt-7 border-t border-aubergine/10 pt-5">
                <p className="eyebrow">How this run works</p>
                <ul className="mt-2 space-y-1.5 text-[13px] leading-relaxed text-ink">
                  <li>Three attempts, two progressive hints, one clarifying question.</li>
                  <li>A correct trace ends the run and shows your understanding summary.</li>
                  <li>
                    {(practice ?? card.practice).revealPolicy === 'immediate'
                      ? 'The worked solution is available immediately for the original challenge.'
                      : 'On generated and custom questions, the worked solution unlocks after a genuine attempt.'}
                  </li>
                </ul>
              </div>
            </>
          ) : (
            <p className="text-[14px] text-ink">Loading the concept card…</p>
          )}
        </div>
      </aside>
    </div>
  );
}
