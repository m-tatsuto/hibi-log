import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
import { start } from '../server/http.mjs';
import { openStore } from '../server/store.mjs';

const calls = [];
const weatherLookup = async (request) => {
  calls.push(request);
  if (request.action === 'search')
    return {
      cities: [
        { id: 'north', label: '日本・北海道・札幌市' },
        { id: 'other', label: '日本・別の候補' },
      ],
    };
  if (request.id !== 'north') throw new Error('この日の天気が見つかりません。');
  return { weather: 'snow', source: 'archive' };
};
const store = openStore(':memory:');
const server = await start(0, { store, weatherLookup });
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 1280, height: 920 } });
const errors = [];
page.setDefaultTimeout(6500);
page.on('pageerror', (e) => errors.push(e.message));
const button = (name, scope = page) => scope.getByRole('button', { name, exact: true });
const hero = button('この日の風景');
const dialog = page.locator('dialog').last();
const snap = (name) => page.screenshot({ path: '.runtime/sky-' + name + '.png' });
const canvas = (scope) =>
  scope
    .locator('canvas')
    .first()
    .evaluate((el) => el.toDataURL());
const close = () => dialog.waitFor({ state: 'hidden' });
await mkdir('.runtime', { recursive: true });
try {
  await page.goto('http://127.0.0.1:' + server.address().port);
  await hero.click();
  const initial = await canvas(dialog);
  await button('雨', dialog).click();
  const wet = await canvas(dialog);
  assert.notEqual(wet === initial, true);
  await snap('rain');
  await button('この日に残す').click();
  await close();
  await page.reload();
  await hero.getByText('雨', { exact: true }).waitFor();
  assert.equal((await canvas(hero)) === wet, true);
  await hero.click();
  await dialog.getByLabel('国・地域').selectOption('JP');
  await dialog.getByLabel('都道府県・州など').selectOption('01');
  await dialog.getByLabel('町や場所の呼び名').fill('秘密の丘');
  await dialog.locator('.sky-lookup summary').click();
  const input = dialog.getByLabel('天気を調べる市区町村');
  await input.fill('札幌市');
  assert.deepEqual(calls, []);
  await button('検索', dialog).click();
  const options = dialog.getByLabel('市区町村の候補');
  await options.selectOption('other');
  const lookup = dialog.getByRole('button', { name: /日の天気を調べる$/ });
  await lookup.click();
  await dialog.getByRole('alert').waitFor();
  await options.selectOption('north');
  await lookup.click();
  await button('この天気を使う').waitFor();
  assert.deepEqual(calls[0], { action: 'search', query: '札幌市', country: 'JP' });
  assert.equal(calls.length, 3);
  assert.equal(JSON.stringify(calls).includes('秘密'), false);
  assert.equal(await button('雨', dialog).getAttribute('aria-pressed'), 'true');
  await snap('lookup');
  await button('この天気を使う').click();
  const snow = await canvas(dialog);
  await snap('snow');
  await button('この日に残す').click();
  await close();
  await page.reload();
  await hero.getByText('雪', { exact: true }).waitFor();
  assert.equal((await canvas(hero)) === snow, true);
  assert.equal(JSON.stringify(store.landscapes()).includes('札幌'), false);
  await snap('diary');
  await button('前の日').click();
  await page.locator('.card-main').first().click();
  await button('編集', dialog).click();
  await dialog.locator('.memo-place > summary').click();
  await button('霧', dialog).click();
  await button('保存する').click();
  await dialog.locator('.place-record').getByText(/霧/).waitFor();
  await button('閉じる', dialog).click();
  await hero.getByText('霧', { exact: true }).waitFor();
  await page.setViewportSize({ width: 375, height: 812 });
  await hero.click();
  await button('雷雨', dialog).click();
  await snap('mobile');
  await dialog.locator('.sky-lookup summary').click();
  await snap('mobile-open');
  assert.ok(await dialog.evaluate((d) => d.scrollWidth <= d.clientWidth));
  await button('キャンセル').click();
  await hero.getByText('霧', { exact: true }).waitFor();
  assert.equal(calls.length, 3);
  assert.deepEqual(errors, []);
  console.log(
    'Weather without a place, explicit lookup and recovery, local persistence, memo, cancel and mobile passed',
  );
} catch (e) {
  await snap('failure');
  throw e;
} finally {
  await browser.close();
  server.close();
}
