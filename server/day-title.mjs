// Choose entries across the day, including the first and last, within the on-device context.
export async function suggestTitle(entries, generate) {
  const labels = { done: '完了', doing: '進行中', waiting: '保留' };
  const records = entries.filter((entry) => !entry.archived).reverse();
  const count = Math.min(records.length, 5);
  if (!count) return { reason: 'この日にはまだ作業の記録がありません。' };
  const evidence = Array.from({ length: count }, (_, i) => {
    const record = records[Math.round((i * (records.length - 1)) / Math.max(1, count - 1))];
    return {
      index: i + 1,
      text: [record.time, labels[record.status], record.title, record.summary].join(' '),
    };
  });
  const { answer } = await generate(
    'この一日を思い出せる、日記の短い題名を一つだけ。具体的な言葉を記録から選び「〜の日」のように日本語で20文字以内。気持ちを想像したり、予定を実績にしない。説明、見出し、かぎ括弧は不要。',
    evidence,
  );
  const title = answer
    .replace(/(?:\s*\[\d+\])+\s*$/u, '')
    .trim()
    .replace(/^「(.+)」$/u, '$1');
  if (!title || title.length > 60 || /[\r\n]/u.test(title)) {
    return { reason: '短い名前を提案できませんでした。自分で名前をつけられます。' };
  }
  return { title };
}
