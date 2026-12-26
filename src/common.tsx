import type { Place, Weather } from '../server/place.mjs';
import { Check, CircleDashed, Pause, PenLine, Bot } from 'lucide-react';
import { useEffect, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';

export const statuses = { done: '完了', doing: '進行中', waiting: '保留' };
export type Status = keyof typeof statuses;
export type Draft = {
  place?: Place | null;
  weather?: Weather;
  date: string;
  time: string;
  project: string;
  source: string;
  sourceId?: string;
  continued?: boolean;
  title: string;
  summary: string;
  status: Status;
  next: string;
  details: string;
  logs: string;
  bookmarked?: boolean;
  archived?: boolean;
};
export type RecordHead = Omit<Draft, 'details' | 'logs'> & { id: string; revision: number; demo: boolean };
export type Entry = RecordHead & Draft;
export type DayPage = { title: string; note: string; revision: number };
export type Landscape = { weather?: Weather; picture?: string | null; place: Place | null; revision: number };
export type State = {
  artist: string;
  artists: { id: string; name: string; available: boolean }[];
  landscapes: Record<string, Landscape>;
  demo: boolean;
  entries: RecordHead[];
  days: Record<string, DayPage>;
};
export const labels = Object.keys(statuses) as Status[];
export const pad = (num: number) => String(num).padStart(2, '0');
export const day = (d = new Date()) => [d.getFullYear(), pad(d.getMonth() + 1), pad(d.getDate())].join('-');
export const asDate = (str: string) => new Date(str + 'T12:00:00');
export const weekday = ['日', '月', '火', '水', '木', '金', '土'];
export function offset(str: string, n: number) {
  const d = asDate(str);
  d.setDate(d.getDate() + n);
  return day(d);
}
export function dateLabel(str: string, year = false) {
  const d = asDate(str);
  return (year ? d.getFullYear() + '年' : '') + (d.getMonth() + 1) + '月' + d.getDate() + '日';
}
export function newDraft(date: string): Draft {
  const now = new Date();
  return {
    date,
    time: pad(now.getHours()) + ':' + pad(now.getMinutes()),
    project: '',
    source: '手入力',
    title: '',
    summary: '',
    status: 'doing',
    next: '',
    details: '',
    logs: '',
  };
}
export async function api<T>(route: string, data: unknown = {}): Promise<T> {
  const res = await fetch('/api/' + route, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Hibi': '1' },
    body: JSON.stringify(data),
  });
  const value = await res.json();
  if (!res.ok) throw new Error(value.error || '通信できませんでした。');
  return value;
}
export const sources = ['手入力', 'Codex', 'Claude Code', 'ChatGPT', 'Gemini', 'Cursor', 'GitHub Copilot'];
export function Source({ name }: { name: string }) {
  return (
    <span className="source">
      {name.startsWith('Claude') ? (
        <svg width="16" height="16" viewBox="0 0 20 20" aria-hidden>
          {Array.from({ length: 13 }, (_, i) => (
            <path
              key={i}
              transform={'rotate(' + (i * 360) / 13 + ' 10 10)'}
              d="M8.3 10L9 1Q10 0 11.4 1L10.8 10Z"
              fill="#da7853"
            />
          ))}
        </svg>
      ) : /^(ChatGPT|Codex)$/.test(name) ? (
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          aria-hidden
          fill="none"
          stroke="#474641"
          strokeWidth="1.65"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {[0, 60, 120, 180, 240, 300].map((n) => (
            <path
              key={n}
              transform={'rotate(' + n + ' 12 12)'}
              d="M9 13.72V5.7l5.55-3.18a5.8 5.8 0 0 1 7.06 7.98"
            />
          ))}
        </svg>
      ) : name === 'Gemini' ? (
        <svg width="16" height="16" viewBox="0 0 20 20">
          <path fill="#7385d9" d="M10 0 Q11 9 20 10 Q11 11 10 20 Q9 11 0 10 Q9 9 10 0" />
        </svg>
      ) : name === '手入力' ? (
        <PenLine size={14} />
      ) : (
        <Bot size={15} />
      )}
      {name}
    </span>
  );
}
const colors = ['#df9365', '#7199cb', '#78aa8f', '#a58dc4', '#c57d86', '#7cabab'];
export function Project({ name, projects }: { name: string; projects: string[] }) {
  const featured = ['モバイルアプリ', '業務効率化', 'Webサイト', 'リサーチ'];
  const idx = featured.includes(name)
    ? featured.indexOf(name)
    : [...name].reduce((hash, c) => (hash * 31 + c.charCodeAt(0)) % colors.length, 0);
  return (
    <span className="project">
      <i style={{ backgroundColor: colors[Math.max(0, idx) % colors.length] }} />
      <span>{name}</span>
    </span>
  );
}
export function StatusIcon({ status }: { status: Status }) {
  return (
    <span className={'status-icon ' + status}>
      {status === 'done' ? (
        <Check strokeWidth={3.5} />
      ) : status === 'waiting' ? (
        <Pause fill="currentColor" strokeWidth={3} />
      ) : (
        <CircleDashed />
      )}
    </span>
  );
}
export function Badge({ status }: { status: Status }) {
  return (
    <span className={'badge ' + status}>
      <StatusIcon status={status} />
      {statuses[status]}
    </span>
  );
}
export function Dialog({
  label,
  close,
  children,
  kind = '',
}: {
  label: string;
  close: () => void;
  children: ReactNode;
  kind?: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    const target = el.querySelector<HTMLElement>('[data-first]');
    target?.focus();
    return () => el.close();
  }, []);
  return (
    <dialog
      aria-label={label}
      className={kind}
      ref={dialog}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === dialog.current) close();
      }}
    >
      <div className="dialog-inner">
        <div className="dialog-top">
          <h2>{label}</h2>
          <button type="button" className="icon t-press t-press--icon" onClick={close} aria-label="閉じる">
            <X size={19} />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
export function download(text: string, filename: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/markdown;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
