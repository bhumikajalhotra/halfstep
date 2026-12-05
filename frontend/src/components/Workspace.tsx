import { useEffect, useRef, useState } from 'react';
import { cn } from '../lib/cn';
import type { ChatItem, Summary } from '../types';
import { ArrowRight, CheckIcon, RefreshIcon } from './icons';
import { SplitCircle } from './SplitCircle';

/* ------------------------------------------------------------------ */
/* Small helpers                                                       */
/* ------------------------------------------------------------------ */

function splitLead(text: string) {
  const match = text.match(/^([\s\S]{12,120}?[.?!])(?:\s+|$)([\s\S]*)$/);
  if (!match) return { lead: text, rest: '' };
  return { lead: match[1].trim(), rest: match[2].trim() };
}

const miniLabel = (item: ChatItem) => {
  if (item.role === 'learner') return 'You';
  if (item.kind === 'hint') return `Hint ${item.hintLevel ?? 1}`;
  if (item.kind === 'clarification') return 'Clarification';
  if (item.kind === 'feedback') return 'Feedback';
  if (item.kind === 'redirect') return 'Tutor';
  if (item.kind === 'notice') return 'System';
  return 'Tutor';
};

/* ------------------------------------------------------------------ */
/* Cards                                                               */
/* ------------------------------------------------------------------ */

function GreetingCard({ content }: { content: string }) {
  return (
    <div className="rounded-xl border border-[#DCCBEF] bg-lilac/70 px-4 py-4">
      <div className="flex items-center gap-2">
        <SplitCircle className="h-4 w-4" />
        <p className="eyebrow !text-aubergine/70">AI tutor</p>
      </div>
      <p className="mt-2 text-[14.5px] leading-relaxed text-plum/85">{content}</p>
    </div>
  );
}

function AttemptCard({ content }: { content: string }) {
  return (
    <div className="rounded-lg border border-[#DED4C4] bg-stone px-4 py-3">
      <p className="eyebrow">Your attempt</p>
      <p className="mt-1 whitespace-pre-line text-[14.5px] leading-relaxed text-plum/85">
        {content}
      </p>
    </div>
  );
}

