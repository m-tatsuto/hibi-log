import assert from 'node:assert/strict';
import { test } from 'node:test';
import { countries, regions, sceneFor, cleanPlace, scenes, climates, phases } from '../server/place.mjs';

function view(key, month = 12, options = {}) {
  const [country, region = ''] = key.split('-');
  return sceneFor(
    cleanPlace({ country, region, ...options }),
    '2026-' + String(month).padStart(2, '0') + '-01',
  );
}

test('all 5,319 place choices keep terrain and composition throughout the year', () => {
  let count = 0;
  for (const { code: country } of countries) {
    for (const { code: region } of [{ code: '' }, ...regions(country)]) {
      const place = cleanPlace({ country, region });
      const initial = sceneFor(place, '2026-01-01');
      assert.ok(Object.hasOwn(scenes, initial.scene));
      assert.ok(Object.hasOwn(climates, initial.climate));
      assert.ok(['tropical', 'mild', 'temperate', 'boreal', 'arid', 'polar'].includes(initial.biome));
      assert.ok(['flat', 'hills', 'alpine'].includes(initial.relief));
      assert.equal(initial.layout, 0);
      for (let i = 1; i <= 12; i++) {
        const month = String(i).padStart(2, '0');
        const current = sceneFor(place, '2026-' + month + '-15');
        const label = country + '-' + region + ' ' + month;
        assert.equal(current.month, i, label);
        assert.equal(current.seed, initial.seed, label);
        assert.equal(current.scene, initial.scene, label);
        assert.equal(current.relief, initial.relief, label);
        assert.ok(Object.hasOwn(phases, current.phase), label);
        assert.equal(typeof current.snow, 'boolean', label);
        assert.equal(typeof current.rain, 'boolean', label);
        if (current.snow) {
          assert.ok(current.season !== 'summer' && !current.rain, label);
          assert.ok(!['mild', 'tropical'].includes(current.biome), label);
          // The Ladakh mountain scene is arid and can still have snow.
          if (current.biome === 'arid') assert.equal(country + '-' + region, 'IN-LA', label);
        }
        if (current.rain) {
          assert.ok(current.climate.startsWith('monsoon-'), label);
          assert.equal(current.phase, 'wet', label);
        }
        count++;
      }
    }
  }
  assert.equal(count, 5319 * 12);
});

test('Japanese seasons distinguish the snow belt, Pacific lowlands, dunes and wet periods in Okinawa', () => {
  const snowy = regions('JP')
    .filter(({ code }) => view('JP-' + code, 1).snow)
    .map((r) => r.code);
  assert.deepEqual(snowy, '01 02 03 05 06 07 09 10 15 16 17 18 19 20 21 31'.split(' '));
  assert.equal(view('JP-01', 3).snow, true);
  assert.equal(view('JP-01', 4).snow, false);
  assert.equal(view('JP-25').relief, 'hills');
  assert.equal(view('JP-20').relief, 'alpine');
  assert.equal(view('JP-31').scene, 'desert');
  assert.equal(view('JP-31').biome, 'temperate');
  assert.equal(view('JP-31').relief, 'flat');
  assert.equal(view('JP-47').biome, 'tropical');
  assert.equal(view('JP-47', 7).rain, false);
  assert.equal(view('JP-47', 9).rain, true);
  assert.equal(view('JP-47', 7, { climate: 'monsoon-north' }).rain, true);
});

test('inland locations, oceanic islands, equatorial calendars and local rainfall are independent', () => {
  for (const key of [
    'ES-M',
    'ES-TO',
    'TR-42',
    'AL-01',
    'HR-21',
    'IE-KE',
    'LK-21',
    'PH-IFU',
    'PT-09',
    'UG-102',
  ]) {
    assert.ok(!['coast', 'island', 'lake'].includes(view(key).scene), key);
  }
  assert.equal(view('TR-65').scene, 'lake');
  assert.equal(view('ES-M').scene, 'city');
  assert.equal(view('ES-M', 12, { scene: 'coast' }).scene, 'coast');
  assert.equal(view('NZ-CIT').biome, 'temperate');
  assert.equal(view('MV').relief, 'flat');
  assert.equal(view('FR-TF').season, 'summer');
  assert.equal(view('FR-973').season, 'winter');
  assert.equal(view('SG').rain, false);
  assert.equal(view('BR-AM').season, 'summer');
  assert.equal(view('KE', 4).rain, true);
  assert.equal(view('KE', 8).rain, false);
  assert.equal(view('IN-TN', 11).rain, true);
  assert.equal(view('AU-NT', 10).rain, true);
  assert.equal(view('US-HI').rain, true);
  assert.equal(view('US-HI', 7).rain, false);
  assert.equal(view('US-HI', 7, { climate: 'monsoon-north' }).rain, true);
  assert.equal(view('US-HI').season, 'winter');
});

test('a deliberate layout change is separate from the light or season', () => {
  const options = Array.from({ length: 5 }, (_, variant) => view('JP-25', 1, { variant }));
  assert.deepEqual(
    options.map((v) => v.layout),
    [0, 1, 2, 3, 0],
  );
  assert.equal(new Set(options.map((v) => v.seed)).size, 5);
  assert.equal(view('JP-25', 6, { light: 'night' }).seed, options[0].seed);
  assert.notEqual(view('JP-25', 1, { locality: '岬' }).seed, options[0].seed);
});

test('cities and their surrounding regions can have different default scenes', () => {
  for (const pair of [
    ['UZ-TK', 'UZ'],
    ['EE-784', 'EE'],
    ['AZ-BA', 'AZ'],
    ['CZ-10', 'CZ'],
    ['LT-57', 'LT-58'],
    ['TW-CYI', 'TW-CYQ'],
    ['TW-HSZ', 'TW-HSQ'],
    ['PG-NCD', 'PG'],
  ]) {
    assert.equal(view(pair[0]).scene, 'city', pair[0]);
    assert.notEqual(view(pair[1]).scene, 'city', pair[1]);
  }
});
