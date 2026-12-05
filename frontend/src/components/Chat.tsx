import { useEffect, useRef } from 'react';
import { cn } from '../lib/cn';
import type { ChatItem, Summary } from '../types';
import { GreetingHint, MessageBubble, TypingIndicator } from './MessageBubble';
import { SummaryCard } from './SummaryCard';

interface ChatProps {
  messages: ChatItem[];
  busy: boolean;
  starting: boolean;
  summary: Summary | null;
  onNewRun: () => void;
  onSample: (text: string) => void;
}

const FLOW = [
  { step: '01', title: 'Attempt', copy: 'Explain the trace in your own words.' },
  { step: '02', title: 'Get a nudge', copy: 'Hints target the gap, never the answer.' },
  { step: '03', title: 'Summarise', copy: 'See your level and one next step.' },
];

function FlowStrip() {
  return (
    <div className="grid gap-2 sm:grid-cols-3" aria-label="How a run works">
      {FLOW.map((item) => (
        <div
          key={item.step}
          className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-3 transition hover:border-white/[0.12]"
        >
          <span className="font-mono text-[10px] text-emerald-400/70">{item.step}</span>
          <p className="mt-1 text-[12px] font-medium text-zinc-300">{item.title}</p>
          <p className="mt-0.5 text-[11px] leading-snug text-zinc-500">{item.copy}</p>
        </div>
      ))}
    </div>
  );
}

export function Chat({ messages, busy, starting, summary, onNewRun, onSample }: ChatProps) {
  const endRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (messages.length <= 1) {
      scrollRef.current?.scrollTo({ top: 0 });
      return;
    }
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, busy, summary]);

  return (
    <div
      ref={scrollRef}
      className="min-h-0 flex-1 overflow-y-auto px-4 py-5 sm:px-5"
      aria-live="polite"
      aria-label="Tutor conversation"
    >
      <div
        className={cn(
          'mx-auto flex max-w-3xl flex-col gap-5',
          messages.length <= 1 && 'lg:min-h-full lg:justify-center'
        )}
      >
        {starting && (
          <div className="space-y-3" aria-label="Loading run">
            <div className="h-16 w-3/4 animate-pulse rounded-2xl bg-white/[0.04]" />
            <div className="h-10 w-1/3 animate-pulse rounded-2xl bg-white/[0.03]" />
          </div>
        )}

        {messages.map((item, index) => (
          <div key={item.id} className="flex flex-col gap-4">
            <MessageBubble item={item} />
            {index === 0 && messages.length === 1 && !busy && (
              <GreetingHint onSample={onSample} />
            )}
          </div>
        ))}

        {busy && <TypingIndicator />}
        {messages.length === 1 && !summary && !busy && <FlowStrip />}
        {summary && <SummaryCard summary={summary} onNewRun={onNewRun} />}
        <div ref={endRef} className="h-1" />
      </div>
    </div>
  );
}
