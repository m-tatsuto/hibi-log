import test from 'node:test';
import assert from 'node:assert/strict';
import { chapterDays } from '../src/chapters.ts';
import { seasonOf } from '../src/season.ts';
import { afterword } from '../server/afterword.mjs';
import { openStore } from '../server/store.mjs';

test('chapters keep notes, respect bookmarks and show blank seasons with no invented work', () => {
  const dates = ['2023-05-01', '2024-02-14', '2024-04-01', '2024-04-25', '2024-12-01'];
  const state = {
    days: { '2024-04-01': { note: '雨の音。' } },
    entries: [
      { date: dates[4], title: 'archived', archived: true, bookmarked: true },
      { date: dates[4], title: 'newer' },
      { date: dates[4], title: 'chosen', bookmarked: true },
      { date: dates[3], title: 'spring', bookmarked: true },
    ],
  };
  const [spring, summer, autumn, winter] = chapterDays(dates, '2024', state, seasonOf);
  assert.deepEqual(spring.options, dates.slice(2, 4));
  assert.equal(spring.selected, dates[2]);
  assert.equal(summer.selected, '');
  assert.equal(autumn.selected, '');
  assert.deepEqual(winter.options, [dates[1], dates[4]]);
  assert.equal(winter.work.get(winter.selected).title, 'chosen');
});

test('afterword uses the visible work in chronological order without personal notes or logs', async (t) => {
  const store = openStore(':memory:');
  t.after(() => store.close());
  const sample = store.list()[0];
  const input = { time: '12:00', title: '散歩', summary: '道を探した', status: 'waiting', logs: 'private' };
  const ids = store.create(['2024-12-01', '2024-03-01'].map((date) => ({ ...input, date })));
  const data = { demo: false, ids, year: '2024' };
  const answer = await afterword(store, data, async (_, evidence) => {
    assert.match(evidence[0].text, /^2024-03-01 散歩 保留/);
    assert.doesNotMatch(JSON.stringify(evidence), /private/);
    return { answer: '春から冬までの記録。 [1] [2]' };
  });
  assert.equal(answer.text, '春から冬までの記録。');
  for (const patch of [
    { demo: true },
    { year: '2023' },
    { ids: [sample.id] },
    { ids: [] },
    { ids: [ids[0], ids[0]] },
  ]) {
    await assert.rejects(afterword(store, { ...data, ...patch }, assert.fail), {
      name: 'Error',
      code: patch.ids?.length === 0 || patch.ids?.length === 2 ? 400 : 409,
    });
  }
  store.update(ids[0], { revision: 1, archived: true });
  await assert.rejects(afterword(store, data, assert.fail), { code: 409 });
});
