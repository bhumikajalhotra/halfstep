import { useEffect, useRef, useState } from 'react';
import { cn } from '../lib/cn';
import { relevantReplayStep } from '../lib/roadmap';
import type { AttemptEntry, ChatItem, Summary } from '../types';
import { ArrowRight, CheckIcon, RefreshIcon } from './icons';
import { SplitCircle } from './SplitCircle';

/* ------------------------------------------------------------------ */
/* Trace template (local editor action, never sent to the model)       */
/* ------------------------------------------------------------------ */

const TEMPLATE = `Initial bounds
low = 
high = 

Iteration
low = 
high = 
mid = 
value = 
decision = 

Final index = 
Elements inspected = `;

const ITERATION_BLOCK = `
Iteration
low = 
high = 
mid = 
value = 
decision = 
`;

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

function splitLead(text: string) {
  const match = text.match(/^([\s\S]{12,120}?[.?!])(?:\s+|$)([\s\S]*)$/);
  if (!match) return { lead: text, rest: '' };
  return { lead: match[1].trim(), rest: match[2].trim() };
}

/* ------------------------------------------------------------------ */
/* Message cards                                                       */
/* ------------------------------------------------------------------ */

function GreetingCard({ content }: { content: string }) {
  return (
    <div className="flex gap-3 rounded-md border border-aubergine/15 bg-card/70 px-4 py-3.5">
      <SplitCircle className="mt-0.5 h-5 w-5 shrink-0" />
      <div>
        <p className="text-[11.5px] font-semibold text-aubergine">AI tutor</p>
        <p className="mt-1 text-[14px] leading-relaxed text-plum/80">{content}</p>
      </div>
    </div>
  );
}

function AttemptCard({ content }: { content: string }) {
  return (
    <div className="rounded-md bg-stone px-4 py-3">
      <p className="font-serif text-[16px] font-semibold text-aubergine">Your attempt</p>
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
        className="rounded-md border border-amber-400/40 bg-amber-100 px-3.5 py-2.5 text-[12.5px] leading-relaxed text-amber-900 dark:border-amber-300/30 dark:bg-amber-400/10 dark:text-amber-200"
      >
        <span className="font-semibold">Offline fallback · </span>
        {item.content}
      </p>
    );
  }

  if (item.kind === 'redirect') {
    return (
      <div className="rounded-md border border-dashed border-aubergine/25 px-4 py-3">
        <p className="text-[11.5px] font-semibold text-ink">AI tutor</p>
        <p className="mt-1 text-[14px] leading-relaxed text-plum/85">{item.content}</p>
      </div>
    );
  }

  const { lead, rest } = splitLead(item.content);
  const isHint = item.kind === 'hint';
  const isClarification = item.kind === 'clarification';

  if (isHint || isClarification) {
    return (
      <div className="flex animate-fade-up gap-4 rounded-md bg-lilac px-4 py-4 sm:gap-5 sm:px-6 sm:py-4">
        <div className="flex shrink-0 items-center">
          <SplitCircle className="h-9 w-9 sm:h-12 sm:w-12" />
        </div>
        <div className="w-px shrink-0 bg-aubergine/20" aria-hidden="true" />

        <div className="min-w-0 flex-1">
          <p className="text-[11.5px] font-semibold text-aubergine">
            AI tutor · {isHint ? `Hint ${item.hintLevel ?? 1}` : 'Clarifying question'}
          </p>
          <h2 className="mt-1.5 font-serif text-[24px] font-semibold leading-[1.12] sm:text-[30px]">
            {lead}
          </h2>
          {rest && (
            <p className="mt-2 text-[15px] leading-relaxed text-plum/80 sm:text-[15.5px]">{rest}</p>
          )}

          <div className="mt-2.5 flex flex-wrap items-baseline gap-x-4 gap-y-1 text-[11.5px] text-aubergine/60">
            {isClarification && <span>Uses your one clarification — no hint spent.</span>}
            {item.misconception && <span>Gap spotted: {item.misconception}</span>}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex animate-fade-up gap-3 rounded-md border border-aubergine/20 bg-card px-4 py-4">
      <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-pear text-onpear">
        <CheckIcon className="h-3 w-3" />
      </span>
      <div className="min-w-0">
        <p className="text-[11.5px] font-semibold text-aubergine">AI tutor · Feedback</p>
        <h2 className="mt-1 font-serif text-[21px] leading-[1.18]">{lead}</h2>
        {rest && <p className="mt-1.5 text-[14.5px] leading-relaxed text-plum/80">{rest}</p>}
      </div>
    </div>
  );
}

