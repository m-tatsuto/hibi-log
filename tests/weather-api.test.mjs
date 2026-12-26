import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createWeatherLookup } from '../server/weather.mjs';

const city = {
  name: '京都市',
  country_code: 'JP',
  admin1: '京都府',
  admin2: '京都市',
  admin3: '上京区',
  timezone: 'Asia/Tokyo',
  latitude: 35.02107,
  longitude: 135.75385,
};
const japan = { action: 'search', query: '京都市', country: 'JP' };
const fixed = new Date('2026-06-01T15:35:00Z'); // June 2 in Japan, June 1 in Hawaii.
function mock() {
  const requests = [];
  const stub = { time: fixed, results: [city], code: 0, requests };
  stub.lookup = createWeatherLookup({
    now: () => stub.time,
    fetchImpl: async (url, config) => {
      requests.push({ url, config });
      if (stub.fail) throw new Error('Network error at ' + url);
      const date = url.searchParams.get('start_date');
      return Response.json(
        date
          ? { daily: stub.daily ?? { time: [date], weather_code: [stub.code] } }
          : { results: stub.results },
        { status: stub.status ?? 200 },
      );
    },
  });
  return stub;
}

test('two explicit steps send only the typed search and the selected city centre, date and zone', async () => {
  const stub = mock();
  const privateData = {
    locality: '秘密の丘',
    logs: '非公開',
    key: 'private',
    latitude: 0,
    longitude: 0,
    timezone: 'UTC',
  };
  assert.equal(stub.requests.length, 0);
  const { cities } = await stub.lookup({ ...japan, query: ' 京都市 ', ...privateData });
  assert.equal(cities.length, 1);
  const [{ id, label }] = cities;
  assert.equal(label, '日本・京都府・京都市');
  assert.deepEqual(Object.keys(cities[0]).sort(), ['id', 'label']);
  assert.equal(stub.requests.length, 1);
  const date = '2026-06-02';
  assert.deepEqual(await stub.lookup({ action: 'lookup', id, date, ...privateData }), {
    weather: 'clear',
    source: 'forecast',
  });
  assert.equal(stub.requests.length, 2);
  const [geo, weather] = stub.requests;
  for (const { url, config } of stub.requests) {
    assert.equal(config.redirect, 'error');
    assert(config.signal instanceof AbortSignal);
    assert(!config.body);
    assert.equal(url.protocol, 'https:');
  }
  assert.equal(geo.url.host + geo.url.pathname, 'geocoding-api.open-meteo.com/v1/search');
  assert.deepEqual(Object.fromEntries(geo.url.searchParams), {
    name: '京都市',
    language: 'ja',
    countryCode: 'JP',
    count: '10',
  });
  assert.equal(weather.url.host + weather.url.pathname, 'api.open-meteo.com/v1/forecast');
  assert.deepEqual(Object.fromEntries(weather.url.searchParams), {
    latitude: '35.02',
    longitude: '135.75',
    timezone: 'Asia/Tokyo',
    daily: 'weather_code',
    start_date: date,
    end_date: date,
  });
});

