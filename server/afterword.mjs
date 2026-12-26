import { InputError } from './store.mjs';
import { statuses } from './recall.mjs';

// Use only the work shown on the open book's pages. No logs, private diary lines, or hidden entries.
export async function afterword(store, { ids, demo, year }, generate) {
  if (demo !== store.isDemo()) throw new InputError('表示が変わりました。画面を更新してください。', 409);
  if (
    typeof year !== 'string' ||
    !/^\d{4}$/.test(year) ||
    !Array.isArray(ids) ||
    !ids.length ||
    ids.length > 4 ||
    new Set(ids).size !== ids.length ||
    ids.some((id) => typeof id !== 'string')
  )
    throw new InputError('年の本の記録を確認してください。');
  const entries = ids.map((id) => store.get(id)).sort((a, b) => a.date.localeCompare(b.date));
  if (entries.some((entry) => entry.archived || entry.demo !== demo || !entry.date.startsWith(year + '-')))
    throw new InputError('記録が変わりました。画面を更新してください。', 409);
  const evidence = entries.map(({ date, title, summary, status }, i) => ({
    index: i + 1,
    text: [date, title, statuses[status], summary].join(' '),
  }));
  const { answer } = await generate(
    '日記のあとがきを、やわらかな日本語で二、三文、120字以内で書いてください。最初の記録の具体的な言葉から始め、最後の記録でどこまで進んだかを結びにしてください。途中の出来事は省いても構いません。年や日付の数字、見出し、箇条書きは不要です。予定を実績にせず、感情や因果関係を想像で補わないでください。',
    evidence,
  );
  return { text: answer.replace(/(?:\s*\[\d+\])+\s*$/u, '').trim() };
}
