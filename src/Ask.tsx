import { useState, useEffect, useRef, type FormEvent } from 'react';
import { ArrowUp, ChevronRight, Copy, Sparkles } from 'lucide-react';
import { api, dateLabel, Dialog, type RecordHead } from './common';

type Answer = { answer: string; reason?: string; evidence: { id: string; index: number; text: string }[] };
export type AskContext = { records: RecordHead[]; question: string; scope: string };

export function AskBar({
  placeholder,
  send,
  initial = '',
  disabled = false,
  focus = false,
}: {
  placeholder: string;
  send: (q: string) => void;
  initial?: string;
  disabled?: boolean;
  focus?: boolean;
}) {
  const [q, setQ] = useState(initial);
  function submit(e: FormEvent) {
    e.preventDefault();
    if (disabled) return;
    send(q.trim());
    setQ('');
  }
  return (
    <form className="ask-bar" onSubmit={submit}>
      <Sparkles className="spark" size={21} strokeWidth={1.9} />
      <input
        data-first={focus ? 'yes' : undefined}
        autoComplete="off"
        value={q}
        maxLength={500}
        aria-label="AIへの質問"
        onChange={(e) => setQ(e.target.value)}
        placeholder={placeholder}
      />
      <button disabled={disabled} className="send t-press t-press--icon" aria-label="AIに聞く">
        <ArrowUp size={19} strokeWidth={2.4} />
      </button>
    </form>
  );
}
export function AskDialog({
  context,
  close,
  view,
  notice,
}: {
  context: AskContext;
  close: () => void;
  view: (id: string) => void;
  notice: (s: string) => void;
}) {
  const { question, records, scope } = context;
  const [turns, setTurns] = useState<Array<{ id: number; q: string; result?: Answer; err?: string }>>([]);
  const busy = !!turns.length && !(turns[0].result || turns[0].err);
  const counter = useRef(0);
  const ids = records.map((r) => r.id);
  async function submit(q: string) {
    if (!q || busy) return;
    const id = ++counter.current;
    setTurns((list) => [{ id, q }, ...list]);
    try {
      const result = await api<Answer>('ask', { question: q, ids });
      setTurns((list) => list.map((t) => (t.id === id ? { ...t, result } : t)));
    } catch (e) {
      setTurns((list) => list.map((t) => (t.id === id ? { ...t, err: (e as Error).message } : t)));
    }
  }

  // Start once after mounting, including when the question came from the day view.
  useEffect(() => {
    if (question && !counter.current) void submit(question);
  }, []);
  async function copy(q: string, result: Answer) {
    try {
      const text = await api<string>('export', { ids: result.evidence.map((r) => r.id), question: q });
      await navigator.clipboard.writeText(text);
      notice('質問と参照記録の詳細・ログをコピーしました');
    } catch {
      notice('コピーできませんでした。ブラウザの設定をご確認ください。');
    }
  }
  return (
    <Dialog label="AIに聞く" close={close} kind="ask-dialog">
      <div className="dialog-body stack">
        <p className="hint">
          {scope} ・ {records.length}件から質問ごとに関連する最大5件を参照します。
        </p>
        <AskBar focus send={submit} placeholder="記録について質問する…" disabled={busy} />
        {!turns.length && (
          <div className="suggestions">
            {(records.length === 1
              ? ['どこまで進んだ？', 'この方法を選んだ理由は？', '次にすることは？']
              : ['どんな作業をした？', '完了した作業は？', '次にすることは？']
            ).map((q) => (
              <button key={q} className="btn" onClick={() => submit(q)}>
                {q}
              </button>
            ))}
          </div>
        )}
        {turns.map(({ id, q, result, err }) => (
          <section className="turn" key={id}>
            <h4>{q}</h4>
            {err ? (
              <p className="error">{err}</p>
            ) : !result ? (
              <p role="status" className="hint">
                このMacで記録を確認しています…
              </p>
            ) : (
              <>
                <div className="answer">
                  <div className="answer-caption">
                    <Sparkles size={16} />
                    {result.answer ? '端末内AIの回答' : '関連する記録'}
                  </div>
                  <p>{result.answer || result.reason}</p>
                </div>
                <h5>参照した記録</h5>
                {result.evidence.map(({ id, index, text }) => {
                  const entry = records.find((r) => r.id === id);
                  return (
                    <div key={id} className="citation">
                      <button className="result" onClick={() => view(id)}>
                        <span>
                          <small>
                            [{index}]　{entry && dateLabel(entry.date)}　{entry?.project}
                          </small>
                          <strong>{entry?.title}</strong>
                        </span>
                        <ChevronRight size={17} />
                      </button>
                      <details>
                        <summary>参照箇所を見る</summary>
                        <pre>{text}</pre>
                      </details>
                    </div>
                  );
                })}
                <button className="btn plain" onClick={() => copy(q, result)}>
                  <Copy size={14} />
                  質問と参照記録をAI用にコピー
                </button>
              </>
            )}
          </section>
        ))}
        <p className="hint">
          外部へは送信しません。AIの回答には誤りが含まれることがあります。参照した記録でご確認ください。
        </p>
      </div>
    </Dialog>
  );
}
