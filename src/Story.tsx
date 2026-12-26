import { useEffect, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { api, Badge, dateLabel, type Entry } from './common';
import './story.css';

type Link = Pick<Entry, 'id' | 'date' | 'title' | 'status'>;

export function Story({ item, open }: { item: Entry; open: (id: string) => void }) {
  const [items, setItems] = useState<Link[]>([]);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    api<Link[]>('story', { id: item.id, demo: item.demo })
      .then((rows) => active && setItems(rows))
      .catch((e) => active && setError(e.message));
    return () => {
      active = false;
    };
  }, [item.id, item.demo]);
  if (error)
    return (
      <p role="alert" className="error">
        {error}
      </p>
    );
  if (!items.length) return null;
  const link = (row: Link) => (
    <button key={row.id} onClick={() => open(row.id)}>
      <span>
        <time dateTime={row.date}>{dateLabel(row.date, item.date.slice(0, 4) !== row.date.slice(0, 4))}</time>
        {row.title}
      </span>
      <Badge status={row.status} />
      <ChevronRight size={16} aria-hidden />
    </button>
  );
  return (
    <section className="story" aria-label="その後の物語">
      <h4>
        その後の物語 <small>同じ会話の続き</small>
      </h4>
      {link(items[0])}
      {items.length > 1 && (
        <details>
          <summary>さらに日をたどる</summary>
          {items.slice(1).map(link)}
        </details>
      )}
    </section>
  );
}
