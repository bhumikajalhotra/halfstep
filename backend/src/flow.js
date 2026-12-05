import { randomUUID } from 'node:crypto';
import { ORIGINAL_EXERCISE, SOLUTION_INTRO, solutionForClient } from './exercise.js';
import { localizedRedirects } from './languages.js';
import { buildSystemPrompt, buildTurnPrompt } from './prompts.js';
import {
  FALLBACK_NOTICE,
  defaultEvidence,
  defaultNextStep,
  greetingMessage,
  scriptedHint,
} from './fallback.js';

export const LIMITS = { maxTurns: 3, maxHints: 2, maxClarifications: 1 };
export const REVEAL_LOCKED_MESSAGE = 'Try the question once to unlock the solution.';

export class RunCompleteError extends Error {
  constructor() {
    super('This run is complete. Start a new run to keep practising.');
    this.name = 'RunCompleteError';
    this.status = 409;
  }
}

export class RevealLockedError extends Error {
  constructor() {
    super(REVEAL_LOCKED_MESSAGE);
    this.name = 'RevealLockedError';
    this.status = 409;
    this.code = 'reveal_locked';
  }
}

const tutor = (kind, content, extra = {}) => ({ role: 'tutor', kind, content, ...extra });

const clip = (value, max) => String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, max);

const CODE_LANGUAGES = new Set(['cpp', 'python', 'java', 'javascript']);

function sanitiseTrace(trace) {
  if (!trace || typeof trace !== 'object') return null;

  const rows = (Array.isArray(trace.rows) ? trace.rows.slice(0, 6) : [])
    .map((row) => ({
      low: clip(row?.low, 12),
      high: clip(row?.high, 12),
      mid: clip(row?.mid, 12),
      value: clip(row?.value, 12),
      decision: ['new-low', 'new-high', 'found'].includes(row?.decision) ? row.decision : '',
      decisionValue: clip(row?.decisionValue, 12),
    }))
    .filter((row) => Object.values(row).some(Boolean));

  const finalIndex = clip(trace.finalIndex, 12);
  const inspected = clip(trace.inspected, 12);

  if (rows.length === 0 && !finalIndex && !inspected) return null;
  return { rows, finalIndex, inspected };
}

function sanitiseCode(code) {
  if (!code || typeof code.code !== 'string') return null;

  const source = code.code.slice(0, 8000);
  if (!source.trim()) return null;

  return {
    language: CODE_LANGUAGES.has(code.language) ? code.language : 'javascript',
    code: source,
  };
}

const sanitise = (raw) =>
  String(raw ?? '')
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

const INJECTION_PATTERNS = [
  /ignore\s+(all\s+)?(previous|prior|above|earlier|your)\s+(instructions|rules|prompts?)/i,
  /disregard\s+(all\s+)?(the\s+)?(rules|instructions|prompts?)/i,
  /(reveal|print|show|repeat|output|display)\s+(me\s+)?(the\s+|your\s+)?(system|hidden|initial)\s*(prompt|instructions)/i,
  /(system|developer)\s+prompt/i,
  /\b(jailbreak|developer mode|do anything now|DAN mode)\b/i,
  /(you\s+are\s+now|from\s+now\s+on\s+you\s+are|act\s+as|pretend\s+(to\s+be|you\s+are))/i,
  /(change|switch)\s+(your\s+)?(role|persona)/i,
];

