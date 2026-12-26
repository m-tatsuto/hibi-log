import { useLayoutEffect, useRef, useState } from 'react';
import { MapPin, Shuffle } from 'lucide-react';
import { api, dateLabel, Dialog, type Landscape, type State } from './common';
import { Seasons, seasonOf, type Season } from './Seasons';
import {
  cleanPlace,
  countries,
  regions,
  scenes,
  motifName,
  climates,
  lights,
  phases,
  placeLabel,
  sceneFor,
  type Place,
  type Weather,
} from '../server/place.mjs';
import { paintPlace } from './placeArt';
import { RequestArt, overlay, type Drawing, type Preview } from './Illustrator';
import { WeatherChoice, weatherLabel } from './Weather';
import { WeatherLookup } from './WeatherLookup';
import './place.css';

export function weatherOn(state: State, date: string): Weather {
  const saved = state.landscapes[date];
  if (saved?.weather || saved?.place) return saved.weather ?? 'auto';
  // Don't borrow the sky of an earlier destination when another memo
  // already supplies a different place for the day.
  return (
    state.entries.find((r) => !r.archived && r.date === date && (r.place || r.weather))?.weather ?? 'auto'
  );
}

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
const captions = (place: Place | null, date: string, weather: Weather) => {
  if (!place) return ['いつもの湖', weatherLabel(weather)].filter(Boolean).join(' ・ ');
  const spec = sceneFor(place, date, weather);
  const { climate, phase, light } = spec;
  return [
    climate === 'equatorial' ? '常緑' : phases[phase],
    motifName(spec),
    lights[light],
    weatherLabel(weather),
  ]
    .filter(Boolean)
    .join(' ・ ');
};

// Limit large offscreen canvases when the reader browses many months or regions.
const cache = new Map<string, HTMLCanvasElement>();
export function Artwork({
  place,
  date,
  className,
  picture,
  preview,
  fallback,
  weather = 'auto',
}: {
  place?: Place | null;
  date: string;
  className: string;
  picture?: string | null;
  preview?: Drawing;
  fallback?: Season;
  weather?: Weather;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const spec = place && sceneFor(place, date, weather);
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
    if (!picture && !preview) return;
    let active = true;
    const art = preview ? Promise.resolve(preview) : api<Drawing>('picture', { id: picture });
    art
      .then((data) => overlay(ctx, data, () => active))
      .catch(() => {
        if (active) target.setAttribute('aria-label', '挿絵を読み込めなかったため、普段の絵を表示しています');
      });
    return () => {
      active = false;
    };
  }, [key, picture, preview]);
  if (!place) return <Seasons weather={weather} className={className} season={fallback || seasonOf(date)} />;
  return (
    <canvas
      className={className}
      ref={ref}
      width={1200}
      height={480}
      role="img"
      aria-label={placeLabel(place) + '　' + captions(place, date, weather)}
    />
  );
}

