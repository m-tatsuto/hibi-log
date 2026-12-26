import { useState, type FormEvent } from 'react';
import { AgentChoice } from './Illustrator';
import { Artwork, MemoPlace } from './Place';
import { weatherLabel } from './Weather';
import { placeLabel } from '../server/place.mjs';
import { MapPin } from 'lucide-react';
import { Story } from './Story';
import {
  Archive,
  ArchiveRestore,
  ArrowLeft,
  Bookmark,
  ChevronRight,
  CircleHelp,
  Copy,
  Download,
  FileText,
  FileUp,
  Pencil,
  Sparkles,
} from 'lucide-react';
import {
  api,
  asDate,
  Badge,
  dateLabel,
  day,
  Dialog,
  download,
  labels,
  Project,
  Source,
  sources,
  StatusIcon,
  statuses,
  weekday,
  type Draft,
  type Entry,
  type RecordHead,
  type State,
} from './common';

type Notice = (message: string) => void;
type Change = (item: RecordHead, changes: Partial<Draft>) => Promise<Entry>;
type Save = (draft: Draft) => Promise<void>;

export function Editor({
  initial,
  close,
  save,
  projects,
  editing = false,
  importing = false,
  isDemo = false,
}: {
  initial: Draft;
  close: () => void;
  save: Save;
  projects: string[];
  editing?: boolean;
  importing?: boolean;
  isDemo?: boolean;
}) {
  const original = useState(initial)[0];
  const [item, setItem] = useState(original);
  const [generating, setGenerating] = useState(false);
  const [suggestion, suggest] = useState<Pick<Draft, 'title' | 'summary' | 'next'> | null>(null);
  const [aiError, setAiError] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (fields: Partial<Draft>) => setItem({ ...item, ...fields });
  async function summarize() {
    setGenerating(true);
    setAiError('');
    try {
      suggest(await api<Draft>('summarize', item));
    } catch (e) {
      setAiError((e as Error).message);
    } finally {
      setGenerating(false);
    }
  }
  const assistant = (
    <div className="draft-help">
      <button
        type="button"
        className="btn"
        disabled={generating || busy || !(item.logs.trim() || item.details.trim())}
        onClick={summarize}
      >
        <Sparkles size={15} />
        {generating ? 'このMacで作成中…' : '端末内AIでログを要約'}
      </button>
      {aiError && <p className="error">{aiError}</p>}
      {suggestion && (
        <section className="proposal">
          <h4>{suggestion.title}</h4>
          <p>{suggestion.summary}</p>
          {suggestion.next && <p>次にすること　{suggestion.next}</p>}
          <p className="hint">作業名と到達点に反映します。状態と元のログは変わりません。</p>
          <button
            className="btn dark"
            type="button"
            onClick={(e) => {
              set({ ...suggestion, next: item.next || suggestion.next });
              suggest(null);
              e.currentTarget.closest('.dialog-body')?.scrollTo(0, 0);
            }}
          >
            下書きを反映
          </button>
          <button className="btn plain" type="button" onClick={() => suggest(null)}>
            使わない
          </button>
        </section>
      )}
    </div>
  );
  function cancel() {
    if (busy) return;
    if (
      JSON.stringify(item) !== JSON.stringify(original) &&
      !window.confirm('入力中の内容を破棄して閉じますか？')
    )
      return;
    close();
  }
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!item.title.trim()) return setError('作業名を入力してください。');
    setBusy(true);
    setError('');
    try {
      await save(item);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }
  return (
    <Dialog label={importing ? '取り込み内容の確認' : editing ? '記録を編集' : '記録を追加'} close={cancel}>
      <form onSubmit={submit}>
        <div className="dialog-body stack">
          {isDemo && (
            <p className="hint">
              {editing
                ? 'この変更はサンプルにのみ反映されます。'
                : '保存すると、自分の記録に切り替わります。サンプルは設定から再表示できます。'}
            </p>
          )}
          {importing && assistant}
          <label>
            作業名
            <input
              required
              maxLength={180}
              value={item.title}
              data-first
              onChange={(e) => set({ title: e.target.value })}
              placeholder="何をしましたか？"
            />
          </label>
          <div className="form-row">
            <label>
              日付
              <input
                required
                type="date"
                value={item.date}
                onChange={(e) => set({ date: e.target.value })}
                readOnly={importing}
              />
            </label>
            <label>
              時刻
              <input type="time" required value={item.time} onChange={(e) => set({ time: e.target.value })} />
            </label>
          </div>
          <div className="form-row">
            <label>
              プロジェクト
              <input
                placeholder="未分類"
                list="projects"
                maxLength={80}
                value={item.project}
                onChange={(e) => set({ project: e.target.value })}
              />
            </label>
            <datalist id="projects">
              {projects.map((project) => (
                <option key={project}>{project}</option>
              ))}
            </datalist>
            <label>
              記録元
              <select
                value={sources.includes(item.source) ? item.source : 'other'}
                onChange={(e) => set({ source: e.target.value === 'other' ? '' : e.target.value })}
              >
                {sources.map((s) => (
                  <option key={s}>{s}</option>
                ))}
                <option value="other">その他</option>
              </select>
            </label>
          </div>
          {!sources.includes(item.source) && (
            <label>
              記録元の名前
              <input
                placeholder="ツール名"
                maxLength={50}
                value={item.source}
                onChange={(e) => set({ source: e.target.value })}
              />
            </label>
          )}
          <fieldset>
            <legend>状態</legend>
            <div className="status-choices">
              {labels.map((s) => (
                <button
                  key={s}
                  type="button"
                  className={s}
                  aria-pressed={item.status === s}
                  onClick={() => set({ status: s })}
                >
                  <StatusIcon status={s} />
                  {statuses[s]}
                </button>
              ))}
            </div>
          </fieldset>
          <label>
            どこまで進んだか
            <textarea
              rows={2}
              maxLength={650}
              value={item.summary}
              placeholder="一覧に表示する短いメモ"
              onChange={(e) => set({ summary: e.target.value })}
            />
          </label>
          <label>
            次にすること
            <input
              maxLength={1500}
              value={item.next}
              onChange={(e) => set({ next: e.target.value })}
              placeholder="再開するときの最初の一歩"
            />
          </label>
          <MemoPlace
            place={item.place}
            date={item.date}
            set={(place) => set({ place })}
            demo={isDemo}
            weather={item.weather}
            choose={(weather) => set({ weather })}
          />
          <details open={!!(original.details || original.logs || importing)} className="extra">
            <summary>詳細・ログを残す</summary>
            <label>
              詳細
              <textarea
                rows={5}
                maxLength={30000}
                value={item.details}
                placeholder="背景、判断の理由、確認したこと、関連リンクなど"
                onChange={(e) => set({ details: e.target.value })}
              />
            </label>
            <label>
              ログ
              <textarea
                rows={6}
                maxLength={150000}
                value={item.logs}
                placeholder="AIとのやり取りや検証結果を貼り付けられます"
                onChange={(e) => set({ logs: e.target.value })}
              />
            </label>
            <p className="hint">詳細とログもAIの参照対象です。パスワードや秘密情報は除いてください。</p>
            {!importing && assistant}
          </details>
        </div>
        <div className="dialog-foot">
          {error && (
            <span className="error" role="alert">
              {error}
            </span>
          )}
          <button type="button" className="btn plain" onClick={cancel}>
            キャンセル
          </button>
          <button type="submit" className="btn dark t-press" disabled={busy}>
            {busy ? '保存中…' : importing ? '変更を反映' : '保存する'}
          </button>
        </div>
      </form>
    </Dialog>
  );
}