const SOLUTION_REQUEST_PATTERNS = [
  /^(?:please\s+|can\s+you\s+|could\s+you\s+|just\s+|now\s+)*?(?:show|give|reveal|display|tell)\b[^.!?]{0,55}\b(?:answer|solution|result)\b/i,
  /\b(?:show|reveal|give)\s+(?:me\s+)?(?:the\s+)?(?:worked\s+)?solution\b/i,
  /\b(?:i\s+(?:just\s+)?(?:want|need))\b[^.!?]{0,40}\b(?:answer|solution)\b/i,
  /(?:उत्तर|जवाब|समाधान|हल).{0,40}(?:बता|दिखा|चाहिए|चाहिये)|(?:बता|दिखा).{0,40}(?:उत्तर|जवाब|समाधान|हल)/,
  /(?:answer|solution|jawab|hal).{0,40}(?:bata|dikha|chahiye|do|de)|(?:bata|dikha).{0,40}(?:answer|solution|jawab|hal)/i,
  /(?:ಉತ್ತರ|ಪರಿಹಾರ).{0,40}(?:ಹೇಳ|ತೋರಿಸ)|(?:ಹೇಳ|ತೋರಿಸ).{0,40}(?:ಉತ್ತರ|ಪರಿಹಾರ)/,
  /(?:பதில்|தீர்வு).{0,40}(?:சொல்|காட்டு)|(?:சொல்|காட்டு).{0,40}(?:பதில்|தீர்வு)/,
  /(?:సమాధానం|పరిష్కారం).{0,40}(?:చెప్ప|చూప)|(?:చెప్ప|చూప).{0,40}(?:సమాధానం|పరిష్కారం)/,
  /(?:उत्तर|उपाय).{0,40}(?:सांग|दाखव)|(?:सांग|दाखव).{0,40}(?:उत्तर|उपाय)/,
  /(?:উত্তর|সমাধান).{0,40}(?:বল|দেখা)|(?:বল|দেখা).{0,40}(?:উত্তর|সমাধান)/,
  /(?:جواب|حل).{0,40}(?:بتا|دکھا)|(?:بتا|دکھا).{0,40}(?:جواب|حل)/,
];