function TutorCard({ item }: { item: ChatItem }) {
  if (item.kind === 'notice') {
    return (
      <p
        role="status"
        className="rounded-lg border border-[#E3CE9B] bg-[#FBF3DD] px-3.5 py-2.5 text-[12.5px] leading-relaxed text-[#74561B]"
      >
        <span className="font-semibold">Offline fallback · </span>
        {item.content}
      </p>
    );
  }

  if (item.kind === 'redirect') {
    return (
      <div className="rounded-lg border border-dashed border-aubergine/25 px-4 py-3">
        <p className="eyebrow">AI tutor</p>
        <p className="mt-1 text-[14px] leading-relaxed text-plum/85">{item.content}</p>
      </div>
    );
  }

  const { lead, rest } = splitLead(item.content);
  const isHint = item.kind === 'hint';
  const isClarification = item.kind === 'clarification';

  if (isHint || isClarification) {
    return (
      <div className="animate-fade-up rounded-xl border border-[#DCCBEF] bg-lilac px-4 py-4 sm:px-5 sm:py-5">
        <div className="flex flex-wrap items-center gap-2">
          <SplitCircle className="h-4 w-4" />
          <p className="eyebrow !text-aubergine/70">
            AI tutor · {isHint ? `Hint ${item.hintLevel ?? 1}` : 'Clarifying question'}
          </p>
        </div>

        <h2 className="mt-2 font-serif text-[23px] font-semibold leading-[1.15] sm:text-[27px]">
          {lead}
        </h2>
        {rest && <p className="mt-2 text-[14.5px] leading-relaxed text-plum/80">{rest}</p>}

        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1">
          {isClarification && (
            <span className="text-[11.5px] text-aubergine/60">
              Uses your one clarification — no hint spent.
            </span>
          )}
          {item.misconception && (
            <span className="text-[11.5px] text-aubergine/60">
              Gap spotted: {item.misconception}
            </span>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="animate-fade-up rounded-xl border border-aubergine/15 bg-card px-4 py-4">
      <div className="flex items-center gap-2">
        <span className="grid h-5 w-5 place-items-center rounded-full bg-pear text-aubergine">
          <CheckIcon className="h-3 w-3" />
        </span>
        <p className="eyebrow">AI tutor · Feedback</p>
      </div>
      <h2 className="mt-2 font-serif text-[21px] leading-[1.2] sm:text-[23px]">{lead}</h2>
      {rest && <p className="mt-1.5 text-[14px] leading-relaxed text-plum/80">{rest}</p>}
    </div>
  );
}

function ThinkingCard() {
  return (
    <div className="rounded-xl border border-[#DCCBEF] bg-lilac px-4 py-4">
      <div className="flex items-center gap-2">
        <SplitCircle className="h-4 w-4" />
        <p className="eyebrow !text-aubergine/70">AI tutor</p>
      </div>
      <div className="mt-2 flex items-center gap-1.5">
        <span className="thinking-dot" />
        <span className="thinking-dot" />
        <span className="thinking-dot" />
        <span className="ml-1.5 text-[13px] text-aubergine/70">Reading your trace…</span>
      </div>
    </div>
  );
}

function EarlierMessages({ messages }: { messages: ChatItem[] }) {
  if (messages.length === 0) return null;

  return (
    <details className="rounded-lg border border-aubergine/10 bg-card/50 px-4 py-3">
      <summary className="cursor-pointer select-none text-[12.5px] font-medium text-ink hover:text-aubergine">
        Earlier in this run · {messages.length} {messages.length === 1 ? 'entry' : 'entries'}
      </summary>
      <div className="mt-3 space-y-2 border-l border-aubergine/15 pl-3">
        {messages.map((item) => (
          <p key={item.id} className="line-clamp-2 text-[12px] leading-relaxed text-ink">
            <span className="font-semibold text-aubergine/70">{miniLabel(item)}:</span> {item.content}
          </p>
        ))}
      </div>
    </details>
  );
}

/* ------------------------------------------------------------------ */
/* Answer editor                                                       */
/* ------------------------------------------------------------------ */

interface EditorProps {
  attemptNumber: number;
  target: number;
  busy: boolean;
  onSubmit: (value: string) => Promise<boolean>;
  onShowSolution: () => Promise<void>;
}

function Editor({ attemptNumber, target, busy, onSubmit, onShowSolution }: EditorProps) {
  const [draft, setDraft] = useState('');
  const [confirming, setConfirming] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 240)}px`;
  }, [draft]);

  const submit = async () => {
    if (!draft.trim() || busy) return;
    const ok = await onSubmit(draft.trim());
    if (ok) setDraft('');
  };

  return (
    <div className="rounded-xl border border-aubergine/20 bg-card p-4 sm:p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <label htmlFor="answer" className="eyebrow !text-aubergine/80">
          {attemptNumber > 0 ? 'Revise your reasoning' : 'Your attempt'}
        </label>
        <span className="flex items-center gap-2 text-[11.5px] text-ink">
          <span className="rounded bg-pear px-1.5 py-0.5 text-[10.5px] font-semibold text-aubergine">
            Target {target}
          </span>
          Attempt {Math.min(attemptNumber + 1, 3)} of 3
        </span>
      </div>

      <textarea
        id="answer"
        ref={textareaRef}
        value={draft}
        rows={5}
        maxLength={2000}
        placeholder="Start with low and high. Then write each midpoint, the value there, and how the bounds move."
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
            event.preventDefault();
            void submit();
          }
        }}
        disabled={busy}
        className="field mt-2 min-h-[132px] sm:min-h-[150px]"
      />

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <p className="hidden items-center gap-1.5 text-[11.5px] text-ink sm:flex">
          <kbd className="rounded border border-aubergine/20 bg-stone px-1 py-0.5 font-mono text-[10px]">
            ⌘↵
          </kbd>
          to submit
        </p>

        <div className="flex w-full flex-wrap items-center justify-end gap-2 sm:w-auto">
          <button
            type="button"
            className="btn-secondary flex-1 !py-2.5 sm:flex-none"
            onClick={() => setConfirming(true)}
            disabled={busy}
          >
            Show Solution
          </button>
          <button
            type="button"
            className="btn-primary flex-1 !py-2.5 sm:flex-none"
            onClick={() => void submit()}
            disabled={busy || !draft.trim()}
          >
            {busy ? 'Checking…' : 'Submit Attempt'}
          </button>
        </div>
      </div>

      {confirming && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-aubergine/20 bg-lilac/60 px-3 py-2.5">
          <p className="text-[12.5px] text-aubergine">
            Showing the solution ends this run and reveals the full trace.
          </p>
          <div className="flex items-center gap-1.5">
            <button type="button" className="btn-quiet" onClick={() => setConfirming(false)}>
              Keep trying
            </button>
            <button
              type="button"
              className="btn-primary !px-3.5 !py-2 text-[12.5px]"
              onClick={() => {
                setConfirming(false);
                void onShowSolution();
              }}
            >
              Reveal solution
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Summary                                                             */
/* ------------------------------------------------------------------ */

function RunSummary({
  summary,
  solutionShown,
  onNewRun,
  onReviewTrace,
}: {
  summary: Summary;
  solutionShown: boolean;
  onNewRun: () => void;
  onReviewTrace: () => void;
}) {
  return (
    <section className="animate-fade-up rounded-xl border border-aubergine/20 bg-card p-5 sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="eyebrow">Understanding summary</p>
          <h2 className="mt-1.5 font-serif text-[28px] font-semibold leading-tight sm:text-[34px]">
            {summary.label}
          </h2>
        </div>
      </div>

      <p className="mt-3 text-[14.5px] leading-relaxed text-ink">{summary.reason}</p>

      <div className="mt-5 border-l-2 border-aubergine/20 pl-4">
        <p className="eyebrow">Evidence</p>
        <p className="mt-1 text-[14px] italic leading-relaxed text-plum/80">
          &ldquo;{summary.evidence}&rdquo;
        </p>
      </div>

      {summary.gap && (
        <p className="mt-3 text-[13px] text-ink">
          <span className="font-medium text-plum/80">Gap noted:</span> {summary.gap}
        </p>
      )}

      <div className="mt-5 rounded-lg bg-pear/55 px-4 py-3.5">
        <p className="eyebrow !text-aubergine/70">Next step</p>
        <p className="mt-1 flex gap-2 text-[14px] leading-relaxed text-aubergine">
          <ArrowRight className="mt-0.5 h-4 w-4 shrink-0" />
          {summary.nextStep}
        </p>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-end gap-2">
        {solutionShown && (
          <button type="button" className="btn-secondary" onClick={onReviewTrace}>
            Review the trace
          </button>
        )}
        <button type="button" className="btn-primary" onClick={onNewRun}>
          <RefreshIcon className="h-4 w-4" />
          Start New Run
        </button>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Workspace                                                           */
/* ------------------------------------------------------------------ */

interface WorkspaceProps {
  messages: ChatItem[];
  summary: Summary | null;
  attemptNumber: number;
  target: number;
  busy: boolean;
  onSubmit: (value: string) => Promise<boolean>;
  onShowSolution: () => Promise<void>;
  onNewRun: () => void;
  onReviewTrace: () => void;
}

export function Workspace({
  messages,
  summary,
  attemptNumber,
  target,
  busy,
  onSubmit,
  onShowSolution,
  onNewRun,
  onReviewTrace,
}: WorkspaceProps) {
  const greeting = messages.find((item) => item.kind === 'greeting');
  const lastLearnerIndex = messages.map((item) => item.role).lastIndexOf('learner');

  const earlier = lastLearnerIndex > 0 ? messages.slice(0, lastLearnerIndex) : [];
  const latestLearner = lastLearnerIndex >= 0 ? messages[lastLearnerIndex] : null;
  const currentTutor =
    lastLearnerIndex >= 0
      ? messages
          .slice(lastLearnerIndex + 1)
          .filter((item) => item.role === 'tutor' && item.kind !== 'solution')
      : [];

  const showGreeting = !latestLearner && currentTutor.length === 0 && greeting && !busy;

  return (
    <div className="space-y-3">
      <EarlierMessages messages={earlier} />
      {latestLearner && <AttemptCard content={latestLearner.content} />}
      {currentTutor.map((item) => (
        <TutorCard key={item.id} item={item} />
      ))}
      {busy && <ThinkingCard />}
      {showGreeting && greeting && <GreetingCard content={greeting.content} />}

      {summary ? (
        <RunSummary
          summary={summary}
          solutionShown={Boolean(messages.find((item) => item.kind === 'solution'))}
          onNewRun={onNewRun}
          onReviewTrace={onReviewTrace}
        />
      ) : (
        <Editor
          attemptNumber={attemptNumber}
          target={target}
          busy={busy}
          onSubmit={onSubmit}
          onShowSolution={onShowSolution}
        />
      )}
    </div>
  );
}
