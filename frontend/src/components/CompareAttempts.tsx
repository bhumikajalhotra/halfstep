import { compareSubmissions } from '../lib/trace';
import type { Submission } from '../types';

export function CompareAttempts({ submissions }: { submissions: Submission[] }) {
  const attempts = submissions.filter((submission) => submission.kind === 'attempt');
  if (attempts.length < 2) return null;

  const first = attempts[attempts.length - 2];
  const second = attempts[attempts.length - 1];
  const { changes, hasRows } = compareSubmissions(first, second);

  return (
    <details className="panel overflow-hidden">
      <summary className="flex cursor-pointer select-none flex-wrap items-center justify-between gap-2 px-4 py-3">
        <span className="font-serif text-[18px] text-aubergine">Compare attempts</span>
        <span className="font-mono text-[11px] text-ink">
          Turn {first.turn} → Turn {second.turn}
        </span>
      </summary>

      <div className="border-t border-line/80 px-4 py-4">
        <div className="grid gap-3 sm:grid-cols-2">
          {[first, second].map((submission) => (
            <div key={submission.id} className="rounded-md bg-stone/60 px-3.5 py-3">
              <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink">
                Turn {submission.turn}
              </p>
              <p
                className="mt-1.5 text-[13.5px] leading-relaxed text-plum/85"
                dir="auto"
              >
                {submission.text.trim() ? `“${submission.text}”` : 'No written explanation.'}
              </p>
            </div>
          ))}
        </div>

        {hasRows ? (
          changes.length > 0 ? (
            <ul className="mt-3 space-y-1.5">
              {changes.map((change) => (
                <li
                  key={`${change.label}-${change.from}-${change.to}`}
                  className="flex flex-wrap items-baseline justify-between gap-2 rounded-md bg-lilac/45 px-3 py-2"
                >
                  <span className="text-[12px] text-plum/75">{change.label}</span>
                  <span className="font-mono text-[11.5px] text-aubergine">
                    {change.from} → {change.to}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-[12px] text-ink">
              No structured trace changes — compare the wording above.
            </p>
          )
        ) : (
          <p className="mt-3 text-[12px] text-ink">
            No structured trace was submitted with these attempts.
          </p>
        )}

        <p className="mt-3 text-[11px] text-ink/70">
          Submitted snapshots only. The current draft is kept separate.
        </p>
      </div>
    </details>
  );
}
