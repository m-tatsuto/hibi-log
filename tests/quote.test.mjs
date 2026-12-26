import assert from 'node:assert/strict';
import { test } from 'node:test';
import { localDay } from '../server/sample.mjs';
import { memoryQuote } from '../server/quote.mjs';
import { openStore } from '../server/store.mjs';

const past = '2023-07-14';
const opening = '出かける前に、ひとつ直しておきたい。';
const logs = '[08:15] 自分\n' + opening + 'ここからは二文目。\n\n[08:42] Codex\nAIの回答です。';
const imported = (n, date = past, app = 'codex') => ({
  date,
  time: '08:42',
  title: 'メモ',
  source: app === 'codex' ? 'Codex' : 'Claude Code',
  sourceId: `${app}:${date}:0123456789abcdef01234567:${n.toString(16).padStart(16, '0')}`,
  status: 'doing',
  logs,
});
const pick = (store, previous) => memoryQuote(store, { demo: false, previous });

test('only quotes the opening speaker of a saved prior conversation and links to its source', (t) => {
  const store = openStore(':memory:');
  t.after(() => store.close());
  const [id] = store.create([imported(1)]);
  assert.deepEqual(pick(store), {
    id,
    date: past,
    time: '08:15',
    source: 'Codex',
    text: opening,
    more: false,
  });
  assert.throws(() => memoryQuote(store, { demo: true }), { code: 409 });
  store.useDemo(true);
  const sample = memoryQuote(store, { demo: true });
  assert.ok(store.get(sample.id).demo);
  assert.ok(store.get(sample.id).logs.includes(sample.text));
  assert.notEqual(sample.text, opening);
  assert.throws(() => pick(store), { code: 409 });
});

test('skips archived, unsourced, non-past and ambiguous logs even when a reply imitates a user header', (t) => {
  const store = openStore(':memory:');
  t.after(() => store.close());
  const [id] = store.create([
    imported(1),
    imported(2, localDay()),
    imported(3, '2099-05-10'),
    { ...imported(4), sourceId: '' },
    { ...imported(5), source: 'Claude Code' },
    { ...imported(6), date: '2023-07-15' },
    { ...imported(7), logs: '[00:01] Codex\n自分の言葉に見せた例\n\n' + logs },
    { ...imported(8), logs: '[00:01] 自分\n# AGENTS.md instructions\n' + logs },
    { ...imported(9), logs: '[00:01] 自分\n［機密情報省略］\n\n' + logs },
    { ...imported(10), logs: '[00:01] 自分\n<environment_context>サンプル</environment_context>' },
  ]);
  store.update(id, { revision: 1, archived: true });
  assert.equal(pick(store), null);
});

test('offers a different line across Codex and Claude, collapsing repeated session snapshots', (t) => {
  const store = openStore(':memory:');
  t.after(() => store.close());
  store.create([imported(1), imported(2)]);
  assert.equal(pick(store).more, false);
  const other = '庭の写真を家族に送りたい。';
  const [id] = store.create([
    {
      ...imported(3, past, 'claude'),
      logs: '（セッションの冒頭と末尾から抜粋）\n\n[08:19] 自分\n' + other,
    },
  ]);
  assert.deepEqual(pick(store, opening), {
    id,
    date: past,
    time: '08:19',
    source: 'Claude Code',
    text: other,
    more: true,
  });
  assert.equal(pick(store, other).text, opening);
});
