import { readBook } from './book-browser.mjs';
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { start } from '../server/http.mjs';
import { openStore } from '../server/store.mjs';
import { localDay } from '../server/sample.mjs';
import { askModel } from '../server/model.mjs';

const today = localDay();
const store = openStore(':memory:');
const errors = [];
const server = await start(0, {
  store,
  sessions: async (date) => [
    {
      date,
      time: '15:45',
      project: '新しいアプリ',
      title: '進捗を保存',
      source: 'Codex',
      sourceId: 'codex:' + date + ':preview:first',
      status: 'doing',
      summary: '保存まで確認',
      logs: '15:45 保存の処理を確認',
      next: '表示チェック',
      details: 'あとで引き継げるよう記録した。',
    },
  ],
  generate: process.env.HIBI_TEST_AI
    ? askModel
    : async (q, rows) => ({ answer: '合成回答 [1]', used: rows.map((r) => r.index) }),
});
const url = 'http://127.0.0.1:' + server.address().port;
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 1280, height: 850 }, reducedMotion: 'reduce' });
page.setDefaultTimeout(4500);
page.on('pageerror', (e) => errors.push(e.message));
const one = (name, node = page) => node.getByRole('button', { name, exact: true });
const dialog = page.locator('dialog').last();
const snap = (name) => page.screenshot({ path: '.runtime/test/' + name + '.png' });
const close = () => one('閉じる', dialog).click();
await mkdir('.runtime/test', { recursive: true });
try {
  await page.goto(url);
  await page.waitForSelector('article');
  await one('思い出をめくる').click();
  await snap('memories');
  await one('あの日の自分').click();
  await dialog.locator('blockquote').waitFor();
  await snap('words');
  await close();
  await one('思い出をめくる').click();
  await one('どこかの一日').click();
  await one('今日').waitFor();
  assert.ok((await page.locator('.cal-day.selected').getAttribute('aria-label')).slice(0, 10) < today);
  await one('今日').click();
  await one('一日に名前をつける').click();
  if (!process.env.HIBI_TEST_AI) {
    await one('端末内AIに名前を聞く').click();
    await one('この案を使う').click();
    assert.equal(await dialog.getByLabel('一日の名前').inputValue(), '合成回答');
  }
  await dialog.getByLabel('一日の名前').fill('細部を整えた日');
  await one('この名前にする').click();
  await one('細部を整えた日').waitFor();
  await one('前の日').click();
  assert.equal(await page.locator('article').count(), 2);
  await one('今日').click();
  await one('細部を整えた日').waitFor();
  await one('今日のひとこと').click();
  assert.equal(await dialog.getByText('端末内AIに名前を聞く').count(), 0);
  await dialog.getByLabel('ひとこと').fill('窓の外はもう夜だった。');
  await one('書き留める').click();
  await one('窓の外はもう夜だった。').waitFor();
  await page.reload();
  await one('細部を整えた日').waitFor();
  await one('窓の外はもう夜だった。').waitFor();
  await snap('day');
  await page.locator('.metric').nth(1).click();
  assert.equal(await page.locator('article').count(), 1);
  await page.locator('.metric').nth(1).click();
  await page.locator('.card-main').first().click();
  await dialog.waitFor();
  await page.locator('details.extra summary').click();
  await snap('detail');
  await close();
  await one('記録を追加', page.locator('header')).click();
  await dialog.getByLabel('作業名').fill('印刷レイアウトを修正');
  await dialog.getByLabel('プロジェクト').fill('請求画面');
  await dialog.getByLabel('どこまで進んだか').fill('印刷できることを確認した。');
  await one('完了', dialog).click();
  await dialog.getByText('詳細・ログを残す', { exact: true }).click();
  await dialog
    .getByPlaceholder('背景、判断の理由、確認したこと、関連リンクなど')
    .fill('見出しの折り返しを直した。');
  await dialog
    .getByPlaceholder('AIとのやり取りや検証結果を貼り付けられます')
    .fill('印刷の確認に使った用紙はA4。PR-891で対応。');
  await one('保存する').click();
  await one('印刷レイアウトを修正').waitFor();
  assert.equal(await page.locator('article').count(), 1);
  assert.equal(await one('窓の外はもう夜だった。').count(), 0);
  await one('ブックマークに追加').click();
  await one('ブックマークを解除').waitFor();
  await page.reload();
  await one('ブックマーク').click();
  await one('印刷レイアウトを修正').click();
  await dialog.waitFor();
  await one('編集', dialog).click();
  await dialog.getByLabel('次にすること').fill('共有する');
  await one('保存する').click();
  await dialog.getByText('共有する', { exact: true }).waitFor();
  await close();
  await one('記録を検索').click();
  await dialog.getByRole('searchbox').fill('PR-891');
  await dialog.getByRole('searchbox').press('Enter');
  await page.locator('h1').filter({ hasText: 'PR-891' }).waitFor();
  assert.equal(await page.locator('article').count(), 1);
  await one('日ごとの記録').click();
  await one('履歴を取り込む').click();
  await one('この日の履歴を読み込む').click();
  await page.locator('.import-row').waitFor();
  await snap('import');
  await page.locator('.import-row .result').click();
  await one('保留', dialog).click();
  await one('変更を反映').click();
  await one('1件を取り込む').click();
  await one('進捗を保存').waitFor();
  assert.equal(store.list().find((r) => r.title === '進捗を保存').status, 'waiting');
  const input = page.getByRole('textbox', { name: 'AIへの質問' });
  await input.fill('印刷の確認に使った用紙のサイズは？');
  await input.press('Enter');
  await page.waitForSelector('.answer', { timeout: 50000 });
  const answer = await page.locator('.answer').innerText();
  console.log(answer);
  assert.match(answer, /\[1\]/);
  if (process.env.HIBI_TEST_AI) assert.match(answer, /A4/i);
  await snap('source');
  await page.locator('.citation .result').first().click();
  await page.locator('dialog.detail').waitFor();
  assert.equal(await page.locator('.detail h3').textContent(), '印刷レイアウトを修正');
  await close();
  await close();
  await one('進捗を保存').click();
  await one('アーカイブ', dialog).click();
  await page.locator('dialog').waitFor({ state: 'detached' });
  await one('設定').click();
  await one('アーカイブ', dialog).click();
  await one('進捗を保存').click();
  await one('記録を戻す', dialog).click();
  await page.locator('.empty').waitFor();
  await one('日ごとの記録').click();
  await page.setViewportSize({ width: 375, height: 812 });
  await one('進捗を保存').click();
  await page.locator('dialog.detail').waitFor();
  await snap('mobile');
  await close();
  await one('メニュー').click();
  await one('すべての記録').click();
  assert.equal(await page.locator('article').count(), 2);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 375);
  assert.equal(
    await page
      .locator('time')
      .first()
      .getAttribute('datetime')
      .then((t) => t.slice(0, 10)),
    today,
  );
  await readBook({ page, one, store, snap });
  assert.deepEqual(errors, []);
  console.log('Browser workflow OK (temporary database and synthetic logs)');
} finally {
  await browser.close();
  server.close();
}
