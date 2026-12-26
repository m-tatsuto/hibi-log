import test from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { mkdtemp, rm } from 'node:fs/promises';
import { openStore } from '../server/store.mjs';
import { sceneFor, cleanPlace, weatherNames } from '../server/place.mjs';
import { asMarkdown, retrieve } from '../server/recall.mjs';
import { start } from '../server/http.mjs';

test('sky overrides change precipitation without changing the season, time of day or terrain', () => {
  const place = cleanPlace({ country: 'JP', region: '47', light: 'night', variant: 3 });
  const date = '2026-05-13';
  const initial = sceneFor(place, date);
  assert(initial.rain);
  assert.equal(initial.weather, 'auto');
  for (const weather of Object.keys(weatherNames)) {
    const spec = sceneFor(place, date, weather);
    for (const key of ['seed', 'scene', 'phase', 'season', 'layout', 'relief', 'light', 'climate'])
      assert.equal(spec[key], initial[key]);
    assert.equal(spec.rain, ['auto', 'rain', 'storm'].includes(weather));
    assert.equal(spec.snow, weather === 'snow');
  }
  assert(sceneFor(cleanPlace({ country: 'JP', region: '01' }), '2026-01-10', 'clear').snow);
  assert.throws(() => sceneFor(place, date, 'toString'));
});

test('older place data, weather-only days, memo updates, reload and removal', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'journal-sky-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const file = join(dir, 'journal.sqlite');
  let store = openStore(file);
  const date = '2026-07-10';
  const home = { slot: 'home', place: { country: 'JP', region: '22' }, demo: true, revision: 0 };
  const onlySky = { ...home, slot: date, place: null, weather: 'storm' };
  for (const weather of [null, 0, {}, 'rain and snow', 'constructor', '__proto__']) {
    assert.throws(() => store.saveLandscape({ ...onlySky, weather }), { code: 400 });
  }
  assert.throws(() => store.saveLandscape({ ...home, weather: 'snow' }), { code: 400 });
  const previous = store.saveLandscape(home);
  const saved = store.saveLandscape(onlySky);
  assert.equal(saved.place, null);
  assert.throws(() => store.saveLandscape(onlySky), { code: 409 });
  const entry = { title: '一枚の絵', time: '12:00', status: 'done', date };
  assert.throws(() => store.create([{ ...entry, weather: '<img>' }]), { code: 400 });
  const [id] = store.create([{ ...entry, weather: 'fog' }]);
  assert.deepEqual(store.landscapes(), {});
  store.close();
  store = openStore(file);
  t.after(() => store.close());
  assert.deepEqual(store.landscapes(true), { home: previous, [date]: saved });
  const record = store.update(id, { revision: 1, bookmarked: true });
  assert.equal(record.weather, 'fog');
  assert.equal(store.list()[0].weather, 'fog');
  assert(!asMarkdown([record]).includes('fog'));
  assert(!JSON.stringify(retrieve('一枚', [record])).includes('fog'));
  assert.equal(store.update(id, { revision: 2, weather: 'auto' }).weather, undefined);
  store.useDemo(true);
  const combined = store.saveLandscape({ ...home, slot: date, revision: 1, weather: 'rain' });
  assert.equal(combined.weather, 'rain');
  assert.equal(combined.place.region, '22');
  assert.deepEqual(store.landscapes()[date], combined);
  const seasonal = store.saveLandscape({ ...onlySky, revision: 2, weather: 'auto' });
  assert.equal(seasonal.weather, 'auto');
  const removed = store.saveLandscape({ ...onlySky, revision: 3, weather: undefined });
  assert.equal(removed.weather, undefined);
  assert.equal(removed.place, null);
});

test('weather transport needs an explicit action and restricts outgoing fields', async (t) => {
  const calls = [];
  const server = await start(0, {
    store: openStore(':memory:'),
    weatherLookup: async (data) => {
      calls.push(data);
      return { cities: [] };
    },
  });
  t.after(() => server.close());
  async function post(data) {
    return fetch('http://127.0.0.1:' + server.address().port + '/api/weather', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Hibi': '1' },
      body: JSON.stringify(data),
    });
  }
  const req = {
    action: 'search',
    country: 'JP',
    query: '神戸市',
    confirm: true,
    demo: true,
    locality: '秘密の場所',
    logs: '秘密のログ',
    date: '2025-12-01',
  };
  for (const bad of [{ demo: false }, { confirm: false }, { confirm: 1 }, { action: 'fetch' }]) {
    assert.equal((await post({ ...req, ...bad })).status, 400);
  }
  assert.deepEqual(calls, []);
  assert.equal((await post(req)).status, 200);
  assert.equal((await post({ ...req, action: 'lookup', id: 'selected' })).status, 200);
  assert.deepEqual(calls, [
    { action: 'search', country: 'JP', query: '神戸市' },
    { action: 'lookup', id: 'selected', date: '2025-12-01' },
  ]);
});
