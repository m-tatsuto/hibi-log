import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  ArrowDownWideNarrow,
  ArrowUpNarrowWide,
  BookOpen,
  Bookmark,
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  History,
  Layers3,
  Menu,
  PanelLeft,
  Plus,
  Search,
  Settings as SettingsIcon,
  SlidersHorizontal,
  X,
  Inbox,
} from 'lucide-react';
import {
  api,
  asDate,
  Badge,
  dateLabel,
  day,
  Dialog,
  labels,
  newDraft,
  offset,
  Project,
  Source,
  StatusIcon,
  statuses,
  weekday,
  type Draft,
  type Entry,
  type RecordHead,
  type State,
  type Status,
} from './common';
import { DayHeading, DayEditor } from './DayPage';
import { BookmarkButton, Detail, Editor, Importer, Settings } from './Records';
import { Yearbook } from './Yearbook';
import { Memories } from './Memories';
import { drawDay, recordedDates } from './remember';
import { MemoryQuote } from './MemoryQuote';
import { AskBar, AskDialog, type AskContext } from './Ask';
import { Artwork, PlaceDialog, PlaceHero } from './Place';
import './motion.css';
import './styles.css';

type Page = 'day' | 'all' | 'saved' | 'archive' | 'project' | 'search';
const nav = [
  ['day', BookOpen, '日ごとの記録'],
  ['all', Layers3, 'すべての記録'],
  ['saved', Bookmark, 'ブックマーク'],
] as const;
type Modal =
  | 'home'
  | 'place'
  | 'name'
  | 'note'
  | 'new'
  | 'import'
  | 'settings'
  | 'search'
  | 'memories'
  | 'book'
  | 'quote'
  | null;

