import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { openStore } from '../server/store.mjs';
import { examples } from '../server/sample.mjs';
import { retrieve, asMarkdown } from '../server/recall.mjs';
import { start } from '../server/http.mjs';

async function temporary(t) {
  const dir = await mkdtemp(join(tmpdir(), 'hibi-db-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  return join(dir, 'test.sqlite');
}

test('records survive restarts and never merge with the demo or overwrite concurrent edits', async (t) => {
  const file = await temporary(t);
  const store = openStore(file);
  assert.equal(store.isDemo(), true);
  const record = { ...examples()[0], title: '集計を修正', logs: '根拠は検証ログ内に存在', project: '社内' };
  assert.throws(() => store.create([record, { ...record, date: '2026-02-29' }]));
  assert.equal(store.list(false).length, 0);
  const [id] = store.create([record]);
  const before = store.get(id);
  const revised = store.update(id, { revision: before.revision, title: '集計修正済み', bookmarked: true });
  assert.throws(() => store.update(id, { revision: before.revision, logs: '消さない' }), { code: 409 });
  store.close();
  const reopened = openStore(file);
  assert.equal(reopened.isDemo(), false);
  assert.equal(reopened.list(false, false, '検証ログ')[0].id, id);
  assert.equal(reopened.list(false)[0].logs, undefined);
  assert.deepEqual(reopened.get(id), revised);
  assert.equal(revised.logs, record.logs);
  assert.ok(reopened.list(true).every((r) => r.id !== id));
  reopened.close();
});

test('questions use the most relevant notes and retain useful lines even in long logs', () => {
  const rows = examples().slice(0, 5);
  const results = retrieve('週次レポートはどこまで進んだ？次は何が残っている？', rows);
  assert.equal(results.length, 1);
  assert.match(results[0].text, /二重送信/);
  const item = {
    ...rows[1],
    logs: '旧メモ。'.repeat(3000) + '\n処理番号 KIKU123 は再試行済み\n' + '末尾。'.repeat(3000),
  };
  const proof = retrieve('KIKU123は？', [rows[0], item, rows[2]])[0];
  assert.match(proof.text, /再試行済み/);
  assert.ok(proof.text.length <= 700);
  assert.match(asMarkdown([item]), /KIKU123/);
  assert.ok(retrieve('次にすることは？', rows).every((r) => !r.text.includes('・完了）')));
});

test('new replies are separate candidates, fallback preserves sources and other origins cannot read the API', async (t) => {
  const store = openStore(':memory:');
  const a = { ...examples()[0], sourceId: 'codex:2026-01-01:id:one' };
  const b = { ...a, sourceId: 'codex:2026-01-01:id:two', logs: '午後の回答' };
  const [id] = store.create([a, a]);
  assert.equal(store.list().length, 1);
  const server = await start(0, {
    store,
    sessions: async () => [a, b],
    generate: async () => {
      throw new Error('AI未設定');
    },
  });
  t.after(() => server.close());
  const url = 'http://127.0.0.1:' + server.address().port;
  const post = (path, data, headers = {}) =>
    fetch(url + '/api/' + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Hibi': '1', ...headers },
      body: JSON.stringify(data),
    });
  const items = await (await post('preview', { date: a.date, codex: true })).json();
  assert.equal(items.length, 1);
  assert.ok(items[0].continued);
  const reply = await (await post('ask', { ids: [id], question: 'どこまで進んだ？' })).json();
  assert.equal(reply.reason, 'AI未設定');
  assert.equal(reply.evidence[0].id, id);
  assert.equal((await post('state', {}, { origin: 'http://another.localhost' })).status, 403);
  assert.equal((await post('state', {}, { 'X-Hibi': '' })).status, 403);
});

test('local CLI can append, list, find and open a non-sample log', async (t) => {
  const file = await temporary(t);
  function run(args, input = '') {
    const task = spawnSync(process.execPath, ['scripts/journal.mjs', ...args], {
      env: { ...process.env, HIBI_DB: file },
      input,
      encoding: 'utf8',
    });
    assert.equal(task.status, 0, task.stderr);
    return task.stdout;
  }
  const { id } = JSON.parse(run(['add'], JSON.stringify({ title: 'CLIの確認', logs: '発言レコード' })));
  assert.equal(JSON.parse(run(['list'])).length, 1);
  assert.equal(JSON.parse(run(['search', '発言レコード']))[0].id, id);
  assert.match(run(['show', id]), /発言レコード/);
});
