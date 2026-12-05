import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';

const aiOk = async () => ({
  assessment: 'correct',
  isSolutionRequest: false,
  misconception: '',
  message: 'That trace is correct.',
  hintLevel: 0,
  evidence: 'Complete trace.',
  nextStep: 'Try an absent target.',
  provider: 'stub',
});

async function withServer(ai, fn, convert) {
  const app = createApp(convert ? { ai, convert } : { ai });
  const server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}`;
  try {
    await fn(base);
  } finally {
    server.close();
  }
}

const post = (base, path, body) =>
  fetch(`${base}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

test('health and concept card are public and contain no secret', async () => {
  process.env.GEMINI_API_KEY = 'AIzaTEST_SECRET_VALUE';
  await withServer(aiOk, async (base) => {
    const health = await (await fetch(`${base}/api/health`)).json();
    assert.equal(health.ok, true);
    assert.equal(health.aiConfigured, true);

    const cardRes = await fetch(`${base}/api/concept-card`);
    const raw = await cardRes.text();
    assert.equal(cardRes.status, 200);
    assert.doesNotMatch(raw, /AIzaTEST_SECRET_VALUE/);
    assert.doesNotMatch(raw, /system prompt/i);
    const card = JSON.parse(raw);
    assert.equal(card.practice.target, 31);
    assert.equal(card.practice.array.length, 9);
  });
});

test('full happy path over HTTP: run → message → summary', async () => {
  await withServer(aiOk, async (base) => {
    const created = await (await post(base, '/api/run', {})).json();
    assert.ok(created.token);
    assert.equal(created.state.turn, 0);
    assert.equal(created.messages[0].kind, 'greeting');

    const res = await post(base, '/api/run/message', {
      token: created.token,
      message: 'low = 0, high = 8, mid = 4 ... found at index 5',
    });
    const body = await res.json();
    assert.equal(res.status, 200);
    assert.equal(body.state.label, 'Demonstrated Understanding');
    assert.equal(body.state.status, 'completed');
    assert.ok(body.token);
  });
});

test('rejects an invalid or tampered token', async () => {
  await withServer(aiOk, async (base) => {
    const res = await post(base, '/api/run/message', { token: 'forged.token', message: 'hi' });
    assert.equal(res.status, 401);
    const body = await res.json();
    assert.equal(body.error, 'invalid_run');
  });
});

test('provider failure returns a labelled fallback, not a 500', async () => {
  await withServer(
    async () => {
      throw new Error('upstream exploded');
    },
    async (base) => {
      const created = await (await post(base, '/api/run', {})).json();
      const res = await post(base, '/api/run/message', { token: created.token, message: 'my attempt' });
      assert.equal(res.status, 200);
      const body = await res.json();
      assert.equal(body.meta.degraded, true);
      assert.ok(body.messages.some((m) => m.kind === 'notice'));
    }
  );
});

test('rejects non-text messages and malformed JSON', async () => {
  await withServer(aiOk, async (base) => {
    const created = await (await post(base, '/api/run', {})).json();
    const res = await post(base, '/api/run/message', { token: created.token, message: 42 });
    assert.equal(res.status, 400);

    const bad = await fetch(`${base}/api/run/message`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{"token":',
    });
    assert.equal(bad.status, 400);
  });
});

test('cannot continue a completed run', async () => {
  await withServer(aiOk, async (base) => {
    const created = await (await post(base, '/api/run', {})).json();
    const solved = await post(base, '/api/run/solution', { token: created.token });
    const solvedBody = await solved.json();
    assert.equal(solvedBody.state.status, 'completed');

    const again = await post(base, '/api/run/message', { token: solvedBody.token, message: 'hello' });
    assert.equal(again.status, 409);
  });
});

test('unknown route returns JSON 404', async () => {
  await withServer(aiOk, async (base) => {
    const res = await fetch(`${base}/api/nope`);
    assert.equal(res.status, 404);
    const body = await res.json();
    assert.equal(body.error, 'not_found');
  });
});

test('run state endpoint returns authoritative public state', async () => {
  await withServer(aiOk, async (base) => {
    const created = await (await post(base, '/api/run', {})).json();
    const res = await post(base, '/api/run/state', { token: created.token });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.state.turn, 0);
    assert.equal(body.state.status, 'active');
    assert.equal(body.token, undefined);
  });
});

test('converter validates input and returns only translated code', async () => {
  await withServer(
    aiOk,
    async (base) => {
      const empty = await post(base, '/api/convert', { code: '   ', from: 'cpp', to: 'python' });
      assert.equal(empty.status, 400);

      const same = await post(base, '/api/convert', { code: 'int x;', from: 'cpp', to: 'cpp' });
      assert.equal(same.status, 400);

      const ok = await post(base, '/api/convert', {
        code: 'for (int i=0;i<n;i++) {}',
        from: 'cpp',
        to: 'python',
      });
      assert.equal(ok.status, 200);
      const body = await ok.json();
      assert.equal(body.code, 'for i in range(n):\n    pass');
      assert.equal(body.message, undefined);
    },
    async () => ({ code: 'for i in range(n):\n    pass' })
  );
});