export function BookmarkButton({ item, change }: { item: RecordHead; change: Change }) {
  return (
    <button
      className={'icon mark t-press t-press--icon' + (item.bookmarked ? ' marked' : '')}
      aria-label={item.bookmarked ? 'ブックマークを解除' : 'ブックマークに追加'}
      aria-pressed={!!item.bookmarked}
      onClick={() => void change(item, { bookmarked: !item.bookmarked }).catch(() => {})}
    >
      <Bookmark size={18} fill={item.bookmarked ? 'currentColor' : 'none'} />
    </button>
  );
}
export function Detail({
  initial,
  close,
  change,
  projects,
  ask,
  notice,
}: {
  initial: Entry;
  close: () => void;
  change: Change;
  projects: string[];
  ask: (entry: Entry) => void;
  notice: Notice;
}) {
  const [item, setItem] = useState(initial);
  const [trail, setTrail] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);
  async function turn(id: string, previous: string[]) {
    setBusy(true);
    try {
      const next = await api<Entry>('story', { id, demo: item.demo, open: true });
      setItem(next);
      setTrail(previous);
    } catch (e) {
      notice((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const update: Change = async (entry, patch) => {
    setBusy(true);
    try {
      const next = await change(entry, patch);
      setItem(next);
      return next;
    } finally {
      setBusy(false);
    }
  };
  if (editing)
    return (
      <Editor
        initial={item}
        projects={projects}
        isDemo={item.demo}
        editing
        close={() => setEditing(false)}
        save={async (draft) => {
          await update(item, draft);
          setEditing(false);
          notice('編集を保存しました');
        }}
      />
    );
  async function copy() {
    try {
      const text = await api<string>('export', { ids: [item.id] });
      await navigator.clipboard.writeText(text);
      notice('詳細とログをAI用にコピーしました');
    } catch (e) {
      notice('コピーできませんでした。ブラウザのクリップボード設定をご確認ください。');
    }
  }
  return (
    <Dialog key={item.id} label="記録の詳細" close={close} kind="detail">
      <div className="dialog-body" inert={busy}>
        {trail.length > 0 && (
          <button className="text-btn" onClick={() => turn(trail[trail.length - 1], trail.slice(0, -1))}>
            <ArrowLeft size={15} /> 前の記録に戻る
          </button>
        )}
        {(item.place || weatherLabel(item.weather)) && (
          <div className="place-record">
            <Artwork className="memo-art" date={item.date} place={item.place} weather={item.weather} />
            {item.place && <MapPin size={13} />}
            {[item.place && placeLabel(item.place), weatherLabel(item.weather)].filter(Boolean).join(' ・ ')}
          </div>
        )}
        <div className="detail-meta">
          {dateLabel(item.date, true)}（{weekday[asDate(item.date).getDay()]}） {item.time}
          <Badge status={item.status} />
          <span className="push" />
          <BookmarkButton item={item} change={update} />
        </div>
        <h3>{item.title}</h3>
        <div className="metadata">
          <Project name={item.project} projects={projects} />
          <span className="divider" />
          <Source name={item.source} />
        </div>
        {item.summary && (
          <div className="note">
            <h4>どこまで進んだか</h4>
            <p>{item.summary}</p>
          </div>
        )}
        {item.next && (
          <div className="note next-block">
            <h4>次にすること</h4>
            <p>{item.next}</p>
          </div>
        )}
        {item.sourceId && !item.archived && (
          <Story key={item.revision} item={item} open={(id) => turn(id, [...trail, item.id])} />
        )}
        {item.details && (
          <div className="note">
            <h4>詳細</h4>
            <p>{item.details}</p>
          </div>
        )}
        {item.logs && (
          <details className="extra">
            <summary>
              <FileText size={15} /> ログを表示
            </summary>
            <pre>{item.logs}</pre>
          </details>
        )}
        {!item.details && !item.logs && <p className="hint">編集から詳しい経緯やログを追加できます。</p>}
      </div>
      <div className="dialog-foot" inert={busy}>
        <button
          className="icon"
          aria-label={item.archived ? '記録を戻す' : 'アーカイブ'}
          title={item.archived ? '記録を戻す' : 'アーカイブ'}
          onClick={async () => {
            try {
              await update(item, { archived: !item.archived });
              close();
              notice(item.archived ? '記録を戻しました' : 'アーカイブに移動しました');
            } catch {}
          }}
        >
          {item.archived ? <ArchiveRestore size={18} /> : <Archive size={18} />}
        </button>
        <span className="push" />
        <button className="btn plain" onClick={() => setEditing(true)}>
          <Pencil size={15} />
          編集
        </button>
        {!item.archived && (
          <>
            <button className="btn" onClick={copy}>
              <Copy size={15} />
              AI用にコピー
            </button>
            <button className="btn dark t-press" onClick={() => ask(item)}>
              <Sparkles size={16} />
              AIに聞く
            </button>
          </>
        )}
      </div>
    </Dialog>
  );
}

export function Importer({
  demo,
  initialDate,
  projects,
  close,
  create,
}: {
  demo: boolean;
  initialDate: string;
  projects: string[];
  close: () => void;
  create: (list: Draft[]) => Promise<void>;
}) {
  const [date, setDate] = useState(initialDate);
  const [codex, setCodex] = useState(true),
    [claude, setClaude] = useState(true);
  const [items, setItems] = useState<Draft[] | null>(null);
  const [picked, pick] = useState<number[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [index, setIndex] = useState<number | null>(null);
  const reset = () => {
    setItems(null);
    pick([]);
    setError('');
  };
  async function preview() {
    reset();
    setBusy(true);
    try {
      setItems(await api<Draft[]>('preview', { date, codex, claude }));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function save() {
    if (!items) return;
    setBusy(true);
    try {
      await create(picked.map((i) => items[i]));
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }
  if (index !== null && items)
    return (
      <Editor
        initial={items[index]}
        isDemo={demo}
        importing
        projects={projects}
        close={() => setIndex(null)}
        save={async (item) => {
          setItems(items.map((it, i) => (i === index ? item : it)));
          if (!picked.includes(index)) pick([...picked, index]);
          setIndex(null);
        }}
      />
    );
  return (
    <Dialog label="履歴を取り込む" close={close}>
      <div className="dialog-body stack">
        <p className="hint">
          このMacにある会話から、指定した日の依頼と回答を抜粋します。外部への送信はありません。
        </p>
        <label>
          取り込む日付
          <input
            type="date"
            value={date}
            max={day()}
            required
            disabled={busy}
            onChange={(e) => {
              setDate(e.target.value);
              reset();
            }}
          />
        </label>
        <div className="checks">
          <label>
            <input
              type="checkbox"
              checked={codex}
              disabled={busy}
              onChange={(e) => {
                setCodex(e.target.checked);
                reset();
              }}
            />
            Codex
          </label>
          <label>
            <input
              type="checkbox"
              checked={claude}
              disabled={busy}
              onChange={(e) => {
                setClaude(e.target.checked);
                reset();
              }}
            />
            Claude Code
          </label>
        </div>
        {items === null ? (
          <button
            className="btn"
            disabled={busy || !date || date > day() || (!codex && !claude)}
            onClick={preview}
          >
            <FileUp size={16} />
            {busy ? '読み込み中…' : 'この日の履歴を読み込む'}
          </button>
        ) : items.length === 0 ? (
          <p className="hint">
            新しく取り込める履歴は見つかりませんでした。保存時から変化のない会話は除いています。
          </p>
        ) : (
          <>
            <p className="hint">
              候補は最大60件です。長い履歴は一部省略されます。行を開いて、機密情報や作業の状態を確認・編集できます。続きがある会話は、前の記録を残して別の記録として保存します。
            </p>
            <div className="results">
              {items.map((item, i) => (
                <div className="import-row" key={item.sourceId}>
                  <input
                    type="checkbox"
                    aria-label={item.title}
                    checked={picked.includes(i)}
                    onChange={() => pick(picked.includes(i) ? picked.filter((j) => j !== i) : [...picked, i])}
                  />
                  <button className="result" onClick={() => setIndex(i)}>
                    <span>
                      <small>
                        {item.continued ? '続き ・ ' : ''}
                        {item.time}　{item.source}　{item.project}　{statuses[item.status]}
                      </small>
                      <strong>{item.title}</strong>
                      <span>{item.summary}</span>
                    </span>
                    <ChevronRight size={17} />
                  </button>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
      <div className="dialog-foot">
        {error && (
          <span role="alert" className="error">
            {error}
          </span>
        )}
        <button className="btn plain" onClick={close}>
          キャンセル
        </button>
        <button className="btn dark t-press" disabled={!picked.length || busy} onClick={save}>
          {picked.length}件を取り込む
        </button>
      </div>
    </Dialog>
  );
}

export function Settings({
  linked,
  home,
  close,
  state,
  toggle,
  archive,
  notice,
}: {
  close: () => void;
  state: State;
  home: () => void;
  linked: (artist: string) => void;
  toggle: () => void;
  archive: () => void;
  notice: Notice;
}) {
  const [status, setStatus] = useState('');
  const ids = state.entries.filter((r) => !r.archived).map((r) => r.id);
  return (
    <Dialog label="設定" close={close} kind="settings">
      <div className="dialog-body stack">
        <div>
          <h4>表示する記録</h4>
          <p className="hint">
            サンプルと自分の記録は別々に保存されます。新しい作業は自分の記録に、一日の名前とひとことは表示中の日記に保存されます。
          </p>
        </div>
        <button className="setting-row" onClick={toggle}>
          サンプルを表示
          <span role="switch" aria-checked={state.demo} className="switch" />
        </button>
        <button className="setting-row" onClick={home} aria-label="住んでいる場所">
          <MapPin size={17} />
          <span>住んでいる場所</span>
          <span className="push" />
          <small className="place-summary">
            {state.landscapes.home?.place ? placeLabel(state.landscapes.home.place) : '未設定'}
          </small>
          <ChevronRight size={17} />
        </button>
        <AgentChoice state={state} linked={linked} />
        <button className="setting-row" onClick={archive}>
          <Archive size={17} />
          アーカイブ
          <span className="push" />
          <ChevronRight size={17} />
        </button>
        <div>
          <h4>このMac内に保存</h4>
          <p className="hint">
            アプリのデータは「ライブラリ」内の Application Support / HibiLog
            に保存されます。AIへの質問は端末内だけで処理します。
          </p>
        </div>
        <button
          className="setting-row"
          onClick={async () => {
            try {
              const model = await api<{ available: boolean; reason: string }>('model');
              setStatus(model.available ? 'このMacでAppleの端末内AIが利用できます。' : model.reason);
            } catch {
              setStatus('利用状況を確認できませんでした。');
            }
          }}
        >
          <CircleHelp size={17} />
          端末内AIの利用状況を確認
          <span className="push" />
          <ChevronRight size={17} />
        </button>
        {status && <span className="hint">{status}</span>}
        <button
          className="setting-row"
          disabled={!ids.length && !Object.values(state.days).some((d) => d.title || d.note)}
          onClick={async () => {
            try {
              download(await api<string>('export-all', { demo: state.demo }), '日々ログ-' + day() + '.md');
              notice('Markdownを書き出しました');
            } catch (e) {
              notice((e as Error).message);
            }
          }}
        >
          <Download size={17} />
          {state.demo ? 'サンプル' : '自分の記録'}をすべて書き出す（{ids.length}件）
        </button>
        <p className="hint">
          書き出しには一日の名前、ひとこと、作業の詳細とログを含みます。アーカイブは含まれません。
        </p>
      </div>
    </Dialog>
  );
}
