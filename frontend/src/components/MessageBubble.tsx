import { cn } from '../lib/cn';
import type { ChatItem, MessageKind, Solution } from '../types';
import { SparkIcon } from './Icons';

const KIND_META: Record<MessageKind, { label: string; badge: string }> = {
  greeting: { label: 'Tutor', badge: 'border-white/10 bg-white/[0.04] text-zinc-400' },
  hint: { label: 'Hint', badge: 'border-amber-300/25 bg-amber-300/10 text-amber-200' },
  clarification: { label: 'Clarification', badge: 'border-sky-300/25 bg-sky-300/10 text-sky-200' },
  redirect: { label: 'Redirect', badge: 'border-white/10 bg-white/[0.04] text-zinc-400' },
  feedback: { label: 'Feedback', badge: 'border-emerald-300/25 bg-emerald-300/10 text-emerald-200' },
  notice: { label: 'Fallback', badge: 'border-amber-300/30 bg-amber-300/10 text-amber-200' },
  solution: { label: 'Worked solution', badge: 'border-cyan-300/25 bg-cyan-300/10 text-cyan-200' },
};

function RichText({ text }: { text: string }) {
  return (
    <>
      {text.split(/\n{2,}/).map((paragraph, pIndex) => (
        <p key={pIndex} className={cn(pIndex > 0 && 'mt-2', 'whitespace-pre-line')}>
          {paragraph.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((token, i) => {
            if (token.startsWith('**') && token.endsWith('**')) {
              return (
                <strong key={i} className="font-semibold text-zinc-100">
                  {token.slice(2, -2)}
                </strong>
              );
            }
            if (token.startsWith('`') && token.endsWith('`')) {
              return (
                <code
                  key={i}
                  className="rounded bg-white/[0.08] px-1.5 py-0.5 font-mono text-[0.85em] text-emerald-200"
                >
                  {token.slice(1, -1)}
                </code>
              );
            }
            return <span key={i}>{token}</span>;
          })}
        </p>
      ))}
    </>
  );
}

function SolutionTable({ solution }: { solution: Solution }) {
  return (
    <div className="mt-3 space-y-3">
      <div className="overflow-x-auto rounded-xl border border-white/[0.08]">
        <table className="w-full min-w-[420px] border-collapse text-left">
          <thead>
            <tr className="border-b border-white/[0.08] bg-white/[0.03] text-[10px] uppercase tracking-wider text-zinc-500">
              <th className="px-3 py-2 font-semibold">Iter</th>
              <th className="px-3 py-2 font-semibold">low</th>
              <th className="px-3 py-2 font-semibold">high</th>
              <th className="px-3 py-2 font-semibold">mid</th>
              <th className="px-3 py-2 font-semibold">array[mid]</th>
              <th className="px-3 py-2 font-semibold">Decision</th>
            </tr>
          </thead>
          <tbody className="font-mono text-[11.5px]">
            {solution.iterations.map((row) => {
              const found = row.value === solution.final.target;
              return (
                <tr
                  key={row.iteration}
                  className={cn(
                    'border-b border-white/[0.05] last:border-0',
                    found ? 'bg-emerald-400/[0.08] text-emerald-200' : 'text-zinc-300'
                  )}
                >
                  <td className="px-3 py-2 text-zinc-500">{row.iteration}</td>
                  <td className="px-3 py-2">{row.low}</td>
                  <td className="px-3 py-2">{row.high}</td>
                  <td className="px-3 py-2">{row.mid}</td>
                  <td className="px-3 py-2">{row.value}</td>
                  <td className="px-3 py-2 font-sans text-[11px] text-zinc-400">{row.decision}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap gap-1.5">
        <span className="chip border-emerald-400/25 text-emerald-300">
          found at index {solution.final.index}
        </span>
        <span className="chip border-cyan-400/25 text-cyan-300">
          {solution.final.inspected} mid elements
        </span>
        <span className="chip border-white/10 text-zinc-400">O(log n)</span>
      </div>

      <p className="text-[12px] leading-relaxed text-zinc-500">{solution.why}</p>
    </div>
  );
}

export function MessageBubble({ item }: { item: ChatItem }) {
  const isLearner = item.role === 'learner';

  if (isLearner) {
    return (
      <div className="flex animate-fade-up justify-end">
        <div className="max-w-[86%] rounded-2xl rounded-br-md border border-emerald-400/20 bg-gradient-to-br from-emerald-400/[0.16] to-cyan-400/[0.07] px-4 py-3 text-[13.5px] leading-relaxed text-zinc-100">
          <RichText text={item.content} />
        </div>
      </div>
    );
  }

  const meta = KIND_META[item.kind] ?? KIND_META.feedback;
  const label = item.kind === 'hint' && item.hintLevel ? `Hint ${item.hintLevel} of 2` : meta.label;

  return (
    <div className="flex animate-fade-up gap-3">
      <div className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-gradient-to-br from-emerald-400 to-cyan-400 font-mono text-[11px] font-bold text-ink-950">
        B
      </div>
      <div className="min-w-0 max-w-[86%]">
        <div className="mb-1.5 flex items-center gap-2">
          <span className={cn('chip !py-0.5 !text-[10px] uppercase tracking-wider', meta.badge)}>{label}</span>
          {item.misconception && (
            <span className="hidden truncate text-[10px] text-zinc-600 sm:inline">
              gap detected: {item.misconception}
            </span>
          )}
        </div>
        <div
          className={cn(
            'rounded-2xl rounded-tl-md border px-4 py-3 text-[13.5px] leading-relaxed text-zinc-300',
            item.kind === 'solution'
              ? 'border-cyan-300/15 bg-cyan-300/[0.04]'
              : item.kind === 'notice'
                ? 'border-amber-300/20 bg-amber-300/[0.05]'
                : 'border-white/[0.07] bg-white/[0.04]'
          )}
        >
          <RichText text={item.content} />
          {item.solution && <SolutionTable solution={item.solution} />}
        </div>
      </div>
    </div>
  );
}

export function TypingIndicator() {
  return (
    <div className="flex items-center gap-3" aria-label="Tutor is thinking">
      <div className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-gradient-to-br from-emerald-400 to-cyan-400 font-mono text-[11px] font-bold text-ink-950">
        B
      </div>
      <div className="flex items-center gap-2 rounded-2xl rounded-tl-md border border-white/[0.07] bg-white/[0.04] px-4 py-3">
        <span className="typing-dot" />
        <span className="typing-dot" />
        <span className="typing-dot" />
        <span className="ml-1 text-[11px] text-zinc-500">thinking</span>
      </div>
    </div>
  );
}

export function GreetingHint({ onSample }: { onSample: (text: string) => void }) {
  return (
    <div className="flex items-start gap-2 rounded-xl border border-dashed border-white/10 bg-white/[0.02] px-3 py-2.5 text-[11.5px] text-zinc-500">
      <SparkIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400/70" />
      <p>
        Tip: you can answer in your own words — a table, a list, or a paragraph all count.{' '}
        <button
          type="button"
          className="font-medium text-emerald-300 underline-offset-2 hover:underline"
          onClick={() => onSample('Can you help me get started with the first step?')}
        >
          Ask for a hint
        </button>{' '}
        any time.
      </p>
    </div>
  );
}
