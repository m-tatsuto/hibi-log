import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openStore } from '../server/store.mjs';
import { suggestTitle } from '../server/day-title.mjs';

test('names persist without work entries, stay separate by mode and reject stale edits', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'hibi-title-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const file = join(dir, 'test.sqlite');
  let store = openStore(file);
  const date = '2024-02-29';
  const input = { demo: true, date, title: '春を待つ日', revision: 0 };
  store.saveDay(input);
  store.close();
  store = openStore(file);
  t.after(() => store.close());
  assert.equal(store.days()[date].title, input.title);
  assert.throws(() => store.saveDay(input), { code: 409 });
  store.useDemo(false);
  assert.deepEqual(store.days(), {});
  assert.throws(() => store.saveDay({ ...input, revision: 1 }), { code: 409 });
  const myPage = { ...input, demo: false };
  assert.throws(() => store.saveDay({ ...myPage, date: '2024-02-30' }), { code: 400 });
  for (const title of ['a'.repeat(61), 'x\ny', 10]) {
    assert.throws(() => store.saveDay({ ...myPage, title }), { code: 400 });
  }
  store.saveDay(myPage);
  store.saveDay({ ...myPage, revision: 1, title: ' ' });
  assert.equal(store.days()[date].title, '');
  assert.throws(() => store.saveDay(myPage), { code: 409 });
  assert.equal(store.days(true)[date].title, input.title);
});

test('suggestion uses only a spread of visible work and never sends logs', async () => {
  const records = Array.from({ length: 11 }, (_, i) => ({
    time: '10:30',
    title: '歩み' + i,
    summary: '試してみた',
    status: 'doing',
    logs: 'private',
    archived: i === 0,
  }));
  const result = await suggestTitle(records, async (_, evidence) => {
    assert.equal(evidence.length, 5);
    assert.match(evidence[0].text, /歩み10/);
    assert.match(evidence.at(-1).text, /歩み1 /);
    assert.doesNotMatch(JSON.stringify(evidence), /歩み0|private/);
    return { answer: '「いくつもの試みの日」 [1] [2]' };
  });
  assert.equal(result.title, 'いくつもの試みの日');
  assert.ok((await suggestTitle([records[0]], assert.fail)).reason);
});
