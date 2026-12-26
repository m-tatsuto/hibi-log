import { useRef, useState } from 'react';
import { api, dateLabel } from './common';
import { countries, weatherNames, type Weather } from '../server/place.mjs';

type City = { id: string; label: string };
type Suggestion = { weather: Exclude<Weather, 'auto'>; source: 'forecast' | 'archive' };

// There is no automatic search. Mount a fresh lookup whenever the date or
// selected region changes. A delayed result can never update the diary.
export function WeatherLookup({
  date,
  country,
  demo,
  choose,
}: {
  date: string;
  country?: string;
  demo: boolean;
  choose: (value: Weather) => void;
}) {
  const details = useRef<HTMLDetailsElement>(null);
  const [query, setQuery] = useState('');
  const [cities, setCities] = useState<City[]>([]);
  const [id, pick] = useState('');
  const [result, setResult] = useState<Suggestion | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const countryName = countries.find((row) => row.code === country)?.name;
  async function search() {
    setBusy(true);
    setMessage('');
    setCities([]);
    setResult(null);
    pick('');
    try {
      const response = await api<{ cities: City[] }>('weather', {
        action: 'search',
        query,
        country,
        demo,
        confirm: true,
      });
      setCities(response.cities);
      if (response.cities.length === 1) pick(response.cities[0].id);
      if (!response.cities.length)
        setMessage('候補が見つかりません。地名の表記や選んだ国を変えてお試しください。');
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function lookUp() {
    setBusy(true);
    setMessage('');
    setResult(null);
    try {
      setResult(await api<Suggestion>('weather', { action: 'lookup', id, date, demo, confirm: true }));
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <details ref={details} className="sky-lookup">
      <summary>市区町村から天気を調べる</summary>
      <div>
        <p className="hint">
          検索すると市区町村名{countryName && 'と国・地域（' + countryName + '）'}
          を、天気を調べると候補の概略座標・タイムゾーン・日付をOpen-Meteoに送ります。場所の呼び名や日記は送りません。
        </p>
        <div className="sky-row">
          <input
            aria-label="天気を調べる市区町村"
            placeholder="市区町村名のみ（例　札幌市）"
            autoComplete="off"
            maxLength={80}
            value={query}
            disabled={busy}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                if (!e.nativeEvent.isComposing && query.trim().length >= 2) void search();
              }
            }}
            onChange={(e) => {
              setQuery(e.target.value);
              setCities([]);
              pick('');
              setMessage('');
              setResult(null);
            }}
          />
          <button className="btn" type="button" disabled={busy || query.trim().length < 2} onClick={search}>
            検索
          </button>
        </div>
        {cities.length > 0 && (
          <>
            <select
              aria-label="市区町村の候補"
              disabled={busy}
              value={id}
              onChange={(e) => {
                pick(e.target.value);
                setResult(null);
                setMessage('');
              }}
            >
              <option value="">市区町村を選んでください</option>
              {cities.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
            {!result && (
              <button type="button" className="btn" onClick={lookUp} disabled={busy || !id || !date}>
                {dateLabel(date, true)}の天気を調べる
              </button>
            )}
          </>
        )}
        {busy && <span role="status">調べています…</span>}
        {message && (
          <p className="hint" role="alert">
            {message}
          </p>
        )}
        {result && (
          <section className="sky-result" role="status">
            <strong>
              {dateLabel(date, true)}　{weatherNames[result.weather]}
            </strong>
            <p className="hint">
              {result.source === 'forecast' ? '予報を含む推定' : '過去の気象データからの推定'}
              です。現地の一日で最も強い天気を6種類に分けています。
            </p>
            <button
              className="btn"
              type="button"
              onClick={() => {
                choose(result.weather);
                if (details.current) details.current.open = false;
              }}
            >
              この天気を使う
            </button>
          </section>
        )}
        <p className="hint sky-credit">
          非商用利用向け　天気{' '}
          <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">
            Open-Meteo
          </a>{' '}
          ・ 地名{' '}
          <a href="https://www.geonames.org/" target="_blank" rel="noreferrer">
            GeoNames
          </a>
          （
          <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">
            CC BY 4.0
          </a>
          ）
        </p>
      </div>
    </details>
  );
}
