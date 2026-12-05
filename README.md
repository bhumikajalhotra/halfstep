# Halfstep — a little closer with every step

**Live demo:** [https://halfstep-web.vercel.app](https://halfstep-web.vercel.app)

Three routes, one learning companion for **Binary Search**:

- **`/`** — a split hero, a keyboard-operable three-stop “Slide to split” demo, and
  **Start Practice** / **Continue Practice**.
- **`/topics`** — choose one of four generated topics, the original challenge preset, or a
  custom sorted array + target + question wording.
- **`/practice`** — the active question: prose, live structured trace, optional code,
  a persistent trace inspector, compare attempts, and a review summary. Refresh restores
  the exact question, draft, history and counters.
  **`/practice?demo=1`** adds a presentation-only “Load demo input” picker built from the
  active question; it never submits, calls the model, or consumes a turn.

Generated and custom questions use **Guided Practice**: the worked solution is locked until a
genuine attempt. The original challenge keeps the brief’s immediate reveal. No login, profile,
or archive.

## Submission notes

**Chosen vertical:** *Teach, Don’t Tell* — a Socratic AI learning companion for the official
Binary Search Concept Card.

**Approach and logic:** The Concept Card defines the topic; each run carries its own verified
exercise. A deterministic server-side Binary Search solver records the initial bounds, every
midpoint and inspected value, comparison, boundary update, final index/absence and inspection
count. Generators validate each question against its topic before it is served — for example,
“Boundary updates” requires at least one low and one high move in the actual trace. Gemini
assesses the learner’s prose, structured trace rows, and optional code, and returns strict JSON.
The Express application — not the model — enforces three learner turns, two progressive hints,
one neutral clarification, the reveal policy, and the final understanding labels.

**How it works:** `/` introduces the exercise. `/topics` offers Midpoint & rounding, Boundary
updates, First & last positions, Missing targets, the original challenge, and custom input.
Generating a question signs its ID, topic, prompt, array, target, reveal policy and attempt
eligibility into the run token. The same exercise drives the header, Concept Card example, AI
assessment, hints, fallback copy, trace board, demo inputs, replay and summary. The learner can
submit prose, editable trace rows, and/or code as one turn. Attempts are frozen for comparison
and the run resumes from `sessionStorage`. Code conversion is a separate translation endpoint.

**Reveal policy:** original-preset runs are `immediate`. Generated and custom runs are `guided`:
Show Solution is locked, typed solution requests before an attempt receive a neutral redirect
and consume a turn, and a genuine partial/incorrect explanation, filled trace row, or attempted
code unlocks voluntary reveal. Hint requests, “I don’t know”, blank templates and repeated
answer requests do not unlock it. Automatic end-of-run reveals still follow the three-turn and
two-hint rules.

**Assumptions:** no accounts or personal data; resume is per browser tab; code is never executed;
the free provider tier may rate-limit, in which case a clearly labelled scripted fallback keeps
the flow usable; array values, formulas and identifiers remain unchanged across languages, while
the official labels stay English.

**Verification:** `cd backend && npm test` (63 tests) plus browser checks of generated topics,
custom validation, guided button/typed-request locks, retry/new-question/change-topic, refresh,
the original preset’s immediate reveal, dynamic demo inputs, absent-target replay, and
1440 × 900 / 390 px layouts.

---

## The flow

The official limits are enforced in application code: **3 learner turns, 2 progressive
hints, 1 neutral clarification**, a single authorised solution reveal, and no turns after
the third.

| Event | Result |
| --- | --- |
| Correct first attempt | Review immediately; Revise and Replay are **Skipped** |
| Hint or clarification | Revise current, hint targets the specific gap |
| Correct revision | Review; Replay is **Skipped** |
| Final unsuccessful turn / Show Solution | Worked trace opens; Review becomes available |
| Empty, off-topic, injection | Redirect; consumes a turn, never a hint |

The stage navigator and the turn/hint counters are separate. Stage clicks only scroll or
focus the editor — they never submit, spend a turn, or change the outcome.

## Dynamic questions

- The solver is deterministic and independent of the model: `[2, 5, 9, 14]` target `14`
  inspects midpoints `1 → 2 → 3` and finds index `3` after three inspections; target `7`
  inspects `1 → 2` and ends absent after two.
- Arrays may be empty, single-element, generated, or up to 12 custom values. The board,
  replay and trace editor size themselves from the active array.
- Demo inputs are generated on demand from the active exercise, so Partial/Complete/Linear
  scenarios always match the question on screen. Scenario labels never enter the AI request.
- Review exposes **Retry this question**, **New question in this topic**, and **Change topic**.
  Retries keep the question and reset counters/eligibility; new questions avoid the recent
  signature and reset everything.

## Live trace

- The learner answers in prose, structured iterations, or both.
- `Insert trace template` opens one blank iteration, locally.
- Iterations hold `low`, `high`, `mid`, `inspected value`, and a decision
  (`new low`, `new high`, `target found`). Add, select, and remove iterations; record
  the final index and elements inspected once per attempt.
- Typing an in-range midpoint moves the orange **Your midpoint** pointer immediately.
  Valid bounds draw a bracket across the entered range. Nothing is inferred or corrected.
- Missing fields render as `—`; incorrect values stay in the trace and reach the tutor.
- Each submission freezes a snapshot. Editing the next draft never changes earlier attempts.

## Compare attempts

Once two attempts exist, **Compare attempts** shows the most recent pair: original-language
quotes, changed trace fields such as `new low — → 5`, and a note that the current draft is
excluded. Free-text-only attempts fall back to a side-by-side view.

## Review and replay

- Review keeps the final submitted trace visible next to the required understanding label,
  one evidence-based explanation, and one personalized next step.
- If the solution was revealed, **Your trace / Worked trace** switches the inspector.
- The worked trace replays the official sequence (`4 → 6 → 5`) with Back/Next: the comparison
  is shown before the discarded half fades. Reduced motion skips the animation.
- The next-step action is wired: **Replay this comparison** jumps to the relevant step,
  **Practise with a fresh run** starts a clean run, and **Open the absent-target rule** opens
  the Concept Card at the `low > high` rule.

## Continue Practice

The run token, transcript, snapshots, draft, trace, selected iteration, code, and language
preference are kept in `sessionStorage` for this tab. After a refresh, `/api/run/state`
reconciles the counters with the signed run state; no message is re-sent. Home shows
**Continue Practice** only while the run is unfinished. **Start New Run** clears the run,
draft, code, history, and replay position while keeping the reply language.

## Reply languages

`Reply language` sits in the practice header — searchable, with native names:
**Auto**, English, हिन्दी, ಕನ್ನಡ, தமிழ், తెలుగు, मराठी, বাংলা, اردو, Hinglish, and Other… .

- Auto follows the script of the latest written explanation, reuses the last established
  language for code-only or ambiguous input, then falls back to the browser, then English.
- The choice is stored in `localStorage` and survives new runs.
- Removing language changes only the next reply: drafts, code, trace, history, and counters
  are untouched.
- Array values, indices, formulas, and code identifiers stay unchanged; the official
  understanding labels stay English. Generated text uses `dir="auto"`.

## Optional code

`+ Add code` opens a syntax-highlighted editor (C++, Python, Java, JavaScript).

- `Convert to…` calls the server-side translator. The preview offers Copy and
  **Use this version**; the pre-conversion code remains recoverable via **Restore original**.
- The translator is deliberately limited to code: it preserves the learner’s loop,
  comparisons, boundary updates, return behaviour, and mistakes. A linear scan stays a
  linear scan. It cannot supply hints or solve the exercise.
- Conversion never executes code and consumes no turn.
- Submitting sends prose, trace rows, and code as one learner turn. The tutor assesses the
  reasoning; a generic implementation alone does not demonstrate the required trace.

---

## Architecture

```
frontend/  React 18 + Vite + TypeScript + Tailwind
  pages/Landing.tsx        split hero, pebble rail, range slider
  pages/Practice.tsx       run state, resume, submission, stages
  components/TracePanel    live trace, worked trace, review toggle
  components/CompareAttempts, CodeLab, LanguagePicker, StageNav, Pebble
  lib/                     trace helpers, language resolution, session, router

backend/   Node + Express (serverless-ready)
  prompts.js               fixed concept card + rubric + structured schema
  flow.js                  server-enforced turn/hint/clarification limits
  languages.js             reply-language instructions + guard copy
  converter.js             code-only translation prompt
  gemini.js                key/model rotation with cooldowns
  state.js                 HMAC-signed stateless run state
```

The model proposes assessments and prose; the application enforces limits, labels, reveals,
and history. Run state is signed, so counters cannot be edited in devtools.

### API

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/concept-card` | Concept Card + practice data |
| GET | `/api/health` | Status/model |
| POST | `/api/run` | New run |
| POST | `/api/run/message` | `{ token, message, trace, code, replyLanguage }` |
| POST | `/api/run/solution` | Explicit reveal |
| POST | `/api/run/state` | Reconcile a restored run |
| POST | `/api/convert` | Translate code only |

## Local development

```bash
cd backend
npm install
cp .env.example .env        # add GEMINI_API_KEY
npm run dev                 # http://localhost:8787

cd frontend
npm install
npm run dev                 # http://localhost:5173
```

or `./start.sh` from the repository root. Full setup, env vars, and deployment:
see the sections below.

### Environment

```dotenv
GEMINI_API_KEY=...
GEMINI_API_KEYS=...         # optional extra keys, rotated on 429
GEMINI_MODEL=gemini-3.5-flash
GEMINI_FALLBACK_MODELS=gemini-3.7-flash,gemini-3.8-flash,gemini-3.6-flash,gemini-3.1-flash-lite
STATE_SECRET=long-random-string
ALLOWED_ORIGINS=http://localhost:5173
```

## Tests

```bash
cd backend && npm test
```

63 tests cover the solver’s concrete cases, topic constraints across generated questions,
custom validation, retry/reveal policy, guided button and typed-request guards, multilingual
solution requests, hint/clarification caps, trace-only and code-only turns, reply-language
plumbing, token tampering/expiry, provider failure, API validation, and the converter contract.

## Deploy free (Vercel)

```bash
cd backend && npx vercel --prod     # root: backend
cd frontend && npx vercel --prod    # root: frontend
```

Backend env as above; frontend `VITE_API_URL=https://<backend>.vercel.app`.
`frontend/vercel.json` rewrites routes to `index.html`, so `/topics` and `/practice` work on refresh.

## Design

Warm ivory `#F8F3E7`, deep pine `#123E36`, muted sage `#DEE7D8`, soft orange `#FFAF78`.
Instrument Serif for display, Geist for controls and body, IBM Plex Mono for trace data.
The jade pebble is one inline SVG reused in the header, hero, and tutor replies. Light is the
default; a stored dark preference is honoured.

## Known limitations

- Code conversion is translation only; nothing is compiled or executed.
- Resume is per browser tab (`sessionStorage`), not a cross-device account.
- Free-tier provider quotas can rate-limit bursts; the app rotates models/keys and shows a
  labelled scripted fallback if the provider is unavailable.
- The converter and tutor share the same provider quota.
