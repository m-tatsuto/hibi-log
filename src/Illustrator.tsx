import { useState } from 'react';
import { api, type State } from './common';
import { placeLabel, type Place } from '../server/place.mjs';

export type Drawing = { layers: { color: string; points: number[] }[] } | { png: string };
export type Preview = { token: string; art: Drawing };

// Keep the cached landscape untouched. Its painted edge also frames full images.
export async function overlay(ctx: CanvasRenderingContext2D, drawing: Drawing, active: () => boolean) {
  const image =
    'png' in drawing
      ? await createImageBitmap(
          new Blob([Uint8Array.from(atob(drawing.png), (c) => c.charCodeAt(0))], { type: 'image/png' }),
        )
      : null;
  if (active()) {
    ctx.save();
    ctx.globalCompositeOperation = 'source-atop';
    if (image) ctx.drawImage(image, 0, 0, 1200, 480);
    else if ('layers' in drawing) {
      ctx.scale(2, 2);
      ctx.globalAlpha = 0.88;
      for (const { color, points } of drawing.layers) {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(points[0], points[1]);
        for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.restore();
  }
  image?.close();
}

export function AgentChoice({ state, linked }: { state: State; linked: (id: string) => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [id, choose] = useState(state.artist);
  async function link() {
    setBusy(true);
    setError('');
    try {
      const { artist } = await api<{ artist: string }>('artist', { id, demo: state.demo });
      linked(artist);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="artist-choice">
      <h4>挿絵を頼むエージェント</h4>
      <div>
        <select
          aria-label="挿絵のエージェント"
          value={id}
          disabled={busy}
          onChange={(e) => choose(e.target.value)}
        >
          <option value="">連携しない</option>
          {state.artists.map((a) => (
            <option key={a.id} value={a.id} disabled={!a.available}>
              {a.name}
              {a.available ? '' : '（未検出）'}
            </option>
          ))}
          {state.artist && !state.artists.some((a) => a.id === state.artist) && (
            <option disabled value={state.artist}>
              未検出
            </option>
          )}
        </select>
        <button className="btn" disabled={busy || id === state.artist} onClick={link}>
          {id ? (id === state.artist ? '連携中' : '連携する') : state.artist ? '連携を解除' : '未連携'}
        </button>
      </div>
      <p className="hint">
        このMacで使えるコマンドを起動時に探します。ログイン後、日付の横の絵から依頼できます。自動では実行しません。
      </p>
      {error && (
        <span role="alert" className="error">
          {error}
        </span>
      )}
    </div>
  );
}

export function RequestArt({
  state,
  date,
  place,
  caption,
  busy,
  draw,
}: {
  state: State;
  date: string;
  place: Place;
  caption: string;
  busy: boolean;
  draw: (hint: string, full: boolean) => void;
}) {
  const agent = state.artists.find((a) => a.id === state.artist && a.available);
  const [hint, setHint] = useState('');
  const [full, setFull] = useState(false);
  return (
    <details className="artist-request">
      <summary>AIに挿絵を頼む</summary>
      {agent ? (
        <div>
          {agent.id === 'image' ? (
            <p>一枚の風景画を頼みます。</p>
          ) : (
            <label>
              絵の描き方
              <select
                value={full ? 'full' : 'detail'}
                onChange={(e) => setFull(e.target.value === 'full')}
                disabled={busy}
              >
                <option value="detail">標準の風景に描き足す</option>
                <option value="full">風景全体を描く</option>
              </select>
            </label>
          )}
          <label>
            描いてほしいもの（任意）
            <input
              autoComplete="off"
              placeholder="例　川を渡る赤い電車"
              maxLength={140}
              value={hint}
              disabled={busy}
              onChange={(e) => setHint(e.target.value)}
            />
          </label>
          <p className="hint">
            渡す情報は {placeLabel({ ...place, locality: '' })} ・ {Number(date.slice(5, 7))}月 ・ {caption}{' '}
            と上の入力です。場所の呼び名や日記、ログは渡しません。
          </p>
          <p className="hint">
            依頼すると外部サービスに送信される場合があります。契約に応じて利用枠や料金がかかります。
          </p>
          <button className="btn t-press" disabled={busy} onClick={() => draw(hint, full)}>
            {busy ? '描いています…' : agent.name + ' に依頼する'}
          </button>
        </div>
      ) : (
        <p className="hint">
          「設定」の「挿絵を頼むエージェント」で、このMacのCodexやClaude Codeを選べます。
        </p>
      )}
    </details>
  );
}
