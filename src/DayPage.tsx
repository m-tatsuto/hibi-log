import { useState } from 'react';
import { Feather, Sparkles } from 'lucide-react';
import { api, dateLabel, Dialog, type DayPage } from './common';
import './day-page.css';

export function DayHeading({ page, edit }: { page?: DayPage; edit: () => void }) {
  return (
    <section className="day-heading">
      <button className={page?.title ? 'written day-title' : ''} onClick={edit}>
        <Feather size={15} />
        <span>{page?.title || '一日に名前をつける'}</span>
      </button>
    </section>
  );
}

export function DayEditor({
  page,
  date,
  demo,
  hasRecords,
  close,
  saved,
}: {
  page?: DayPage;
  date: string;
  demo: boolean;
  hasRecords: boolean;
  close: () => void;
  saved: (page: DayPage) => void;
}) {
  const [value, setValue] = useState(page?.title || '');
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
      saved(await api<DayPage>('day', { date, demo, title: value, revision: page?.revision ?? 0 }));
    } catch (e) {
      setError((e as Error).message);
      setSaving(false);
    }
  }
  return (
    <Dialog label="一日に名前をつける" kind="small" close={() => !saving && close()}>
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
              aria-label="一日の名前"
              maxLength={60}
              value={value}
              placeholder="どんな一日でしたか"
              onChange={(e) => setValue(e.target.value)}
            />
          </label>
          {hasRecords && !proposal && (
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
          <button className="btn dark t-press" disabled={saving || value.trim() === (page?.title || '')}>
            {value.trim() ? 'この名前にする' : '名前を消す'}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