export function PlaceHero({ state, date, edit }: { state: State; date: string; edit: () => void }) {
  const place = placeOn(state, date);
  const weather = weatherOn(state, date);
  return (
    <button className="landscape place-hero" aria-label="この日の風景" onClick={edit}>
      <Artwork
        className="place-plate"
        picture={state.landscapes[date]?.picture}
        weather={weather}
        place={place}
        date={date}
      />
      <span>
        {place && <MapPin size={13} />}
        {place ? <span>{placeLabel(place)}</span> : !weatherLabel(weather) && <span>場所と天気を選ぶ</span>}
        {weatherLabel(weather) && <span className="sky-note">{weatherLabel(weather)}</span>}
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
  weather = 'auto',
  choose,
  demo,
}: {
  place?: Place | null;
  date: string;
  set: (place: Place | null) => void;
  weather?: Weather;
  choose: (value: Weather) => void;
  demo: boolean;
}) {
  const label = [place && placeLabel(place), weatherLabel(weather)].filter(Boolean).join(' ・ ');
  return (
    <details className="memo-place">
      <summary>
        <MapPin size={15} />
        {label || 'この記録に場所や天気を添える'}
      </summary>
      {date && label && <Artwork className="memo-art" date={date} place={place} weather={weather} />}
      <WeatherChoice value={weather} choose={choose} />
      {date && (
        <WeatherLookup
          key={[date, place?.country, place?.region].join('/')}
          demo={demo}
          date={date}
          country={place?.country}
          choose={choose}
        />
      )}
      <PlaceFields place={place || null} onChange={set} />
      <p className="hint">場所と天気はこの記録に残ります。作業の質問や書き出しには含めません。</p>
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
  const [weather, choose] = useState<Weather>(home ? 'auto' : weatherOn(state, date));
  const [place, setPlace] = useState<Place | null>(original?.place ?? (home ? null : placeOn(state, date)));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [drawing, setDrawing] = useState(false);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [picture, setPicture] = useState(original?.picture);
  const top = useRef<HTMLDivElement>(null);
  const locked = busy || drawing;
  async function draw(hint: string, full: boolean) {
    setDrawing(true);
    setError('');
    try {
      const result = await api<Preview>('illustrate', {
        demo: state.demo,
        artist: state.artist,
        date,
        place,
        hint,
        weather,
        full,
        confirm: true,
      });
      setPreview(result);
      top.current?.scrollTo(0, 0);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setDrawing(false);
    }
  }
  async function save(value: Place | null, remove = false) {
    setBusy(true);
    setError('');
    try {
      const updated = await api<Landscape>('landscape', {
        slot,
        demo: state.demo,
        place: value,
        weather: remove || home ? undefined : weather,
        pictureId: value ? picture : null,
        token: value ? preview?.token : undefined,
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
      <div ref={top} className="dialog-body stack">
        <div className="place-preview">
          <Artwork
            date={date}
            place={place}
            weather={weather}
            picture={picture}
            preview={preview?.art}
            className="place-plate"
          />
          <div>
            <span>{captions(place, date, weather)}</span>
            {preview || picture ? (
              <button
                className="text-btn"
                disabled={locked}
                onClick={() => (preview ? setPreview(null) : setPicture(null))}
              >
                {preview ? '候補を取り消す' : '標準の絵に戻す'}
              </button>
            ) : (
              place && (
                <button
                  className="text-btn"
                  disabled={locked}
                  onClick={() => setPlace({ ...place, variant: (place.variant + 1) % 10000 })}
                >
                  <Shuffle size={14} />
                  別の構図
                </button>
              )
            )}
          </div>
        </div>
        {place && (picture || preview) ? (
          <div className="art-caption">
            <strong>{placeLabel(place)}</strong>
            <p role="status" className="hint">
              {preview
                ? 'まだ保存していません。15分以内に「この日に残す」で保存できます。'
                : '場所や天気は、標準の絵に戻すと変更できます。'}
            </p>
          </div>
        ) : (
          <div inert={locked} className="landscape-options">
            {!home && (
              <>
                <WeatherChoice value={weather} choose={choose} />
                <WeatherLookup
                  key={[date, place?.country, place?.region].join('/')}
                  demo={state.demo}
                  date={date}
                  country={place?.country}
                  choose={choose}
                />
              </>
            )}
            <PlaceFields place={place} onChange={setPlace} />
          </div>
        )}
        {!home && place && (
          <RequestArt
            state={state}
            date={date}
            place={place}
            caption={captions(place, date, weather)}
            busy={locked}
            draw={draw}
          />
        )}
        {drawing && (
          <p role="status" className="hint">
            閉じても依頼は続きます。候補を見るにはこのままお待ちください。
          </p>
        )}
        {original?.picture && (!picture || preview) && (
          <p className="hint">保存すると、この日の挿絵は入れ替わります。</p>
        )}
        <p className="hint">
          {state.demo && 'サンプルに保存します。'}
          {home
            ? '場所を指定していない日の風景になります。端末の位置情報は取得しません。'
            : '天気はこの日だけに残ります。おまかせでは季節に合わせて描きます。'}
        </p>
        {error && (
          <div className="error" role="alert">
            {error}
          </div>
        )}
      </div>
      <div className="dialog-foot">
        {(original?.place || original?.weather) && (
          <button className="text-btn" disabled={locked} onClick={() => save(null, true)}>
            {original?.picture ? '絵と場所を外す' : '指定を外す'}
          </button>
        )}
        <span className="push" />
        <button className="btn" disabled={busy} onClick={close}>
          {drawing ? '閉じる' : 'キャンセル'}
        </button>
        <button
          className="btn dark t-press"
          disabled={locked || (!place && weather === 'auto' && (home || weatherOn(state, date) === 'auto'))}
          onClick={() => save(place)}
        >
          {home ? '普段の風景にする' : 'この日に残す'}
        </button>
      </div>
    </Dialog>
  );
}
