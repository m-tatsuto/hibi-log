import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openStore } from '../server/store.mjs';
import { asMarkdown } from '../server/recall.mjs';

test('notes are optional and can be exported without work or shared AI context', (t) => {
  const store = openStore(':memory:');
  t.after(() => store.close());
  const date = '2024-02-29';
  const item = { date, demo: true, title: '', revision: 0 };
  for (const note of ['長'.repeat(201), '二\n行', null]) {
    assert.throws(() => store.saveDay({ ...item, note }), { code: 400 });
  }
  const note = '歩くのが気持ちよかった。';
  store.saveDay({ ...item, note });
  assert.match(asMarkdown([], '', store.days()), /2024-02-29\n\n歩くのが気持ちよかった。/);
  assert.ok(!asMarkdown(store.list()).includes(note));
  store.saveDay({ ...item, title: '散歩', revision: 1 });
  assert.equal(store.days()[date].note, note);
  store.saveDay({ ...item, note: '', revision: 2 });
  assert.ok(!asMarkdown([], '', store.days()).includes(date));
});
