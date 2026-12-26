import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, Sparkles, X } from 'lucide-react';
import { api, dateLabel, type State, type RecordHead } from './common';
import type { Season } from './season';
import { Artwork, placeOn, seasonAt, weatherOn } from './Place';
import { sceneFor, phases } from '../server/place.mjs';
import { chapterDays, seasonNames } from './chapters';
import './yearbook.css';

function Afterword({
  year,
  demo,
  works,
  open,
}: {
  year: string;
  demo: boolean;
  works: RecordHead[];
  open: (date: string) => void;
}) {
  const [reply, setReply] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function write() {
    setBusy(true);
    setError('');
    try {
      const result = await api<{ text?: string; reason?: string }>('afterword', {
        year,
        demo,
        ids: works.map((entry) => entry.id),
      });
      if (result.text) setReply(result.text);
      else setError(result.reason || 'あとがきを作れませんでした。');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  if (!works.length) return null;
  return (
    <div className="book-reply" aria-live="polite">
      {reply ? (
        <>
          <small>端末内AIのあとがき</small>
          <p>{reply}</p>
          <div className="book-sources">
            {works.map((record) => (
              <button key={record.id} onClick={() => open(record.date)}>
                {dateLabel(record.date)}
              </button>
            ))}
          </div>
        </>
      ) : (
        <button className="btn t-press" disabled={busy} onClick={write}>
          <Sparkles size={15} />
          {busy ? 'ページを読み返しています…' : '各章の作業から端末内AIであとがきを綴る'}
        </button>
      )}
      {error && <p className="error">{error}</p>}
    </div>
  );
}

export function Yearbook({
  dates,
  state,
  initialYear,
  close,
  open,
}: {
  dates: string[];
  state: State;
  initialYear: string;
  close: () => void;
  open: (date: string) => void;
}) {
  const years = [...new Set(dates.map((date) => date.slice(0, 4)))].reverse();
  const [year, setYear] = useState(years.includes(initialYear) ? initialYear : years[0]);
  const [page, setPage] = useState(0);
  const [choices, setChoices] = useState<Partial<Record<Season, string>>>({});
  const dialog = useRef<HTMLDialogElement>(null);
  const paper = useRef<HTMLDivElement>(null);
  const chapters = useMemo(
    () => chapterDays(dates, year, state, (date) => seasonAt(state, date)),
    [year, dates, state],
  );
  const leaves = chapters.map(({ season, options, selected, work }) => {
    const date = choices[season] || selected;
    const place = date ? placeOn(state, date) : null;
    const local = place && sceneFor(place, date);
    const tag =
      local && local.climate === 'equatorial' ? '常緑' : local ? phases[local.phase] : seasonNames[season];
    return { season, options, date, place, tag, work: work.get(date), entry: state.days[date] };
  });
  const selected = leaves.filter((leaf) => leaf.date).sort((a, b) => a.date.localeCompare(b.date));
  const works = selected.flatMap((leaf) => (leaf.work ? [leaf.work] : []));
  const end = selected.at(-1)!;
  const cover = selected.findLast((leaf) => leaf.entry?.title) || end;
  const edition = selected.map((leaf) => leaf.date).join(',');
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  function turn(to: number) {
    if (to < 0 || to > 3) return;
    setPage(to);
    paper.current?.querySelectorAll('.t-page').forEach((spread) => spread.scrollTo(0, 0));
    paper.current?.scrollTo(0, 0);
  }
  return (
    <dialog
      className="yearbook"
      aria-label="一年を一冊に"
      ref={dialog}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onKeyDown={(e) => {
        if (e.target instanceof HTMLSelectElement || e.metaKey || e.ctrlKey || e.altKey) return;
        if (e.key === 'ArrowLeft') turn(page - 1);
        if (e.key === 'ArrowRight') turn(page + 1);
      }}
    >
      <div className="book-toolbar">
        <div>
          <img src="/mark.svg" alt="" width="26" height="26" />
          日々ログ
        </div>
        <select
          aria-label="本の年"
          value={year}
          onChange={(e) => {
            setYear(e.target.value);
            setChoices({});
            turn(0);
          }}
        >
          {years.map((y) => (
            <option key={y} value={y}>
              {y}年
            </option>
          ))}
        </select>
        <button onClick={close} aria-label="日記に戻る">
          <X size={18} />
          <span>日記に戻る</span>
        </button>
      </div>
      <div className="book-stage" ref={paper}>
        {page === 0 && (
          <section className="book-cover">
            <div>
              <small>{state.demo ? 'サンプル' : '日々ログ'}　年の本</small>
              <h2>{cover.entry?.title || '日々の記憶'}</h2>
              <Artwork
                className="book-portrait"
                date={cover.date}
                weather={weatherOn(state, cover.date)}
                picture={state.landscapes[cover.date]?.picture}
                place={cover.place}
              />
              <em>{year}</em>
              <button className="t-press" onClick={() => turn(1)}>
                ページをめくる <ArrowRight size={17} />
              </button>
            </div>
          </section>
        )}
        {(page === 1 || page === 2) && (
          <div className="book-spread t-page-slide" data-page={page}>
            {[1, 2].map((spread) => (
              <div key={spread} className="t-page" data-page-id={spread} inert={page !== spread}>
                {leaves
                  .slice(2 * spread - 2, 2 * spread)
                  .map(({ season, date, options, entry, work, place, tag }) => (
                    <section className={'book-leaf ' + season} key={season} aria-label={tag}>
                      <div className="leaf-heading">
                        <b>{tag}</b>
                        {options.length > 1 ? (
                          <select
                            aria-label={tag + 'の記録'}
                            value={date}
                            onChange={(e) => setChoices({ ...choices, [season]: e.target.value })}
                          >
                            {options.map((d) => (
                              <option key={d} value={d}>
                                {dateLabel(d)}
                              </option>
                            ))}
                          </select>
                        ) : (
                          date && dateLabel(date)
                        )}
                      </div>
                      <Artwork
                        className="book-art"
                        date={date}
                        weather={weatherOn(state, date)}
                        picture={state.landscapes[date]?.picture}
                        place={place}
                        fallback={season}
                      />
                      {date ? (
                        <>
                          <h2>{entry?.title || work?.title || dateLabel(date)}</h2>
                          {work && (work.summary || entry?.title) && <p>{work.summary || work.title}</p>}
                          {entry?.note && <p className="book-note">{entry.note}</p>}
                          <button className="open-leaf" onClick={() => open(date)}>
                            この日を開く <ChevronRight size={15} />
                          </button>
                        </>
                      ) : (
                        <p className="book-blank">この季節は、余白のまま。</p>
                      )}
                    </section>
                  ))}
              </div>
            ))}
          </div>
        )}
        <section className="book-end" hidden={page !== 3}>
          <small>{year}年　あとがき</small>
          {page === 3 && (
            <Artwork
              className="book-art"
              date={end.date}
              weather={weatherOn(state, end.date)}
              picture={state.landscapes[end.date]?.picture}
              place={end.place}
            />
          )}
          <h2>{end.entry?.title || end.work?.title || dateLabel(end.date)}</h2>
          {end.entry?.note && <p className="book-note">{end.entry.note}</p>}
          <button className="open-leaf" onClick={() => open(end.date)}>
            {dateLabel(end.date)}を開く <ArrowRight size={16} />
          </button>
          <Afterword key={edition} works={works} year={year} demo={state.demo} open={open} />
        </section>
      </div>
      <div className="book-turn">
        {page > 0 && (
          <button aria-label="前のページ" onClick={() => turn(page - 1)}>
            <ChevronLeft size={19} />
          </button>
        )}
        <span aria-live="polite">
          {
            [
              '表紙',
              leaves[0].tag + '　／　' + leaves[1].tag,
              leaves[2].tag + '　／　' + leaves[3].tag,
              'あとがき',
            ][page]
          }
        </span>
        {page > 0 && page < 3 && (
          <button aria-label="次のページ" onClick={() => turn(page + 1)}>
            <ChevronRight size={19} />
          </button>
        )}
        {page === 3 && <button onClick={() => turn(0)}>表紙へ</button>}
      </div>
    </dialog>
  );
}
