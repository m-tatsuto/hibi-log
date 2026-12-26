import { useLayoutEffect, useRef, useState } from 'react';
import { MapPin, Shuffle } from 'lucide-react';
import { api, dateLabel, Dialog, type Landscape, type State } from './common';
import { Seasons, seasonOf, type Season } from './Seasons';
import {
  cleanPlace,
  countries,
  regions,
  scenes,
  climates,
  lights,
  phases,
  placeLabel,
  sceneFor,
  type Place,
} from '../server/place.mjs';
import { paintPlace } from './placeArt';
import './place.css';

export function placeOn(state: State, date: string) {
  return (
    state.landscapes[date]?.place ??
    state.entries.find((entry) => !entry.archived && entry.date === date && entry.place)?.place ??
    state.landscapes.home?.place ??
    null
  );
}
export function seasonAt(state: State, date: string) {
  const place = placeOn(state, date);
  return place ? sceneFor(place, date).season : seasonOf(date);
}
const captions = (place: Place, date: string) => {
  const { climate, phase, scene, light } = sceneFor(place, date);
  return [climate === 'equatorial' ? '常緑' : phases[phase], scenes[scene], lights[light]].join(' ・ ');
};

// Limit large offscreen canvases when the reader browses many months or regions.
const cache = new Map<string, HTMLCanvasElement>();
export function Artwork({
  place,
  date,
  className,
  fallback,
}: {
  place?: Place | null;
  date: string;
  className: string;
  fallback?: Season;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const spec = place && sceneFor(place, date);
  const key = JSON.stringify(spec);
  useLayoutEffect(() => {
    const target = ref.current;
    if (!target || !spec) return;
    let image = cache.get(key);
    if (!image) {
      image = paintPlace(spec);
      if (cache.size >= 10) cache.delete(cache.keys().next().value!);
      cache.set(key, image);
    }
    const ctx = target.getContext('2d')!;
    ctx.clearRect(0, 0, target.width, target.height);
    ctx.drawImage(image, 0, 0, target.width, target.height);
  }, [key]);
  if (!place) return <Seasons className={className} season={fallback || seasonOf(date)} />;
  return (
    <canvas
      className={className}
      ref={ref}
      width={1200}
      height={480}
      role="img"
      aria-label={placeLabel(place) + '　' + captions(place, date)}
    />
  );
}

export function PlaceHero({ state, date, edit }: { state: State; date: string; edit: () => void }) {
  const place = placeOn(state, date);
  return (
    <button className="landscape place-hero" aria-label="この日の風景" onClick={edit}>
      <Artwork className="place-plate" place={place} date={date} />
      <span>
        <MapPin size={13} />
        <span>{place ? placeLabel(place) : '場所を選ぶ'}</span>
      </span>
    </button>
  );
}

function Choice<T extends string>({
  name,
  options,
  value,
  set,
}: {
  name: string;
  options: Record<T, string>;
  value: T;
  set: (v: T) => void;
}) {
  return (
    <label>
      {name}
      <select value={value} onChange={(e) => set(e.target.value as T)}>
        {Object.entries<string>(options).map(([code, text]) => (
          <option key={code} value={code}>
            {text}
          </option>
        ))}
      </select>
    </label>
  );
}
const countryNames = Object.fromEntries(
  [...countries]
    .sort((a, b) => a.name.localeCompare(b.name, 'ja'))
    .map((c) => [c.code, c.name + '（' + c.code + '）']),
);
function PlaceFields({ place, onChange }: { place: Place | null; onChange: (next: Place | null) => void }) {
  const subdivisions = place ? regions(place.country) : [];
  return (
    <div className="place-fields">
      <div className="form-row">
        <Choice
          name="国・地域"
          options={{ '': '指定しない', ...countryNames }}
          value={place?.country || ''}
          set={(country: string) => onChange(country ? cleanPlace({ country }) : null)}
        />
        {place && subdivisions.length > 0 && (
          <label>
            都道府県・州など
            <select
              value={place.region}
              onChange={(e) =>
                onChange({ ...place, region: e.target.value, locality: '', scene: 'auto', climate: 'auto' })
              }
            >
              <option value="">指定しない</option>
              {subdivisions.map((r) => (
                <option key={r.code} value={r.code}>
                  {r.name}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
      {place && (
        <>
          <label>
            町や場所の呼び名（任意）
            <input
              autoComplete="off"
              placeholder="例　港の見える丘"
              value={place.locality}
              maxLength={60}
              onChange={(e) => onChange({ ...place, locality: e.target.value })}
            />
          </label>
          <details>
            <summary>風景と季節を調整</summary>
            <div className="form-row">
              <Choice
                name="風景"
                options={{ auto: 'おまかせ', ...scenes }}
                value={place.scene}
                set={(scene) => onChange({ ...place, scene })}
              />
              <Choice
                name="光"
                options={lights}
                value={place.light}
                set={(light) => onChange({ ...place, light })}
              />
            </div>
            <Choice
              name="季節の移り方"
              options={{ auto: 'おまかせ', ...climates }}
              value={place.climate}
              set={(climate) => onChange({ ...place, climate })}
            />
            <p className="hint">季節や地形は地域ごとの目安です。実際の風景に合わせて選び直せます。</p>
          </details>
        </>
      )}
    </div>
  );
}
export function MemoPlace({
  place,
  date,
  set,
}: {
  place?: Place | null;
  date: string;
  set: (place: Place | null) => void;
}) {
  return (
    <details className="memo-place">
      <summary>
        <MapPin size={15} />
        {place ? placeLabel(place) : 'この記録に場所を添える'}
      </summary>
      {place && date && <Artwork className="memo-art" date={date} place={place} />}
      <PlaceFields place={place || null} onChange={set} />
      <p className="hint">場所はこの記録と一緒に保存されます。作業の質問や書き出しには含めません。</p>
    </details>
  );
}
export function PlaceDialog({
  state,
  date,
  home,
  close,
  saved,
}: {
  state: State;
  date: string;
  home: boolean;
  close: () => void;
  saved: (slot: string, landscape: Landscape) => void;
}) {
  const slot = home ? 'home' : date;
  const original = state.landscapes[slot];
  const [place, setPlace] = useState<Place | null>(original?.place ?? (home ? null : placeOn(state, date)));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function save(value: Place | null) {
    setBusy(true);
    setError('');
    try {
      const updated = await api<Landscape>('landscape', {
        slot,
        demo: state.demo,
        place: value,
        revision: original?.revision ?? 0,
      });
      saved(slot, updated);
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }
  return (
    <Dialog
      label={home ? '住んでいる場所' : dateLabel(date, true) + 'の風景'}
      kind="place-dialog"
      close={() => !busy && close()}
    >
      <div className="dialog-body stack">
        <div className="place-preview">
          <Artwork date={date} place={place} className="place-plate" />
          <div>
            <span>{place ? captions(place, date) : 'いつもの湖'}</span>
            {place && (
              <button
                className="text-btn"
                onClick={() => setPlace({ ...place, variant: (place.variant + 1) % 10000 })}
              >
                <Shuffle size={14} />
                別の構図
              </button>
            )}
          </div>
        </div>
        <PlaceFields place={place} onChange={setPlace} />
        <p className="hint">
          {state.demo && 'サンプルに保存します。'}
          {home
            ? '場所を指定していない日の風景になります。端末の位置情報は取得しません。'
            : 'この日だけの風景です。普段の風景は「設定」の「住んでいる場所」で選べます。'}
        </p>
        {error && (
          <div className="error" role="alert">
            {error}
          </div>
        )}
      </div>
      <div className="dialog-foot">
        {original?.place && (
          <button className="text-btn" disabled={busy} onClick={() => save(null)}>
            指定を外す
          </button>
        )}
        <span className="push" />
        <button className="btn" disabled={busy} onClick={close}>
          キャンセル
        </button>
        <button className="btn dark t-press" disabled={busy || !place} onClick={() => save(place)}>
          {home ? '普段の風景にする' : 'この日に残す'}
        </button>
      </div>
    </Dialog>
  );
}