function Calendar({
  selected,
  choose,
  records,
  pages,
}: {
  selected: string;
  choose: (d: string) => void;
  records: RecordHead[];
  pages: State['days'];
}) {
  const [month, setMonth] = useState(selected.slice(0, 7));
  useEffect(() => setMonth(selected.slice(0, 7)), [selected]);
  const first = asDate(month + '-01');
  const year = first.getFullYear(),
    num = first.getMonth();
  const start = (first.getDay() + 6) % 7;
  const days = new Date(year, num + 1, 0).getDate();
  const active = new Set(records.map((r) => r.date));
  const today = day();
  return (
    <div className="calendar">
      <div className="month">
        <strong>
          {year}年{num + 1}月
        </strong>
        <span className="push" />
        {[-1, 1].map((n) => (
          <button
            key={n}
            className="icon t-press t-press--icon"
            aria-label={n < 0 ? '前の月' : '次の月'}
            onClick={() => setMonth(day(new Date(year, num + n, 1)).slice(0, 7))}
          >
            {n < 0 ? <ChevronLeft /> : <ChevronRight />}
          </button>
        ))}
      </div>
      <div className="cal-grid">
        {['月', '火', '水', '木', '金', '土', '日'].map((d) => (
          <span key={d} className="week">
            {d}
          </span>
        ))}
        {Array.from({ length: Math.ceil((start + days) / 7) * 7 }, (_, i) => {
          const code = day(new Date(year, num, i - start + 1));
          const outside = i < start || i >= start + days,
            hasLogs = active.has(code) || !!pages[code]?.title || !!pages[code]?.note;
          return (
            <button
              className={
                'cal-day' +
                (outside ? ' outside' : '') +
                (code === selected ? ' selected' : '') +
                (code === today ? ' now' : '') +
                (hasLogs ? ' has-logs' : '')
              }
              key={code}
              aria-label={code + (hasLogs ? ' 記録あり' : '')}
              title={pages[code]?.title || undefined}
              aria-current={code === selected ? 'date' : undefined}
              onClick={() => choose(code)}
            >
              <span>{Number(code.slice(-2))}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function App() {
  const [state, setState] = useState<State | null>(null);
  const drawn = useRef({ sample: new Set<string>(), personal: new Set<string>() });
  const [failure, setFailure] = useState('');
  const [page, setPage] = useState<Page>('day'),
    [selected, setSelected] = useState(day());
  const [menu, setMenu] = useState(false),
    [collapsed, collapse] = useState(false);
  const [status, setStatus] = useState<Status | null>(null),
    [source, setSource] = useState('');
  const [ascending, setAscending] = useState(false);
  const [project, setProject] = useState('');
  const [modal, setModal] = useState<Modal>(null);
  const [detail, setDetail] = useState<Entry | null>(null);
  const [ask, setAsk] = useState<AskContext | null>(null);
  const [query, setQuery] = useState(''),
    [text, setText] = useState('');
  const [matches, setMatches] = useState<string[]>([]);
  const [limit, setLimit] = useState(50);
  const [toast, setToast] = useState('');
  const [filters, setFilters] = useState(false);
  const popover = useRef<HTMLDivElement>(null);
  const timer = useRef<number>(0);
  const today = day();
  const clockDay = useRef(today);
  const toastRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = toastRef.current;
    if (el && toast && el.showPopover && !el.matches(':popover-open')) el.showPopover();
  }, [toast]);
  function notice(s: string) {
    setToast(s);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setToast(''), 3100);
  }
  async function refresh() {
    const result = await api<State>('state');
    setState(result);
    if (page === 'search') setMatches(await api<string[]>('search', { query }));
  }
  useEffect(() => {
    refresh().catch((e) => setFailure(e.message));
  }, []);
  useEffect(() => {
    function checkDay() {
      const now = day();
      if (now === clockDay.current || modal || detail || ask) return;
      if (page === 'day' && selected === clockDay.current) go('day', now);
      clockDay.current = now;
    }
    function resume() {
      checkDay();
      if (!modal && !detail && !ask) refresh().catch((e) => notice(e.message));
    }
    checkDay();
    const t = window.setInterval(checkDay, 60000);
    window.addEventListener('focus', resume);
    return () => {
      window.clearInterval(t);
      window.removeEventListener('focus', resume);
    };
  }, [modal, detail, ask, page, selected, query]);
  useEffect(() => {
    function keyboard(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setMenu(false);
        setFilters(false);
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (!document.querySelector('dialog[open]')) openSearch();
      }
    }
    function outside(e: PointerEvent) {
      if (!popover.current?.contains(e.target as Node)) setFilters(false);
    }
    document.addEventListener('keydown', keyboard);
    document.addEventListener('pointerdown', outside);
    return () => {
      document.removeEventListener('keydown', keyboard);
      document.removeEventListener('pointerdown', outside);
    };
  }, [query]);
  function go(next: Page = 'day', date = selected) {
    setPage(next);
    setStatus(null);
    setSource('');
    setLimit(50);
    setFilters(false);
    setSelected(date);
    setModal(null);
    setMenu(false);
    setDetail(null);
    setAsk(null);
    window.scrollTo(0, 0);
  }
  function openSearch() {
    setText(query);
    setMenu(false);
    setModal('search');
  }
  async function search() {
    const value = text.trim();
    if (!value) return;
    try {
      setMatches(await api<string[]>('search', { query: value }));
      setQuery(value);
      go('search');
    } catch (e) {
      notice((e as Error).message);
    }
  }
  async function openRecord(id: string) {
    try {
      setDetail(await api<Entry>('entry', { id }));
    } catch (e) {
      notice((e as Error).message);
    }
  }
  async function change(item: RecordHead, changes: Partial<Draft>) {
    try {
      const updated = await api<Entry>('update', {
        id: item.id,
        changes: { ...changes, revision: item.revision },
      });
      await refresh();
      return updated;
    } catch (e) {
      notice((e as Error).message);
      throw e;
    }
  }
  async function create(entries: Draft[]) {
    const ids = await api<string[]>('create', { entries });
    if (!ids.length) throw new Error('保存済みの履歴です。');
    await refresh();
    go('day', entries[0].date);
    notice(modal === 'import' ? ids.length + '件の記録を取り込みました' : '記録を保存しました');
  }
  async function toggle() {
    try {
      await api('mode', { demo: !state?.demo });
      await refresh();
      go('day', today);
      notice(state?.demo ? '自分の記録を表示しています' : 'サンプルを表示しています');
    } catch (e) {
      notice((e as Error).message);
    }
  }
  if (!state)
    return (
      <div className="startup">
        {failure || '日々ログを開いています…'}
        {failure && (
          <button className="btn" onClick={() => location.reload()}>
            再読み込み
          </button>
        )}
      </div>
    );
  const { entries, demo } = state;
  const available = entries.filter((r) => !r.archived);
  const projects = Array.from(new Set(available.map((r) => r.project)));
  const matching = new Set(matches);
  const base =
    page === 'archive'
      ? entries.filter((r) => r.archived)
      : available.filter((r) =>
          page === 'day'
            ? r.date === selected
            : page === 'saved'
              ? r.bookmarked
              : page === 'project'
                ? r.project === project
                : page === 'search'
                  ? matching.has(r.id)
                  : true,
        );
  const visible = base.filter((r) => (!status || r.status === status) && (!source || r.source === source));
  if (ascending) visible.reverse();
  const title =
    page === 'day'
      ? dateLabel(selected)
      : page === 'archive'
        ? 'アーカイブ'
        : page === 'project'
          ? project
          : page === 'search'
            ? '「' + query + '」の検索結果'
            : nav.find(([v]) => v === page)![2];
  const scope = page === 'day' ? (selected === today ? '今日' : title) + 'の記録' : title;
  function question(q: string, records = visible, description = scope) {
    if (!records.length) {
      notice('質問するには記録を追加してください');
      return;
    }
    setAsk({ records, scope: description, question: q });
    setDetail(null);
  }
  const draftDate = page === 'day' ? selected : today;
  const canAsk = !!visible.length && page !== 'archive';
  const chooseDay = (value: string) => go('day', value);
  const dates = modal === 'memories' || modal === 'book' ? recordedDates(state, today) : [];
  const candidates = dates.filter((date) => date < today && (page !== 'day' || date !== selected));
  function openRandomDay() {
    const date = drawDay(candidates, demo ? drawn.current.sample : drawn.current.personal);
    if (date) chooseDay(date);
  }
  const clearFilters = () => {
    setStatus(null);
    setSource('');
    setFilters(false);
  };
  return (
    <div className={'app' + (menu ? ' menu-open' : '') + (collapsed ? ' collapsed' : '')}>
      {menu && <button className="scrim" aria-label="メニューを閉じる" onClick={() => setMenu(false)} />}
      <aside>
        <div className="brand">
          <button onClick={() => chooseDay(today)}>
            <img src="/mark.svg" alt="" width="35" height="33" />
            日々ログ
          </button>
          <button className="icon mobile push" aria-label="閉じる" onClick={() => setMenu(false)}>
            <X size={19} />
          </button>
        </div>
        <div className="side-scroll">
          <nav>
            {nav.map(([id, Icon, name]) => (
              <button
                key={id}
                className={'nav-item t-press' + (page === id ? ' active' : '')}
                onClick={() => go(id, id === 'day' ? today : selected)}
              >
                <Icon />
                {name}
              </button>
            ))}
            <button
              className="nav-item t-press"
              onClick={() => {
                setMenu(false);
                setModal('memories');
              }}
            >
              <History />
              思い出をめくる
            </button>
          </nav>
          <div className="rule" />
          <Calendar selected={selected} choose={chooseDay} records={available} pages={state.days} />
          <div className="rule" />
          <div className="projects">
            <h3>プロジェクト</h3>
            {projects.map((name) => (
              <button
                key={name}
                className={'nav-item t-press' + (page === 'project' && project === name ? ' active' : '')}
                onClick={() => {
                  setProject(name);
                  go('project');
                }}
              >
                <Project name={name} projects={projects} />
              </button>
            ))}
            {!projects.length && <p className="hint">記録を追加すると、ここに一覧が表示されます。</p>}
          </div>
        </div>
        <div className="settings-nav">
          <button
            className="nav-item t-press"
            onClick={() => {
              setMenu(false);
              setModal('settings');
            }}
          >
            <SettingsIcon />
            設定
          </button>
          {demo && (
            <button className="sample" title="自分の記録に切り替える" onClick={toggle}>
              サンプル表示中 <X size={12} />
            </button>
          )}
        </div>
      </aside>
      <main>
        <header>
          <button
            className="icon menu-button"
            aria-label="メニュー"
            onClick={() => (window.innerWidth <= 850 ? setMenu(true) : collapse(!collapsed))}
          >
            <PanelLeft className="desktop" size={19} />
            <Menu className="mobile" size={22} />
          </button>
          <button
            className="mobile mobile-brand"
            title={demo ? 'サンプル表示中' : '自分の記録'}
            onClick={() => chooseDay(today)}
          >
            <img width="23" src="/mark.svg" alt="" />
            日々ログ
          </button>
          <span className="header-div" />
          <button className="search-btn" onClick={openSearch} aria-label="記録を検索">
            <Search size={17} />
            <span>記録を検索</span>
            <kbd>⌘ K</kbd>
          </button>
          <span className="push" />
          <button
            className="btn top-import t-press t-focus-ring"
            aria-label="履歴を取り込む"
            onClick={() => setModal('import')}
          >
            <Download size={16} />
            <span>履歴を取り込む</span>
          </button>
          <button className="btn dark top-add t-press t-focus-ring" onClick={() => setModal('new')}>
            <Plus size={18} />
            記録を追加
          </button>
        </header>
        <div className="content">
          <section className={'hero' + (page === 'day' ? '' : ' other')}>
            <div className="day-copy">
              {page === 'day' && selected.slice(0, 4) !== today.slice(0, 4) && (
                <div className="year">{selected.slice(0, 4)}年</div>
              )}
              <div className="date-line">
                <h1>{title}</h1>
                {page === 'day' && (
                  <>
                    <span className="weekday">{weekday[asDate(selected).getDay()]}曜日</span>
                    <div className="shift">
                      <button
                        className="icon t-press t-press--icon"
                        aria-label="前の日"
                        onClick={() => chooseDay(offset(selected, -1))}
                      >
                        <ChevronLeft />
                      </button>
                      <button
                        className="icon t-press t-press--icon"
                        aria-label="次の日"
                        onClick={() => chooseDay(offset(selected, 1))}
                      >
                        <ChevronRight />
                      </button>
                    </div>
                    {selected !== today && (
                      <button className="today-btn" onClick={() => chooseDay(today)}>
                        今日
                      </button>
                    )}
                  </>
                )}
              </div>
              <div className="metrics">
                {labels.map((s) => (
                  <button
                    className={'metric' + (status === s ? ' chosen' : '')}
                    key={s}
                    aria-pressed={s === status}
                    onClick={() => setStatus(s === status ? null : s)}
                  >
                    <StatusIcon status={s} />
                    {statuses[s]}
                    <b>{base.filter((r) => r.status === s).length}</b>
                  </button>
                ))}
              </div>
            </div>
            {page === 'day' && selected <= today ? (
              <PlaceHero state={state} date={selected} edit={() => setModal('place')} />
            ) : (
              <Artwork
                className="landscape"
                date={page === 'day' ? selected : today}
                place={state.landscapes.home?.place}
              />
            )}
          </section>
          {page === 'day' && selected <= today && (
            <DayHeading page={state.days[selected]} today={selected === today} edit={setModal} />
          )}
          <div className="timeline-head">
            <h2>{page === 'day' ? 'タイムライン' : '記録一覧'}</h2>
            <span className="quantity">{visible.length}件</span>
            {demo && (
              <button className="mobile sample mobile-sample" onClick={toggle}>
                サンプル
              </button>
            )}
            <span className="push" />
            <div className="selector" ref={popover}>
              <button
                aria-expanded={filters}
                className={'text-btn' + (status || source ? ' filtered' : '')}
                aria-label="絞り込み"
                onClick={() => setFilters(!filters)}
              >
                <SlidersHorizontal size={15} />
                <span>{status || source ? '絞り込み中' : '絞り込み'}</span>
              </button>
              {filters && (
                <div className="popover stack">
                  <label>
                    状態
                    <select
                      value={status || ''}
                      onChange={(e) => setStatus((e.target.value as Status) || null)}
                    >
                      <option value="">すべて</option>
                      {labels.map((s) => (
                        <option key={s} value={s}>
                          {statuses[s]}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    記録元
                    <select value={source} onChange={(e) => setSource(e.target.value)}>
                      <option value="">すべて</option>
                      {[...new Set(base.map((r) => r.source))].map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                  </label>
                  <div className="form-row">
                    <button className="btn plain" onClick={clearFilters}>
                      解除
                    </button>
                    <button className="btn dark" onClick={() => setFilters(false)}>
                      閉じる
                    </button>
                  </div>
                </div>
              )}
            </div>
            <button className="text-btn" onClick={() => setAscending(!ascending)}>
              {ascending ? <ArrowUpNarrowWide size={16} /> : <ArrowDownWideNarrow size={16} />}
              {ascending ? '古い順' : '新しい順'}
            </button>
          </div>
          <div className="timeline">
            {visible.slice(0, limit).map((r, i) => {
              const group = page !== 'day' && (i === 0 || r.date !== visible[i - 1].date);
              return (
                <div className="moment" key={r.id}>
                  {group && (
                    <button className="group-day" onClick={() => chooseDay(r.date)}>
                      <CalendarDays size={15} />
                      {dateLabel(r.date, true)}（{weekday[asDate(r.date).getDay()]}）
                      <ChevronRight size={13} />
                    </button>
                  )}
                  <div
                    className={
                      'row' + (i === visible.length - 1 || visible[i + 1]?.date !== r.date ? ' last' : '')
                    }
                  >
                    <time dateTime={r.date + 'T' + r.time}>{r.time}</time>
                    <div className="rail">
                      <i />
                    </div>
                    <article>
                      <button className="card-main" aria-label={r.title} onClick={() => openRecord(r.id)}>
                        <div className="card-title">
                          <strong>{r.title}</strong>
                          <Badge status={r.status} />
                        </div>
                        {(r.summary || r.next) && <p>{r.summary || '次にすること　' + r.next}</p>}
                        <div className="metadata">
                          <Project name={r.project} projects={projects} />
                          <span className="divider" />
                          <Source name={r.source} />
                        </div>
                      </button>
                      <BookmarkButton item={r} change={change} />
                    </article>
                  </div>
                </div>
              );
            })}
            {visible.length > limit && (
              <button className="btn more" onClick={() => setLimit(limit + 50)}>
                さらに表示 <ChevronDown size={16} />
              </button>
            )}
            {!visible.length && (
              <div className="empty">
                <Inbox size={32} />
                <h3>
                  {source || status || page === 'search'
                    ? '該当する記録がありません'
                    : page === 'day'
                      ? 'この日の記録はまだありません'
                      : page === 'saved'
                        ? 'ブックマークはまだありません'
                        : page === 'archive'
                          ? 'アーカイブは空です'
                          : '記録はまだありません'}
                </h3>
                {source || status ? (
                  <button className="btn" onClick={clearFilters}>
                    絞り込みを解除
                  </button>
                ) : page === 'search' ? (
                  <button className="btn" onClick={openSearch}>
                    もう一度検索
                  </button>
                ) : page === 'saved' || page === 'archive' ? (
                  <button className="btn" onClick={() => go('all')}>
                    すべての記録を見る
                  </button>
                ) : (
                  <>
                    <p>短いメモを残すか、このMacにあるAIの会話を取り込めます。</p>
                    <div className="empty-buttons">
                      <button className="btn" onClick={() => setModal('import')}>
                        <Download size={16} />
                        履歴を取り込む
                      </button>
                      <button className="btn dark" onClick={() => setModal('new')}>
                        <Plus size={17} />
                        記録を追加
                      </button>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
          {canAsk && (
            <div className="ask-anchor">
              <AskBar placeholder={scope + 'についてAIに聞く…'} send={(q) => question(q)} />
            </div>
          )}
        </div>
      </main>
      {(modal === 'home' || modal === 'place') && (
        <PlaceDialog
          state={state}
          date={modal === 'home' ? today : selected}
          home={modal === 'home'}
          close={() => setModal(modal === 'home' ? 'settings' : null)}
          saved={(slot, landscape) => {
            setState({ ...state, landscapes: { ...state.landscapes, [slot]: landscape } });
            setModal(null);
          }}
        />
      )}
      {(modal === 'name' || modal === 'note') && (
        <DayEditor
          field={modal}
          today={selected === today}
          page={state.days[selected]}
          date={selected}
          demo={demo}
          hasRecords={base.length > 0}
          close={() => setModal(null)}
          saved={(updated) => {
            setState({ ...state, days: { ...state.days, [selected]: updated } });
            setModal(null);
          }}
        />
      )}
      {modal === 'new' && (
        <Editor
          initial={{ ...newDraft(draftDate), project: page === 'project' ? project : '' }}
          isDemo={demo}
          close={() => setModal(null)}
          save={(item) => create([item])}
          projects={projects}
        />
      )}
      {modal === 'import' && (
        <Importer
          demo={demo}
          initialDate={draftDate > today ? today : draftDate}
          projects={projects}
          close={() => setModal(null)}
          create={create}
        />
      )}
      {modal === 'memories' && (
        <Memories
          close={() => setModal(null)}
          quote={() => setModal('quote')}
          book={dates.length ? () => setModal('book') : undefined}
          random={candidates.length ? openRandomDay : undefined}
        />
      )}
      {modal === 'book' && (
        <Yearbook
          dates={dates}
          state={state}
          initialYear={selected.slice(0, 4)}
          close={() => setModal(null)}
          open={chooseDay}
        />
      )}
      {modal === 'quote' && <MemoryQuote state={state} view={openRecord} close={() => setModal(null)} />}
      {modal === 'search' && (
        <Dialog label="記録を検索" close={() => setModal(null)} kind="small">
          <form
            className="dialog-body stack"
            onSubmit={(e) => {
              e.preventDefault();
              void search();
            }}
          >
            <input
              data-first
              maxLength={200}
              type="search"
              placeholder="作業名、プロジェクト、詳細、ログなど"
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
            <button className="btn dark t-press" disabled={!text.trim()}>
              <Search size={15} />
              すべての日付から検索
            </button>
          </form>
        </Dialog>
      )}
      {modal === 'settings' && (
        <Settings
          linked={(artist) => setState((s) => (s ? { ...s, artist } : s))}
          home={() => setModal('home')}
          state={state}
          notice={notice}
          close={() => setModal(null)}
          toggle={toggle}
          archive={() => go('archive')}
        />
      )}
      {ask && (
        <AskDialog
          context={ask}
          key={ask.records.map((r) => r.id).join(',')}
          notice={notice}
          close={() => setAsk(null)}
          view={openRecord}
        />
      )}
      {detail && (
        <Detail
          key={detail.id}
          initial={detail}
          projects={projects}
          change={change}
          notice={notice}
          close={() => setDetail(null)}
          ask={(item) => question('', [item], item.title)}
        />
      )}
      {toast && (
        <div ref={toastRef} popover="manual" className="toast" role="status">
          {toast}
        </div>
      )}
    </div>
  );
}
document.addEventListener('touchstart', () => {}, { passive: true });
createRoot(document.getElementById('root')!).render(<App />);
