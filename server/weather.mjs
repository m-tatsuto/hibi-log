import { randomUUID } from 'node:crypto';
import { countries } from './atlas.mjs';

const names = new Map(countries.map(({ code, name }) => [code, name]));
const lifetime = 10 * 60_000;
const day = 86_400_000;

// Open-Meteo's daily weather_code is the most severe condition that day.
// Numeric codes only: null (missing) must never turn into 0 (clear).
const codes = new Map();
for (const [sky, values] of Object.entries({
  clear: [0, 1],
  cloudy: [2, 3],
  fog: [45, 48],
  rain: [51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82],
  snow: [71, 73, 75, 77, 85, 86],
  storm: [95, 96, 97, 99],
})) {
  for (const code of values) codes.set(code, sky);
}

async function request(fetchImpl, endpoint, params) {
  const url = new URL(endpoint);
  url.search = new URLSearchParams(params);
  try {
    const response = await fetchImpl(url, { redirect: 'error', signal: AbortSignal.timeout(10_000) });
    if (response.ok) {
      const data = await response.json();
      if (data && !data.error && typeof data === 'object' && !Array.isArray(data)) return data;
    }
  } catch {
    // Fetch errors can contain the requested URL, including the search term.
  }
  throw new Error('Open-Meteoに接続できません。時間をおいて試すか、天気を手で選んでください。');
}

function localDate(timezone, now) {
  if (typeof timezone !== 'string' || timezone.length > 80) return;
  try {
    return new Intl.DateTimeFormat('sv-SE', { timeZone: timezone }).format(now);
  } catch {
    return;
  }
}

function cityName(item, country) {
  if (!item || (country && item.country_code !== country) || !names.has(item.country_code)) return;
  const { name, admin1, admin2, admin3, admin4, latitude, longitude } = item;
  if (
    !Number.isFinite(latitude) ||
    Math.abs(latitude) > 90 ||
    !Number.isFinite(longitude) ||
    Math.abs(longitude) > 180
  )
    return;
  const valid = (s) => typeof s === 'string' && s.trim() && s.length <= 120 && !/[\p{Cc}\p{Cf}]/u.test(s);
  if (!valid(name)) return;
  // A city centre may also fall inside a ward. Stop at the requested city
  // rather than presenting it as a search result for the ward alone.
  const parts = new Set([names.get(item.country_code)]);
  for (const part of [admin1, admin2, admin3, admin4, name]) {
    if (!valid(part)) continue;
    parts.add(part.trim());
    if (part.trim() === name.trim()) break;
  }
  return [...parts].join('・');
}

export function createWeatherLookup({ fetchImpl = fetch, now = () => new Date() } = {}) {
  // Keep city centres in this process briefly. No GPS, journal or saved place
  // is needed. Only the random handle and a human-readable choice go to the UI.
  const cities = new Map();
  function forget(id) {
    clearTimeout(cities.get(id)?.timer);
    cities.delete(id);
  }
  async function search({ query, country = '' }) {
    const name = typeof query === 'string' ? query.trim() : '';
    if (
      name.length < 2 ||
      name.length > 80 ||
      !/^[\p{L}\p{M} ,’'.・-]+$/u.test(name) ||
      !/\p{L}/u.test(name) ||
      (country !== '' && !names.has(country))
    ) {
      throw new Error('市区町村名を2〜80文字で入力してください。番地や郵便番号は不要です。');
    }
    const data = await request(fetchImpl, 'https://geocoding-api.open-meteo.com/v1/search', {
      name,
      language: 'ja',
      count: 10,
      ...(country ? { countryCode: country } : {}),
    });
    // Open-Meteo omits "results" for searches with no matches.
    if (data.results === undefined) return { cities: [] };
    if (!Array.isArray(data.results)) throw new Error('市区町村の候補を取得できませんでした。');
    const options = [];
    for (const item of data.results.slice(0, 10)) {
      const label = cityName(item, country);
      if (!label || !localDate(item.timezone, now()) || options.some((o) => o.label === label)) continue;
      const id = randomUUID();
      if (cities.size >= 100) forget(cities.keys().next().value);
      cities.set(id, {
        latitude: item.latitude.toFixed(2),
        longitude: item.longitude.toFixed(2),
        timezone: item.timezone,
        expires: now().getTime() + lifetime,
        timer: setTimeout(() => forget(id), lifetime).unref(),
      });
      options.push({ id, label });
    }
    return { cities: options };
  }

  async function lookup({ id, date }) {
    const city = cities.get(id);
    const instant = now();
    if (!city || city.expires <= instant.getTime()) {
      if (city) forget(id);
      throw new Error('もう一度、市区町村を検索してください。');
    }
    const { latitude, longitude, timezone } = city;
    const today = localDate(timezone, instant);
    if (
      typeof date !== 'string' ||
      !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      !Number.isFinite(Date.parse(date)) ||
      new Date(date).toISOString().slice(0, 10) !== date ||
      date < '1940-01-01' ||
      date > today
    ) {
      throw new Error('1940年1月1日から現地の今日までの日付を選んでください。');
    }
    // Compare calendar days, not elapsed hours across a DST boundary.
    const recent = Date.parse(today) - Date.parse(date) <= 7 * day;
    const endpoint = recent
      ? 'https://api.open-meteo.com/v1/forecast'
      : 'https://archive-api.open-meteo.com/v1/archive';
    const { daily } = await request(fetchImpl, endpoint, {
      latitude,
      longitude,
      timezone,
      daily: 'weather_code',
      start_date: date,
      end_date: date,
    });
    if (
      !Array.isArray(daily?.time) ||
      daily.time.length !== 1 ||
      daily.time[0] !== date ||
      !Array.isArray(daily.weather_code) ||
      daily.weather_code.length !== 1 ||
      !codes.has(daily.weather_code[0])
    ) {
      throw new Error('この日の天気が見つかりません。天気を手で選んでください。');
    }
    return { weather: codes.get(daily.weather_code[0]), source: recent ? 'forecast' : 'archive' };
  }

  return async (data) => {
    if (data?.action === 'search') return search(data);
    if (data?.action === 'lookup') return lookup(data);
    throw new Error('天気の取得方法を確認してください。');
  };
}