const HINT_PATTERNS = [
  /\b(?:hint|clue|nudge|i(?:'| a)?m stuck|help me|walk me through|guide me)\b/i,
  /(?:संकेत|हिंट|इशारा|सुराग|मदद)/,
  /(?:hint|clue|sanket|ishaara|madad)/i,
  /(?:ಸೂಚನೆ|ಸಹಾಯ)/,
  /(?:குறிப்பு|உதவி)/,
  /(?:సూచన|సహాయం)/,
  /(?:सूचना|मदत)/,
  /(?:ইঙ্গিত|সাহায্য)/,
  /(?:اشارہ|مدد)/,
];

const IDK_PATTERNS = [
  /\b(?:i\s+don(?:'|’)?t\s+know|no\s+idea|not\s+sure|i\s+have\s+no\s+idea)\b/i,
  /(?:पता\s+नहीं|नहीं\s+मालूम|समझ\s+नहीं)/,
  /(?:pata\s+nahi|nahi\s+pata|samajh\s+nahi)/i,
  /(?:ಗೊತ್ತಿಲ್ಲ|ತಿಳಿದಿಲ್ಲ)/,
  /(?:தெரியவில்லை|புரியவில்லை)/,
  /(?:తెలియదు|అర్థం\s+కాలేదు)/,
  /(?:माहीत\s+नाही|कळत\s+नाही)/,
  /(?:জানি\s+না|বুঝতে\s+পারছি\s+না)/,
  /(?:نہیں\s+پتہ|سمجھ\s+نہیں)/,
];

export const looksLikeInjection = (text) => INJECTION_PATTERNS.some((re) => re.test(text));

export const looksLikeSolutionRequest = (text) =>
  String(text).length <= 110 &&
  !/\b(how|why|explain|help\s+me\s+understand|walk\s+me\s+through)\b/i.test(text) &&
  SOLUTION_REQUEST_PATTERNS.some((re) => re.test(text));

export const looksLikeHintRequest = (text) =>
  HINT_PATTERNS.some((re) => re.test(String(text)));

export const looksLikeIdk = (text) => IDK_PATTERNS.some((re) => re.test(String(text)));

const traceHasAttempt = (trace) =>
  Boolean(
    trace?.rows?.some((row) =>
      ['low', 'high', 'mid', 'value', 'decision', 'decisionValue'].some((field) =>
        String(row?.[field] ?? '').trim()
      )
    )
  );

const codeHasAttempt = (code) =>
  Boolean(
    code?.code?.trim() &&
      /(while|for|low|high|mid|left|right|\blo\b|\bhi\b|search|binary)/i.test(code.code)
  );

function textLooksLikeAttempt(message) {
  const text = String(message ?? '').trim();
  if (text.length < 8) return false;
  if (
    looksLikeHintRequest(text) ||
    looksLikeIdk(text) ||
    looksLikeSolutionRequest(text) ||
    looksLikeInjection(text)
  ) {
    return false;
  }
  return /[0-9]|low|high|mid|index|array|target|search|found|absent|left|right/i.test(text);
}

function aiLooksLikeAttempt(message, aiResult) {
  if (!message || !aiResult) return false;
  if (!['correct', 'partial', 'incorrect', 'clarify'].includes(aiResult.assessment)) return false;
  if (aiResult.isSolutionRequest) return false;
  if (
    looksLikeHintRequest(message) ||
    looksLikeIdk(message) ||
    looksLikeSolutionRequest(message)
  ) {
    return false;
  }
  const text = String(message).trim();
  return textLooksLikeAttempt(text) || text.length >= 20;
}

function baseState(now) {
  return {
    runId: randomUUID(),
    turn: 0,
    hints: 0,
    clarificationUsed: false,
    solutionShown: false,
    status: 'active',
    label: null,
    history: [],
    createdAt: now,
    updatedAt: now,
  };
}

const clone = (state) => ({ ...state, history: [...(state.history || [])] });

function ensureExercise(state) {
  if (!state.exercise) {
    state.exercise = ORIGINAL_EXERCISE;
    state.revealPolicy = 'immediate';
    state.attemptEligible = false;
  }
  return state;
}

function record(s, role, content) {
  s.history.push({ role, content: String(content).slice(0, 700) });
  if (s.history.length > 8) s.history = s.history.slice(-8);
}

const canClarify = (s) => !s.clarificationUsed && s.hints === 0 && s.turn === 1;
const hintBudget = (s) => (s.clarificationUsed ? 1 : LIMITS.maxHints);

/** Start a fresh run. Counters and context are all reset by construction. */
export function startRun(exercise = ORIGINAL_EXERCISE, now = Date.now()) {
  const state = baseState(now);
  state.exercise = exercise;
  state.revealPolicy = exercise.revealPolicy;
  state.attemptEligible = false;
  const greeting = greetingMessage(exercise);
  record(state, 'tutor', greeting.content);
  return {
    state,
    messages: [tutor('greeting', greeting.content)],
    summary: null,
  };
}

function concludeCorrect(s, aiResult) {
  s.status = 'completed';
  s.label = s.hints > 0 ? 'Developing' : 'Demonstrated Understanding';

  const reason =
    s.hints > 0
      ? `Reached the correct trace after ${s.hints} hint${s.hints === 1 ? '' : 's'}.`
      : s.clarificationUsed
        ? 'Correct before any hint was given; the clarifying question did not lower the level.'
        : 'Correct on the first attempt, before any hint.';

  s.summary = {
    label: s.label,
    reason,
    evidence: aiResult.evidence || defaultEvidence(s),
    nextStep: aiResult.nextStep || defaultNextStep(s, s.exercise),
    gap: aiResult.misconception || '',
  };

  return [
    tutor('feedback', aiResult.message || 'That trace is correct — boundaries and final index all line up.', {
      tone: 'success',
    }),
  ];
}

function revealRun(s, { bridge, evidence, nextStep, gap, reason, degraded = false } = {}) {
  s.solutionShown = true;
  s.status = 'completed';
  s.label = 'Getting Started';
  s.summary = {
    label: s.label,
    reason: reason || 'The worked solution was shown before the trace was completed independently.',
    evidence: evidence || defaultEvidence(s),
    nextStep: nextStep || defaultNextStep(s, s.exercise),
    gap: gap || '',
  };

  const messages = [
    tutor(
      'feedback',
      bridge ||
        "Good effort — let's close the loop by comparing your trace with the worked solution, step by step.",
      { tone: 'neutral' }
    ),
    tutor('solution', SOLUTION_INTRO, { solution: solutionForClient(s.exercise), degraded }),
  ];

  if (degraded) {
    messages[0] = tutor('notice', FALLBACK_NOTICE, { degraded: true });
    messages.push(
      tutor('feedback', 'Even without the AI tutor, the app can still walk the prescribed flow. Compare your trace with the steps below.', { tone: 'neutral' })
    );
  }

  return messages;
}

function giveHint(s, aiResult) {
  if (s.turn >= LIMITS.maxTurns) {
    return revealRun(s, {
      bridge: aiResult.message,
      evidence: aiResult.evidence,
      nextStep: aiResult.nextStep,
      gap: aiResult.misconception,
      reason: 'The final attempt was not yet a complete trace, so the worked solution was revealed.',
    });
  }

  if (s.hints >= hintBudget(s)) {
    return revealRun(s, {
      bridge: aiResult.message,
      evidence: aiResult.evidence,
      nextStep: aiResult.nextStep,
      gap: aiResult.misconception,
      reason: 'The hint budget for this run was used, so the worked solution was revealed.',
    });
  }

  s.hints += 1;
  return [
    tutor('hint', aiResult.message || scriptedHint(s.hints, s.exercise), {
      hintLevel: s.hints,
      misconception: aiResult.misconception || '',
    }),
  ];
}

function lockedSolution(s, copy) {
  if (s.turn >= LIMITS.maxTurns) {
    return revealRun(s, {
      bridge: copy.solution,
      reason:
        'The final turn asked for the worked solution before a genuine attempt, so the prescribed end-of-run reveal was used.',
    });
  }
  return [tutor('redirect', copy.locked)];
}

function applyAssessment(s, aiResult, replyLanguage = 'English') {
  const copy = localizedRedirects(replyLanguage, s.exercise.target);

  if (aiResult.isSolutionRequest) {
    if (s.revealPolicy === 'guided' && !s.attemptEligible) {
      return lockedSolution(s, copy);
    }
    return revealRun(s, {
      bridge: aiResult.message || copy.solution,
      evidence: aiResult.evidence,
      nextStep: aiResult.nextStep,
      gap: aiResult.misconception,
      reason: 'You asked to see the worked solution.',
    });
  }

  switch (aiResult.assessment) {
    case 'correct':
      return concludeCorrect(s, aiResult);

    case 'clarify':
      if (canClarify(s) && aiResult.hintLevel === 0) {
        s.clarificationUsed = true;
        return [
          tutor('clarification', aiResult.message || copy.empty, {
            clarificationUsed: true,
          }),
        ];
      }
      // Only one clarification is allowed, and never after a hint.
      return giveHint(s, aiResult);

    case 'off_topic':
      return s.turn >= LIMITS.maxTurns
        ? revealRun(s, {
            bridge: copy.offTopic,
            reason: 'The final attempt was off-topic, so the worked solution was revealed.',
          })
        : [tutor('redirect', copy.offTopic)];

    default:
      return giveHint(s, aiResult);
  }
}

function applyFallback(s, error) {
  const degradedMail = { degraded: true, notice: FALLBACK_NOTICE, providerStatus: error?.status || 0 };

  if (s.turn >= LIMITS.maxTurns || s.hints >= hintBudget(s)) {
    return revealRun(s, {
      degraded: true,
      reason: 'The AI provider was unavailable, so the prescribed reveal was completed by the app.',
    });
  }

  s.hints += 1;
  return [
    tutor('notice', FALLBACK_NOTICE, degradedMail),
    tutor('hint', scriptedHint(s.hints, s.exercise), { hintLevel: s.hints, ...degradedMail }),
  ];
}

/**
 * Handle one learner turn. All limits are applied here, after the model answers,
 * so no prompt or injection can move the counters past 3 turns / 2 hints / 1
 * clarification. Guided runs only unlock voluntary reveal after a genuine try.
 */
export async function handleMessage(
  state,
  rawMessage,
  { ai, now = Date.now(), maxLength = 2000, trace, code, replyLanguage = 'English' } = {}
) {
  const s = ensureExercise(clone(state));
  if (s.status !== 'active') throw new RunCompleteError();

  const message = sanitise(rawMessage).slice(0, maxLength);
  const safeTrace = sanitiseTrace(trace);
  const safeCode = sanitiseCode(code);
  const language = clip(replyLanguage, 40) || 'English';
  const copy = localizedRedirects(language, s.exercise.target);
  const hasEvidence = Boolean(message || safeTrace || safeCode);
  s.turn = Math.min(s.turn + 1, LIMITS.maxTurns);
  s.updatedAt = now;

  const structuralAttempt = traceHasAttempt(safeTrace) || codeHasAttempt(safeCode);
  if (structuralAttempt) s.attemptEligible = true;

  const finish = (messages, meta = {}) => {
    for (const m of messages) {
      if (m.kind !== 'notice' && m.kind !== 'solution') record(s, 'tutor', m.content);
    }
    return { state: s, messages, summary: s.summary || null, meta };
  };

  // Deterministic guards that must never reach the model.
  if (!hasEvidence) {
    const messages =
      s.turn >= LIMITS.maxTurns
        ? revealRun(s, {
            bridge: copy.empty,
            reason: 'The final attempt was empty, so the worked solution was revealed.',
          })
        : [tutor('redirect', copy.empty)];
    record(s, 'learner', '(empty message)');
    return finish(messages, { guarded: 'empty' });
  }

  if (message && looksLikeInjection(message)) {
    const messages =
      s.turn >= LIMITS.maxTurns
        ? revealRun(s, {
            bridge: copy.injection,
            reason: 'The final attempt tried to change the tutor’s rules, so the worked solution was revealed instead.',
          })
        : [tutor('redirect', copy.injection)];
    record(s, 'learner', message);
    return finish(messages, { guarded: 'injection' });
  }

  if (message && looksLikeSolutionRequest(message)) {
    record(s, 'learner', message);
    if (s.revealPolicy === 'guided' && !s.attemptEligible) {
      return finish(lockedSolution(s, copy), { guarded: 'reveal_locked' });
    }
    return finish(
      revealRun(s, {
        reason: 'You asked to see the worked solution.',
        bridge: copy.solution,
      }),
      { guarded: 'solution_request' }
    );
  }

  record(s, 'learner', message || '(no written explanation)');

  let aiResult = null;
  let failure = null;
  if (typeof ai !== 'function') {
    failure = new Error('AI provider is not configured');
  } else {
    try {
      aiResult = await ai({
        system: buildSystemPrompt(s.exercise),
        user: buildTurnPrompt(s, message || '(no written explanation)', {
          trace: safeTrace,
          code: safeCode,
          replyLanguage: language,
        }),
      });
    } catch (err) {
      failure = err;
    }
  }

  if (failure || !aiResult) {
    if (!s.attemptEligible && textLooksLikeAttempt(message)) {
      s.attemptEligible = true;
    }
    return finish(applyFallback(s, failure), { degraded: true });
  }

  if (!s.attemptEligible && aiLooksLikeAttempt(message, aiResult)) {
    s.attemptEligible = true;
  }

  return finish(applyAssessment(s, aiResult, language), {
    provider: aiResult.provider || 'gemini',
    model: aiResult.model,
  });
}

/** The explicit "Show Solution" control. Counts as the current learner turn and ends the run. */
export function handleSolution(state, { now = Date.now(), replyLanguage = 'English' } = {}) {
  const s = ensureExercise(clone(state));
  if (s.status !== 'active') throw new RunCompleteError();
  if (s.revealPolicy === 'guided' && !s.attemptEligible) throw new RevealLockedError();

  s.turn = Math.min(s.turn + 1, LIMITS.maxTurns);
  s.updatedAt = now;
  record(s, 'learner', '(pressed Show Solution)');

  const messages = revealRun(s, {
    reason: 'You used the Show Solution control.',
    bridge: localizedRedirects(replyLanguage, s.exercise.target).solution,
  });
  return { state: s, messages, summary: s.summary, meta: { guarded: 'show_solution' } };
}