test('validates choices, distinguishes same names and rejects forged, expired and evicted handles', async () => {
  const stub = mock();
  for (const query of [
    null,
    '津',
    '',
    '1-2-3',
    '東\n京',
    '渋谷区1丁目',
    '市'.repeat(81),
    {},
    'a@test.invalid',
  ]) {
    await assert.rejects(stub.lookup({ ...japan, query }), /市区町村/);
  }
  await assert.rejects(stub.lookup({ ...japan, country: 'XX' }));
  await assert.rejects(stub.lookup({ action: 'lookup', id: 'injected', date: '2026-05-20' }));
  await assert.rejects(stub.lookup({ action: 'auto' }));
  assert.equal(stub.requests.length, 0);
  stub.results = undefined;
  assert.deepEqual(await stub.lookup(japan), { cities: [] });
  stub.results = [
    null,
    city,
    city,
    { ...city, country_code: 'US' },
    { ...city, latitude: 91 },
    { ...city, longitude: null },
    { ...city, timezone: 'wrong/zone' },
    { ...city, admin1: '別の県' },
  ];
  const { cities } = await stub.lookup(japan);
  assert.deepEqual(
    cities.map((c) => c.label),
    ['日本・京都府・京都市', '日本・別の県・京都市'],
  );
  assert.notEqual(cities[0].id, cities[1].id);
  const request = { action: 'lookup', id: cities[0].id, date: '2026-06-01' };
  stub.time = new Date(fixed.getTime() + 600_000);
  await assert.rejects(stub.lookup(request), /もう一度/);
  stub.time = fixed; // Exercise the size cap independently of the expiry check.
  stub.results = Array.from({ length: 10 }, (_, i) => ({ ...city, name: '候補' + i }));
  for (let i = 0; i < 10; i++) await stub.lookup(japan);
  await assert.rejects(stub.lookup({ ...request, id: cities[1].id }), /もう一度/);
  assert.equal(stub.requests.length, 12);
});

test('uses the selected local calendar and a gap-free switch between recent forecasts and archive', async () => {
  const stub = mock();
  stub.results = [
    city,
    {
      ...city,
      name: 'Honolulu',
      country_code: 'US',
      admin1: 'Hawaii',
      admin2: '',
      admin3: '',
      timezone: 'Pacific/Honolulu',
    },
  ];
  const {
    cities: [jp, us],
  } = await stub.lookup({ action: 'search', query: 'place' });
  assert(!stub.requests[0].url.searchParams.has('countryCode'));
  const get = (id, date) => stub.lookup({ action: 'lookup', id, date });
  for (const date of [undefined, null, '2026-6-1', '2026-02-29', '1939-12-31', '2026-06-02', '2026-06-03']) {
    await assert.rejects(get(us.id, date), /日付/);
  }
  assert.equal(stub.requests.length, 1);
  assert.equal((await get(jp.id, '2026-05-26')).source, 'forecast');
  assert.equal((await get(jp.id, '2026-05-25')).source, 'archive');
  assert.equal(stub.requests.at(-1).url.href.split('?')[0], 'https://archive-api.open-meteo.com/v1/archive');
  assert.equal((await get(us.id, '2026-05-25')).source, 'forecast');
  assert.equal((await get(us.id, '1940-01-01')).source, 'archive');
});

test('maps daily WMO codes without guessing for missing, stale or malformed data', async () => {
  const stub = mock();
  const {
    cities: [{ id }],
  } = await stub.lookup(japan);
  const date = '2026-05-31';
  const get = () => stub.lookup({ action: 'lookup', id, date });
  for (const [code, weather] of [
    [1, 'clear'],
    [2, 'cloudy'],
    [3, 'cloudy'],
    [48, 'fog'],
    [56, 'rain'],
    [65, 'rain'],
    [77, 'snow'],
    [82, 'rain'],
    [85, 'snow'],
    [95, 'storm'],
    [97, 'storm'],
    [99, 'storm'],
  ]) {
    stub.code = code;
    assert.equal((await get()).weather, weather);
  }
  for (const code of [null, undefined, 11, -1, '0', false, {}, 'clear']) {
    stub.code = code;
    await assert.rejects(get(), /見つかりません/);
  }
  for (const daily of [
    {},
    { time: ['2026-06-01'], weather_code: [0] },
    { time: [date], weather_code: [0, 1] },
  ]) {
    stub.daily = daily;
    await assert.rejects(get(), /見つかりません/);
  }
  stub.status = 429;
  await assert.rejects(get(), /Open-Meteo/);
  stub.fail = true;
  await assert.rejects(
    stub.lookup(japan),
    (e) => /Open-Meteo/.test(e.message) && !e.message.includes('https:'),
  );
});
