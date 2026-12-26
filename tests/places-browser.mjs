import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { start } from '../server/http.mjs';
import { openStore } from '../server/store.mjs';
import { mkdir } from 'node:fs/promises';
const store = openStore(':memory:');
const server = await start(0, { store });
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 1280, height: 860 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.setDefaultTimeout(6000);
const btn = (name, scope = page) => scope.getByRole('button', { name, exact: true });
const dialog = page.locator('dialog').last();
const country = (name) => dialog.getByLabel('国・地域').selectOption(name);
const region = (name) => dialog.getByLabel('都道府県・州など').selectOption(name);
const hero = page.locator('.place-hero');
const snap = (name) => page.screenshot({ path: '.runtime/places-' + name + '.png' });
await mkdir('.runtime', { recursive: true });
try {
  await page.goto('http://127.0.0.1:' + server.address().port);
  await btn('設定').click();
  await btn('住んでいる場所').click();
  await country('JP');
  await region('13');
  await dialog.getByText('風景と季節を調整').click();
  await dialog.getByRole('combobox', { name: '光', exact: true }).selectOption('night');
  await snap('home');
  await btn('普段の風景にする').click();
  await hero.getByText('日本・東京都').waitFor();
  await snap('diary');
  await hero.click();
  await country('AU');
  await dialog.getByLabel('町や場所の呼び名', { exact: false }).fill('海辺の丘');
  await btn('別の構図').click();
  await snap('day');
  await btn('この日に残す').click();
  await hero.getByText(/海辺の丘/).waitFor();
  await page.reload();
  await hero.getByText(/海辺の丘/).waitFor();
  await btn('前の日').click();
  await hero.getByText('日本・東京都').waitFor();
  await page.locator('.card-main').first().click();
  await btn('編集', dialog).click();
  await dialog.getByText('この記録に場所や天気を添える').click();
  await country('JP');
  await region('47');
  await btn('保存する').click();
  await dialog
    .locator('.place-record')
    .getByText(/沖縄県/)
    .waitFor();
  await btn('閉じる', dialog).click();
  await hero.getByText(/沖縄県/).waitFor();
  await page.setViewportSize({ width: 375, height: 812 });
  await snap('mobile');
  await hero.click();
  await snap('mobile-picker');
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 375);
  await btn('キャンセル').click();
  assert.deepEqual(errors, []);
  console.log('Home, day, memo, reload and mobile checks passed');
} catch (error) {
  await snap('failure');
  console.log(errors);
  throw error;
} finally {
  await browser.close();
  server.close();
}