function ThinkingCard() {
  return (
    <div className="flex items-center gap-3 rounded-md bg-lilac px-4 py-3">
      <SplitCircle className="h-5 w-5 shrink-0" />
      <div className="flex items-center gap-1.5">
        <span className="thinking-dot" />
        <span className="thinking-dot" />
        <span className="thinking-dot" />
        <span className="ml-1.5 text-[13px] text-aubergine/70">Reading your trace…</span>
      </div>
    </div>
  );
}

function AttemptHistory({
  entries,
  completed,
}: {
  entries: AttemptEntry[];
  completed: boolean;
}) {
  if (entries.length === 0) return null;

  const hasEarlier = entries.length > 1;
  if (!hasEarlier && !completed) return null;

  return (
    <details className="rounded-md border border-aubergine/10 bg-card/30 px-4 py-2">
      <summary className="cursor-pointer select-none text-[12px] font-medium text-ink transition hover:text-aubergine">
        {hasEarlier ? `View earlier attempts (${entries.length})` : 'View run history'}
      </summary>

      <ol className="mt-3 space-y-3 border-l border-aubergine/15 pl-3">
        {entries.map((entry) => (
          <li key={entry.id} className="text-[12.5px] leading-relaxed">
            <p className="flex flex-wrap items-center gap-2 text-[9.5px] font-semibold uppercase tracking-[0.12em] text-ink/70">
              Turn {entry.turn}
              {entry.kind === 'solution' && (
                <span className="rounded bg-pear px-1.5 py-0.5 text-[9px] tracking-[0.1em] text-onpear">
                  Solution request
                </span>
              )}
            </p>
            <p className="mt-1 whitespace-pre-line text-plum/80">
              {entry.text.trim()
                ? entry.text
                : entry.kind === 'solution'
                  ? 'Requested the worked solution.'
                  : 'No text submitted'}
            </p>
          </li>
        ))}
      </ol>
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
  registerEditor?: (api: { focus: () => void } | null) => void;
}

function Editor({
  attemptNumber,
  target,
  busy,
  onSubmit,
  onShowSolution,
  registerEditor,
}: EditorProps) {
  const [draft, setDraft] = useState('');
  const [confirming, setConfirming] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    registerEditor?.({ focus: () => textareaRef.current?.focus() });
    return () => registerEditor?.(null);
  }, [registerEditor]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 300)}px`;
  }, [draft]);

  const insertBlock = (block: string, caretInBlock?: number) => {
    const el = textareaRef.current;
    const start = el?.selectionStart ?? draft.length;
    const end = el?.selectionEnd ?? draft.length;
    const before = draft.slice(0, start);
    const after = draft.slice(end);
    const prefix =
      before.length === 0 ? '' : before.endsWith('\n\n') ? '' : before.endsWith('\n') ? '\n' : '\n\n';
    const next = `${before}${prefix}${block}${after}`;

    setDraft(next);

    const caret = before.length + prefix.length + (caretInBlock ?? block.length);
    requestAnimationFrame(() => {
      const node = textareaRef.current;
      if (!node) return;
      node.focus();
      node.setSelectionRange(caret, caret);
    });
  };

  const hasTemplate = draft.includes('Initial bounds') || draft.includes('Iteration');

  const submit = async () => {
    if (!draft.trim() || busy) return;
    const ok = await onSubmit(draft.trim());
    if (ok) setDraft('');
  };

  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <label htmlFor="answer" className="font-serif text-[19px] font-semibold text-aubergine">
          {attemptNumber > 0 ? 'Revise your reasoning' : 'Your attempt'}
        </label>
        <span className="flex items-center gap-2 text-[11.5px] text-ink">
          <span className="rounded bg-pear px-1.5 py-0.5 text-[10.5px] font-semibold text-onpear sm:hidden">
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
        className="mt-2 block min-h-[90px] w-full resize-none rounded-md border border-aubergine/40 bg-card px-4 py-3 text-[15px] leading-relaxed text-plum placeholder:text-ink/50 focus:border-aubergine focus:outline-none disabled:opacity-60"
      />

      <div className="mt-2 flex flex-wrap items-center justify-between gap-x-5 gap-y-3">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5">
          <button
            type="button"
            onClick={() => insertBlock(TEMPLATE, TEMPLATE.indexOf('low = ') + 'low = '.length)}
            className="text-[12.5px] text-ink underline decoration-aubergine/30 underline-offset-4 transition hover:text-aubergine hover:decoration-aubergine"
          >
            Insert trace template
          </button>
          {hasTemplate && (
            <button
              type="button"
              onClick={() => insertBlock(ITERATION_BLOCK)}
              className="text-[12.5px] text-ink underline decoration-aubergine/30 underline-offset-4 transition hover:text-aubergine hover:decoration-aubergine"
            >
              Duplicate iteration
            </button>
          )}
        </div>

        <div className="flex w-full items-center gap-2 sm:w-auto">
          <button
            type="button"
            onClick={() => setConfirming(true)}
            disabled={busy}
            className="flex-1 rounded-md border border-aubergine bg-transparent px-4 py-2.5 text-[13.5px] font-semibold text-aubergine transition hover:bg-lilac/60 disabled:opacity-40 sm:flex-none"
          >
            Show Solution
          </button>
          <button
            type="button"
            onClick={() => void submit()}
            disabled={busy || !draft.trim()}
            className="btn-solid flex-1 rounded-md px-4 py-2.5 text-[13.5px] font-semibold sm:flex-none"
          >
            {busy ? 'Checking…' : 'Submit Attempt'}
          </button>
        </div>
      </div>

      {confirming && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-md border border-aubergine/20 bg-lilac/60 px-3.5 py-2.5">
          <p className="text-[12.5px] text-aubergine">
            Showing the solution ends this run and reveals the full trace.
          </p>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              className="rounded-md px-2.5 py-1.5 text-[12.5px] font-medium text-ink transition hover:bg-aubergine/[0.06] hover:text-aubergine"
              onClick={() => setConfirming(false)}
            >
              Keep trying
            </button>
            <button
              type="button"
              className="btn-solid rounded-md px-3 py-1.5 text-[12.5px] font-semibold"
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
  attempts,
  solutionShown,
  onNewRun,
  onReplayStep,
  onFreshRun,
  onOpenConceptRule,
}: {
  summary: Summary;
  attempts: string[];
  solutionShown: boolean;
  onNewRun: () => void;
  onReplayStep: (step: number) => void;
  onFreshRun: () => void;
  onOpenConceptRule: () => void;
}) {
  const isRevision = summary.label === 'Developing' && attempts.length >= 2;
  const before = attempts[0] ?? '';
  const after = attempts[attempts.length - 1] ?? '';

  const nextAction: 'replay' | 'concept' | 'fresh' = solutionShown
    ? 'replay'
    : summary.label === 'Demonstrated Understanding'
      ? 'concept'
      : 'fresh';

  const nextActionLabel =
    nextAction === 'replay'
      ? 'Replay this comparison'
      : nextAction === 'concept'
        ? 'Open the absent-target rule'
        : 'Practise with a fresh run';

  const runNextAction = () => {
    if (nextAction === 'replay') onReplayStep(relevantReplayStep(summary.gap));
    else if (nextAction === 'concept') onOpenConceptRule();
    else onFreshRun();
  };

  return (
    <section
      id="stage-review"
      className="animate-fade-up scroll-mt-24 rounded-md border border-aubergine/20 bg-card p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-ink">
            Understanding summary
          </p>
          <h2 className="mt-1.5 font-serif text-[29px] font-semibold leading-[1.06] sm:text-[35px]">
            {summary.label}
          </h2>
        </div>
        <span className="rounded bg-pear px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.1em] text-onpear">
          Run complete
        </span>
      </div>

      <p className="mt-2 text-[12.5px] text-ink">{summary.reason}</p>

      <p className="mt-3 text-[15px] leading-relaxed text-plum/85">{summary.evidence}</p>

      {isRevision && (
        <div className="mt-5">
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-ink">
            What changed?
          </p>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            <div className="rounded-md border border-aubergine/15 bg-stone/60 p-3.5">
              <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-ink">
                Before
              </p>
              <p className="mt-1 line-clamp-4 whitespace-pre-line text-[12.5px] leading-relaxed text-plum/80">
                {before}
              </p>
            </div>
            <div className="rounded-md border border-aubergine/20 bg-pear/30 p-3.5 dark:border-pear/25 dark:bg-pear/10">
              <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-aubergine/70">
                After
              </p>
              <p className="mt-1 line-clamp-4 whitespace-pre-line text-[12.5px] leading-relaxed text-plum/85">
                {after}
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="mt-5 rounded-md bg-pear/25 px-4 py-3.5 dark:border dark:border-pear/25 dark:bg-pear/10">
        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-aubergine/70">
          Next step
        </p>

        <div className="mt-1 flex flex-wrap items-start justify-between gap-3">
          <p className="flex min-w-[240px] flex-1 gap-2 text-[14px] leading-relaxed text-aubergine">
            <ArrowRight className="mt-0.5 h-4 w-4 shrink-0" />
            {summary.nextStep}
          </p>

          <button
            type="button"
            onClick={runNextAction}
            className="inline-flex items-center gap-1.5 rounded-md border border-aubergine/35 px-2.5 py-1.5 text-[11.5px] font-semibold text-aubergine transition hover:bg-aubergine/[0.08]"
          >
            {nextActionLabel}
            <ArrowRight className="h-3 w-3" />
          </button>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-end gap-2">
        <button
          type="button"
          onClick={onNewRun}
          className="btn-solid inline-flex items-center gap-2 rounded-md px-4 py-2.5 text-[13.5px] font-semibold"
        >
          <RefreshIcon className="h-3.5 w-3.5" />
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
  onReplayStep: (step: number) => void;
  onFreshRun: () => void;
  onOpenConceptRule: () => void;
  history: AttemptEntry[];
  registerEditor?: (api: { focus: () => void } | null) => void;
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
  onReplayStep,
  onFreshRun,
  onOpenConceptRule,
  history,
  registerEditor,
}: WorkspaceProps) {
  const greeting = messages.find((item) => item.kind === 'greeting');
  const attempts = messages.filter((item) => item.role === 'learner').map((item) => item.content);
  const lastLearnerIndex = messages.map((item) => item.role).lastIndexOf('learner');

  const latestLearner = lastLearnerIndex >= 0 ? messages[lastLearnerIndex] : null;
  const currentTutor =
    lastLearnerIndex >= 0
      ? messages
          .slice(lastLearnerIndex + 1)
          .filter((item) => item.role === 'tutor' && item.kind !== 'solution')
      : [];

  const showGreeting = !summary && !latestLearner && currentTutor.length === 0 && greeting && !busy;

  return (
    <div className="space-y-2">
      <AttemptHistory entries={history} completed={Boolean(summary)} />

      {latestLearner && (
        <div id={summary ? 'stage-attempt' : undefined} className="scroll-mt-24">
          <AttemptCard content={latestLearner.content} />
        </div>
      )}

      {currentTutor.length > 0 && (
        <div id="stage-revise" className="scroll-mt-24 space-y-2">
          {currentTutor.map((item) => (
            <TutorCard key={item.id} item={item} />
          ))}
        </div>
      )}

      {busy && <ThinkingCard />}
      {showGreeting && greeting && <GreetingCard content={greeting.content} />}

      {summary ? (
        <RunSummary
          summary={summary}
          attempts={attempts}
          solutionShown={Boolean(messages.find((item) => item.kind === 'solution'))}
          onNewRun={onNewRun}
          onReplayStep={onReplayStep}
          onFreshRun={onFreshRun}
          onOpenConceptRule={onOpenConceptRule}
        />
      ) : (
        <div id="stage-attempt" className="scroll-mt-24">
          <Editor
            attemptNumber={attemptNumber}
            target={target}
            busy={busy}
            onSubmit={onSubmit}
            onShowSolution={onShowSolution}
            registerEditor={registerEditor}
          />
        </div>
      )}
    </div>
  );
}
