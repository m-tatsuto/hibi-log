import test from 'node:test';
import assert from 'node:assert/strict';
import { recordedDates, drawDay } from '../src/remember.ts';

test('one chance per day, including quiet days, skipping cleared, future or archived-only dates', () => {
  const state = {
    entries: [
      { date: '2025-04-04' },
      { date: '2025-04-04' },
      { date: '2025-04-03', archived: true },
      { date: '2025-04-06' },
    ],
    days: {
      '2025-04-05': { title: '桜の下で' },
      '2025-04-02': { note: '風の強い日。' },
      '2025-04-01': { title: '', note: '', revision: 3 },
      '2025-04-07': { note: '未来' },
    },
  };
  const dates = recordedDates(state, '2025-04-05');
  assert.deepEqual(dates, ['2025-04-02', '2025-04-04', '2025-04-05']);
  const seen = new Set();
  const draw = (current) =>
    drawDay(
      dates.filter((d) => d !== current),
      seen,
      () => 0,
    );
  assert.equal(drawDay([], seen), undefined);
  assert.equal(draw(), dates[0]);
  assert.equal(draw(dates[0]), dates[1]);
  assert.equal(draw(dates[1]), dates[2]);
  assert.equal(draw(dates[2]), dates[0]);
});
