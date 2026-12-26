// Point a local AI agent at this file to save a result or recall a selected record.
import { openStore, checkDate } from '../server/store.mjs';
import { localDay } from '../server/sample.mjs';
import { asMarkdown } from '../server/recall.mjs';

const [command, option] = process.argv.slice(2);
const store = openStore();
try {
  if (command === 'add') {
    let text = '';
    process.stdin.setEncoding('utf8');
    for await (const part of process.stdin) {
      text += part;
      if (text.length > 250000) throw new Error('入力サイズが上限を超えています。');
    }
    const data = JSON.parse(text);
    const now = new Date();
    const [id] = store.create([
      {
        date: localDay(now),
        time: now.toTimeString().slice(0, 5),
        status: 'doing',
        ...data,
      },
    ]);
    if (!id) throw new Error('取り込み済みです。');
    console.log(JSON.stringify({ id }));
  } else if (command === 'list' || command === 'search') {
    if (command === 'list' && option) checkDate(option);
    if (command === 'search' && !option) throw new Error('検索語を入力してください。');
    const rows = store
      .list(false, false, command === 'search' ? option : '')
      .filter((r) => !r.archived && (command === 'search' || r.date === (option || localDay())));
    console.log(JSON.stringify(rows.map(({ place, weather, ...record }) => record), null, 2));
  } else if (command === 'show' && option) {
    const item = store.get(option);
    if (item.demo || item.archived) throw new Error('表示中の個人記録に含まれていません。');
    console.log(asMarkdown([item]));
  } else {
    console.error('node scripts/journal.mjs list [YYYY-MM-DD] | search 検索語 | show ID | add < record.json');
    process.exitCode = 1;
  }
} catch (error) {
  console.error(error instanceof SyntaxError ? '入力はJSONで指定してください。' : error.message);
  process.exitCode = 1;
} finally {
  store.close();
}
