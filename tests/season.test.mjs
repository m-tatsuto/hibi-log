import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seasonOf } from '../src/season.ts';

test('a journal day follows local calendar seasons, including leap day and the new year', () => {
  const expected = [
    'winter', 'winter', 'spring', 'spring', 'spring', 'summer',
    'summer', 'summer', 'autumn', 'autumn', 'autumn', 'winter',
  ];
  expected.forEach((season, i) => {
    assert.equal(seasonOf(`2024-${String(i + 1).padStart(2, '0')}-01`), season);
  });
  assert.equal(seasonOf('2024-02-29'), 'winter');
  assert.equal(seasonOf('2024-12-31'), 'winter');
});
