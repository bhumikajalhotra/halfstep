import { useState } from 'react';
import { cn } from '../lib/cn';
import type { ConceptSection } from '../types';
import { BookIcon, ChevronIcon } from './Icons';

export function ConceptNotes({ sections, objective }: { sections: ConceptSection[]; objective: string }) {
  const [open, setOpen] = useState<number | null>(0);

  return (
    <section className="glass overflow-hidden" aria-label="Concept card">
      <div className="flex items-center gap-2 border-b border-white/[0.06] px-4 py-3">
        <BookIcon className="h-3.5 w-3.5 text-cyan-300/80" />
        <span className="card-label !text-zinc-400">Concept card</span>
      </div>

      <p className="border-b border-white/[0.06] px-4 py-3 text-[11.5px] leading-relaxed text-zinc-500">
        {objective}
      </p>

      <div className="divide-y divide-white/[0.05]">
        {sections.map((section, index) => {
          const isOpen = open === index;
          return (
            <div key={section.heading}>
              <button
                type="button"
                className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-[12.5px] font-medium text-zinc-300 transition hover:bg-white/[0.03]"
                onClick={() => setOpen(isOpen ? null : index)}
                aria-expanded={isOpen}
              >
                {section.heading}
                <ChevronIcon
                  className={cn('h-3.5 w-3.5 shrink-0 text-zinc-500 transition-transform', isOpen && 'rotate-180')}
                />
              </button>

              {isOpen && (
                <div className="animate-fade-up px-4 pb-4 text-[11.5px] leading-relaxed text-zinc-500">
                  {section.body && <p>{section.body}</p>}
                  {section.steps && (
                    <ol className="mt-1 space-y-1.5">
                      {section.steps.map((step, i) => (
                        <li key={step} className="flex gap-2">
                          <span className="mt-0.5 font-mono text-[10px] text-emerald-400/70">{i + 1}.</span>
                          <span>{step}</span>
                        </li>
                      ))}
                    </ol>
                  )}
                  {section.bullets && (
                    <ul className="mt-1 space-y-1.5">
                      {section.bullets.map((bullet) => (
                        <li key={bullet} className="flex gap-2">
                          <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-cyan-400/60" />
                          <span>{bullet}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
