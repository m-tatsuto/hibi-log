import { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { api, dateLabel, Dialog, Source, type State } from './common';
import { Artwork, placeOn, weatherOn } from './Place';
import './quote.css';

type Quote = { id: string; date: string; time: string; source: string; text: string; more: boolean };

export function MemoryQuote({
  state,
  view,
  close,
}: {
  state: State;
  view: (id: string) => void;
  close: () => void;
}) {
  const { demo } = state;
  const [quote, setQuote] = useState<Quote | null>(null);
  const [previous, setPrevious] = useState('');
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    setBusy(true);
    api<Quote | null>('quote', { demo, previous })
      .then((value) => {
        if (active) setQuote(value);
      })
      .catch((e) => {
        if (active) setError(e.message);
      })
      .finally(() => {
        if (active) setBusy(false);
      });
    return () => {
      active = false;
    };
  }, [demo, previous]);

  const memo = quote && state.entries.find((r) => r.id === quote.id);
  const memoPlace = memo?.place;
  return (
    <Dialog label="あの日の自分" close={close} kind="memory-quote">
      <div className="dialog-body" aria-live="polite" aria-busy={busy}>
        {error ? (
          <p className="error">{error}</p>
        ) : quote ? (
          <>
            <Artwork
              className="quote-plate"
              date={quote.date}
              picture={memoPlace || memo?.weather ? null : state.landscapes[quote.date]?.picture}
              weather={memo?.weather ?? (memoPlace ? 'auto' : weatherOn(state, quote.date))}
              place={memoPlace ?? placeOn(state, quote.date)}
            />
            <div className="quote-origin">
              {demo && <span>サンプル</span>}
              <time dateTime={quote.date + 'T' + quote.time}>
                {dateLabel(quote.date, true)}　{quote.time}
              </time>
              <Source name={quote.source} />
            </div>
            <blockquote>「{quote.text}」</blockquote>
          </>
        ) : (
          <p className="hint">
            {busy
              ? '言葉を探しています…'
              : '昨日までに交わした Codex や Claude Code との会話を取り込むと、書き出しの短い言葉がここに届きます。'}
          </p>
        )}
      </div>
      {quote && !error && (
        <div className="dialog-foot">
          {quote.more && (
            <button className="btn plain t-press" disabled={busy} onClick={() => setPrevious(quote.text)}>
              別の言葉を読む
            </button>
          )}
          <button
            className="btn t-press push"
            disabled={busy}
            onClick={() => {
              close();
              view(quote.id);
            }}
          >
            元の記録を開く <ArrowRight size={15} />
          </button>
        </div>
      )}
    </Dialog>
  );
}
