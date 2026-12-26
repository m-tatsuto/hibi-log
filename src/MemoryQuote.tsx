import { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { api, dateLabel, Dialog, Source } from './common';
import { Seasons, seasonOf } from './Seasons';
import './quote.css';

type Quote = { id: string; date: string; time: string; source: string; text: string; more: boolean };

export function MemoryQuote({
  demo,
  view,
  close,
}: {
  demo: boolean;
  view: (id: string) => void;
  close: () => void;
}) {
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

  return (
    <Dialog label="あの日の自分" close={close} kind="memory-quote">
      <div className="dialog-body" aria-live="polite" aria-busy={busy}>
        {error ? (
          <p className="error">{error}</p>
        ) : quote ? (
          <>
            <Seasons className="quote-plate" season={seasonOf(quote.date)} />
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
