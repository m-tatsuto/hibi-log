import { localDay } from './sample.mjs';
import { InputError } from './store.mjs';

function openingWords(row, demo) {
  // Only the opening speaker is unambiguous in a flattened log. A later
  // "[hh:mm] 自分" could be part of the assistant's reply or a pasted example.
  const origin = /^(codex|claude):(\d{4}-\d\d-\d\d):[a-f0-9]{24}:[a-f0-9]{16}$/.exec(row.sourceId);
  if (
    !demo &&
    (!origin || origin[2] !== row.date || (origin[1] === 'codex' ? 'Codex' : 'Claude Code') !== row.source)
  )
    return;
  const first =
    /^(?:（セッションの冒頭と末尾から抜粋）\n\n)?\[([01]\d:[0-5]\d|2[0-3]:[0-5]\d)\] 自分\n([^\r\n]+)/.exec(
      row.logs,
    );
  if (!first) return;
  const text = first[2].trim().split(/(?<=[。！？])/u, 1)[0];
  if (
    text.length < 4 ||
    text.length > 120 ||
    /^(?:[#<[/~>`{]|Message Type:|This session is being continued)/i.test(text) ||
    /[<>]|［(?:コード省略|秘密鍵省略|URL|パス|メール|機密情報省略|伏字)］|AGENTS\.md/i.test(text)
  )
    return;
  return { id: row.id, date: row.date, time: first[1], source: row.source, text };
}

export function memoryQuote(store, { demo, previous }) {
  if (demo !== store.isDemo()) throw new InputError('表示が変わりました。画面を更新してください。', 409);
  // Only read the short openings of saved logs. Don't reopen session files
  // or return the whole conversation to the browser.
  const seen = new Set();
  let picked,
    fallback,
    count = 0;
  for (const row of store.pastLogs(demo, localDay())) {
    const quote = openingWords(row, demo);
    if (!quote || seen.has(quote.text)) continue;
    seen.add(quote.text);
    if (quote.text === previous) fallback = quote;
    else if (Math.random() < 1 / ++count) picked = quote;
  }
  const quote = picked || fallback;
  return quote ? { ...quote, more: seen.size > 1 } : null;
}
