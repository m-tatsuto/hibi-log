import { useState } from 'react';
import { Feather, PenLine, Sparkles } from 'lucide-react';
import { api, dateLabel, Dialog, type DayPage } from './common';
import './day-page.css';

type Field = 'name' | 'note';
export function DayHeading({
  page,
  today,
  edit,
}: {
  page?: DayPage;
  today: boolean;
  edit: (field: Field) => void;
}) {
  return (
    <section className="day-heading">
      <button className={page?.title ? 'written day-title' : ''} onClick={() => edit('name')}>
        <Feather size={15} />
        <span>{page?.title || '一日に名前をつける'}</span>
      </button>
      <button className={page?.note ? 'written day-note' : ''} onClick={() => edit('note')}>
        <PenLine size={14} />
        <span>{page?.note || (today ? '今日のひとこと' : 'この日のひとこと')}</span>
      </button>
    </section>
  );
}

export function DayEditor({
  page,
  date,
  field,
  today,
  demo,
  hasRecords,
  close,
  saved,
}: {
  page?: DayPage;
  date: string;
  field: Field;
  today: boolean;
  demo: boolean;
  hasRecords: boolean;
  close: () => void;
  saved: (page: DayPage) => void;
}) {
  const writing = field === 'note';
  const original = (writing ? page?.note : page?.title) || '';
  const [value, setValue] = useState(original);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [thinking, setThinking] = useState(false);
  const [proposal, setProposal] = useState('');
  async function propose() {
    setError('');
    setThinking(true);
    try {
      const result = await api<{ title?: string; reason?: string }>('day-title', { date, demo });
      setProposal(result.title || '');
      setError(result.reason || '');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setThinking(false);
    }
  }
  async function save() {
    setSaving(true);
    setError('');
    try {
      saved(
        await api<DayPage>('day', {
          date,
          demo,
          title: writing ? page?.title || '' : value,
          note: writing ? value : page?.note,
          revision: page?.revision ?? 0,
        }),
      );
    } catch (e) {
      setError((e as Error).message);
      setSaving(false);
    }
  }
  return (
    <Dialog
      label={writing ? (today ? '今日のひとこと' : 'この日のひとこと') : '一日に名前をつける'}
      kind="small"
      close={() => !saving && close()}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        <div className="dialog-body stack">
          <label>
            {dateLabel(date, true)}
            {demo && '　サンプルに保存'}
            <input
              data-first
              aria-label={writing ? 'ひとこと' : '一日の名前'}
              maxLength={writing ? 200 : 60}
              value={value}
              placeholder={writing ? '覚えておきたいことを、ひとこと' : 'どんな一日でしたか'}
              onChange={(e) => setValue(e.target.value)}
            />
          </label>
          {!writing && hasRecords && !proposal && (
            <button type="button" className="btn t-press" disabled={thinking || saving} onClick={propose}>
              <Sparkles size={15} />
              {thinking ? 'この日の記録を読んでいます…' : '端末内AIに名前を聞く'}
            </button>
          )}
          {proposal && (
            <div className="day-proposal" aria-live="polite">
              <p className="hint">この日の作業から、端末内AIの提案</p>
              <p>{proposal}</p>
              <button type="button" className="btn" onClick={() => setValue(proposal)}>
                この案を使う
              </button>
            </div>
          )}
          {error && (
            <p role="alert" className="error">
              {error}
            </p>
          )}
        </div>
        <div className="dialog-foot">
          <button className="btn" type="button" disabled={saving} onClick={close}>
            キャンセル
          </button>
          <button className="btn dark t-press" disabled={saving || value.trim() === original}>
            {writing
              ? value.trim()
                ? '書き留める'
                : 'ひとことを消す'
              : value.trim()
                ? 'この名前にする'
                : '名前を消す'}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
