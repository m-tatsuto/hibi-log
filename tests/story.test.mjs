import assert from 'node:assert/strict';
import { test } from 'node:test';
import { start } from '../server/http.mjs';
import { openStore } from '../server/store.mjs';

const session = 'a'.repeat(24);
function entry(date, version, provider = 'codex', key = session) {
  return {
    date,
    time: '09:00',
    title: '改訂 ' + version,
    summary: '要約',
    logs: 'ログ',
    status: 'doing',
    project: '同じプロジェクト',
    sourceId: `${provider}:${date}:${key}:${String(version).padStart(16, '0')}`,
  };
}

test('stories follow only later days from the same imported session, one snapshot per day', (t) => {
  const store = openStore(':memory:');
  t.after(() => store.close());
  for (const provider of ['codex', 'claude']) {
    const [first, last, latest] = store.create([
      entry('2025-12-30', 1, provider),
      { ...entry('2026-02-03', 2, provider), project: '名前を変えたプロジェクト', status: 'done' },
      { ...entry('2026-01-01', 3, provider), time: '15:00' },
      entry('2026-01-01', 4, provider),
      entry('2025-12-30', 5, provider),
      { ...entry('2025-12-30', 6, provider), date: '2026-01-20' },
      entry('2026-02-04', 7, provider, 'b'.repeat(24)),
      entry('2025-12-24', 8, provider),
    ]);
    const start = store.get(first);
    assert.deepEqual(store.later(start), [
      { id: latest, date: '2026-01-01', title: '改訂 3', status: 'doing' },
      { id: last, date: '2026-02-03', title: '改訂 2', status: 'done' },
    ]);
    assert.deepEqual(store.later(store.get(last)), []);
    assert.deepEqual(store.later({ ...start, sourceId: '' }), []);
    assert.deepEqual(store.later({ ...start, sourceId: 'codex:2025-12-30:*:*' }), []);
    store.update(last, { revision: 1, archived: true });
    assert.deepEqual(store.later(start).map((row) => row.id), [latest]);
  }
});

test('story links respect the selected journal and recheck the archive when opened', async (t) => {
  const store = openStore(':memory:');
  const server = await start(0, { store });
  t.after(() => server.close());
  const url = 'http://127.0.0.1:' + server.address().port + '/api/story';
  const post = (id, demo, open = false) => fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Hibi': '1' },
    body: JSON.stringify({ id, demo, open }),
  });
  const demo = store.list().find((r) => r.title === '週次レポートの集計項目を決定');
  const [next] = await (await post(demo.id, true)).json();
  assert.equal(next.title, '週次レポートの自動化');
  const [id] = store.create([entry('2020-09-19', 1, 'codex', '0'.repeat(23) + '1')]);
  assert.equal((await post(demo.id, true)).status, 404);
  assert.equal((await post(next.id, false, true)).status, 404);
  assert.deepEqual(await (await post(id, false)).json(), []);
  assert.equal((await (await post(id, false, true)).json()).logs, 'ログ');
  store.update(id, { revision: 1, archived: true });
  assert.equal((await post(id, false, true)).status, 404);
});
