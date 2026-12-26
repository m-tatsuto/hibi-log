import assert from 'node:assert/strict';

export async function readBook({ page, one, store, snap }) {
  const days = [
    [
      '2024-04-05',
      '湖の音を録る',
      '桟橋の下にマイクを向けた。波が板をたたく音が入った。',
      '波の音を、持ち帰りたくなった日',
      '花びらが桟橋の隙間にたまっていた。',
    ],
    ['2024-04-18', '朝の散歩', '帰り道に知らない花を見つけた。'],
    [
      '2024-07-18',
      '音の地図を試す',
      '湖の上に小さなピンを立てた。押すと、四月の波の音がした。',
      '地図から、波の音が聴こえた日',
      '夏の部屋で、春の湖を聴いている。',
    ],
    [
      '2024-10-11',
      '画面の整理',
      '迷わずに聴けるように、画面のボタンを一つだけ残した。',
      '丸いボタンをひとつ',
      '父なら、どこを押すだろう。',
    ],
    [
      '2024-12-26',
      '音の地図を贈る',
      '父に地図を送った。電話の向こうで「あの桟橋だな」と言っていた。',
      '湖の音を、贈る。',
      '電話の向こうで、波が鳴った。',
    ],
  ];
  store.create(
    days.map(([date, title, summary]) => ({ date, title, summary, time: '12:00', status: 'done' })),
  );
  for (const [date, , , title, note] of days) {
    if (title) store.saveDay({ date, title, note, demo: false, revision: 0 });
  }
  await page.setViewportSize({ width: 1280, height: 850 });
  await page.reload();
  await one('思い出をめくる').click();
  await one('一年を一冊に').click();
  const book = page.locator('dialog.yearbook');
  await book.getByLabel('本の年').selectOption('2024');
  await snap('book-cover');
  await one('ページをめくる').click();
  await book.getByText(days[0][4]).waitFor();
  await snap('book-spring');
  await book.getByLabel('春の記録').selectOption('2024-04-18');
  await book.getByText('朝の散歩', { exact: true }).waitFor();
  await book.getByLabel('春の記録').selectOption('2024-04-05');
  await one('次のページ').click();
  await snap('book-winter');
  await page.keyboard.press('ArrowRight');
  await one('各章の作業から端末内AIであとがきを綴る').click();
  await book.locator('.book-reply small').waitFor({ timeout: 50000 });
  assert.equal(await book.locator('.book-sources button').count(), 4);
  await snap('afterword');
  await page.setViewportSize({ width: 375, height: 812 });
  await one('前のページ').click();
  assert.equal(await book.evaluate((el) => el.scrollWidth), 375);
  await snap('book-mobile');
  await book.locator('.winter .open-leaf').click();
  await one('湖の音を、贈る。').waitFor();
  await snap('date-mobile');
}
