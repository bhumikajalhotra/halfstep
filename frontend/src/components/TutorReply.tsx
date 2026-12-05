import { cn } from '../lib/cn';
import type { ChatItem } from '../types';
import { CheckIcon } from './icons';
import { Pebble } from './Pebble';

function splitLead(text: string) {
  const match = text.match(/^([\s\S]{12,120}?[.?!])(?:\s+|$)([\s\S]*)$/);
  if (!match) return { lead: text, rest: '' };
  return { lead: match[1].trim(), rest: match[2].trim() };
}

export function TutorReply({ item }: { item: ChatItem }) {
  if (item.kind === 'notice') {
    return (
      <p
        role="status"
        className="rounded-md border border-[#D8C48E] bg-[#FBF2D8] px-3.5 py-2.5 text-[12.5px] leading-relaxed text-[#6E5217] dark:border-amber-300/30 dark:bg-amber-400/10 dark:text-amber-200"
      >
        <span className="font-semibold">Offline fallback · </span>
        {item.content}
      </p>
    );
  }

  if (item.kind === 'redirect') {
    return (
      <div className="flex gap-3">
        <Pebble className="mt-0.5 h-8 w-8 shrink-0" />
        <div className="rounded-lg rounded-tl-sm bg-lilac/60 px-4 py-3">
          <p className="eyebrow !text-aubergine/60">AI tutor</p>
          <p className="mt-1 text-[14px] leading-relaxed text-plum/85" dir="auto">
            {item.content}
          </p>
        </div>
      </div>
    );
  }

  if (item.kind === 'greeting') {
    return (
      <div className="flex gap-3">
        <Pebble className="mt-1 h-10 w-10 shrink-0" />
        <div className="min-w-0 flex-1 rounded-xl rounded-tl-sm bg-lilac/70 px-4 py-3.5">
          <p className="text-[11px] font-semibold text-aubergine/70">AI tutor</p>
          <p className="mt-1 text-[14px] leading-relaxed text-plum/85" dir="auto">
            {item.content}
          </p>
        </div>
      </div>
    );
  }

  const { lead, rest } = splitLead(item.content);
  const isHint = item.kind === 'hint';
  const isClarification = item.kind === 'clarification';

  if (isHint || isClarification) {
    return (
      <div className="flex animate-fade-up gap-3">
        <Pebble className="mt-1 h-11 w-11 shrink-0" />

        <div className="min-w-0 flex-1 rounded-xl rounded-tl-sm bg-lilac px-4 py-4 sm:px-5">
          <p className="text-[11px] font-semibold text-aubergine/70">
            AI tutor · {isHint ? `Hint ${item.hintLevel ?? 1}` : 'Clarifying question'}
          </p>

          <h2
            className="mt-1.5 font-serif text-[22px] leading-[1.15] text-aubergine sm:text-[26px]"
            dir="auto"
          >
            {lead}
          </h2>

          {rest && (
            <p className="mt-2 text-[14.5px] leading-relaxed text-plum/80" dir="auto">
              {rest}
            </p>
          )}

          <div className="mt-2.5 flex flex-wrap items-baseline gap-x-4 gap-y-1 text-[11px] text-aubergine/55">
            {isClarification && <span>Uses your one clarification — no hint spent.</span>}
            {item.misconception && <span>Gap spotted: {item.misconception}</span>}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex animate-fade-up gap-3">
      <Pebble className="mt-1 h-10 w-10 shrink-0" />
      <div className="min-w-0 flex-1 rounded-xl rounded-tl-sm border border-line bg-card px-4 py-3.5">
        <div className="flex items-center gap-2">
          <span className="grid h-4 w-4 place-items-center rounded-full bg-pear text-onpear">
            <CheckIcon className="h-2.5 w-2.5" />
          </span>
          <p className="text-[11px] font-semibold text-aubergine/70">AI tutor · Feedback</p>
        </div>

        <h2 className={cn('mt-1 font-serif text-[21px] leading-[1.2]')} dir="auto">
          {lead}
        </h2>
        {rest && (
          <p className="mt-1.5 text-[14px] leading-relaxed text-plum/80" dir="auto">
            {rest}
          </p>
        )}
      </div>
    </div>
  );
}
