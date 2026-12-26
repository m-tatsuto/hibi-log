import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openStore } from '../server/store.mjs';
import { cleanPlace, sceneFor, placeLabel } from '../server/place.mjs';
import { retrieve, asMarkdown } from '../server/recall.mjs';

test('local calendar, stable place variations and explicit overrides', () => {
  const scene = (country, month, extra = {}) =>
    sceneFor(cleanPlace({ country, ...extra }), '2026-' + month + '-14');
  assert.equal(scene('AU', '12').phase, 'summer');
  assert.equal(scene('NZ', '03').phase, 'autumn');
  assert.equal(scene('JP', '12').phase, 'winter');
  assert.equal(scene('JP', '05', { region: '47' }).phase, 'wet');
  assert.equal(scene('JP', '11', { region: '47' }).phase, 'dry');
  assert.equal(scene('AU', '12', { climate: 'north' }).phase, 'winter');
  assert.equal(scene('JP', '12', { scene: 'lake' }).scene, 'lake');
  assert.notEqual(scene('JP', '12', { variant: 2 }).seed, scene('JP', '12').seed);
  assert.notEqual(scene('JP', '12', { locality: '丘' }).seed, scene('JP', '12').seed);
  assert.equal(scene('JP', '12').seed, scene('JP', '12').seed);
  assert.equal(placeLabel(cleanPlace({ country: 'JP', region: '13' })), '日本・東京都');
});

test('new table, edits, day vs home, separate modes and no exposure in question/export', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'hibi-place-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const file = join(dir, 'journal.sqlite');
  let store = openStore(file);
  const date = '2026-07-04';
  const place = { country: 'JP', region: '13', locality: '内緒の喫茶店' };
  const demo = { slot: 'home', revision: 0, place, demo: true };
  store.saveLandscape(demo);
  assert.throws(() => store.saveLandscape(demo), { code: 409 });
  for (const bad of [
    { country: 'XX' },
    { country: 'JP', region: 'XX' },
    { ...place, climate: 'toString' },
    { ...place, variant: -1 },
    { ...place, light: 42 },
  ])
    assert.throws(() => store.saveLandscape({ ...demo, slot: date, place: bad }), { code: 400 });
  assert.throws(() => store.saveLandscape({ ...demo, slot: '2024-20-01' }), { code: 400 });
  const [id] = store.create([{ title: '本を読む', time: '13:00', status: 'done', date, place }]);
  assert.throws(() => store.saveLandscape({ ...demo, revision: 1 }), { code: 409 });
  assert.deepEqual(store.landscapes(), {});
  store.saveLandscape({ ...demo, demo: false, slot: date, place: { country: 'AU' } });
  store.close();
  store = openStore(file);
  t.after(() => store.close());
  assert.equal(store.landscapes()[date].place.country, 'AU');
  assert.equal(store.landscapes(true).home.place.locality, place.locality);
  const record = store.get(id);
  assert.equal(record.place.locality, place.locality);
  assert.ok(!asMarkdown([record]).includes(place.locality));
  assert.ok(!JSON.stringify(retrieve('どこ', [record])).includes(place.locality));
  assert.equal(store.update(id, { revision: 1, bookmarked: true }).place.country, 'JP');
  assert.equal(store.update(id, { revision: 2, place: null }).place, undefined);
  store.saveLandscape({ demo: false, slot: date, revision: 1, place: null });
  assert.equal(store.landscapes()[date].place, null);
});
