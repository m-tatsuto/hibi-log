import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { journalWithArtists } from './mock-illustrators.mjs';

const { url, store, calls, close } = await journalWithArtists();
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
page.setDefaultTimeout(6000);
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
const button = (name) => page.getByRole('button', { name, exact: true });
const dialog = page.locator('dialog').last();
const hero = button('この日の風景');
const image = (scope) => scope.locator('canvas').evaluate((el) => el.toDataURL());
const snap = (name) => page.screenshot({ path: '.runtime/artist-' + name + '.png' });
await mkdir('.runtime', { recursive: true });
try {
  await page.goto(url);
  await button('設定').click();
  await dialog.getByLabel('挿絵のエージェント').selectOption('codex');
  await button('連携する').click();
  await button('連携中').waitFor();
  await snap('settings');
  await button('閉じる').click();
  await hero.click();
  await dialog.getByLabel('国・地域').selectOption('JP');
  await dialog.getByLabel('都道府県・州など').selectOption('25');
  await dialog.getByLabel('町や場所の呼び名').fill('内緒の場所');
  const initial = await image(dialog);
  await dialog.getByText('AIに挿絵を頼む').click();
  await dialog.getByLabel('描いてほしいもの').fill('小さな帆船');
  await button('Codex に依頼する').scrollIntoViewIfNeeded();
  await snap('request');
  assert.deepEqual(await calls(), []);
  await button('Codex に依頼する').click();
  await button('候補を取り消す').waitFor();
  assert.deepEqual(store.landscapes(), {});
  const result = await image(dialog);
  assert.notEqual(initial === result, true);
  await snap('preview');
  await button('この日に残す').click();
  await hero.getByText(/滋賀県/).waitFor();
  const loaded = page.waitForResponse((r) => r.url() === url + '/api/picture' && r.ok());
  await page.reload();
  await loaded;
  await page.waitForFunction(
    (data) => document.querySelector('.place-hero canvas')?.toDataURL() === data,
    result,
  );
  await page.setViewportSize({ width: 320, height: 760 });
  await hero.click();
  await button('標準の絵に戻す').waitFor();
  await snap('saved');
  assert.ok(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth));
  await button('標準の絵に戻す').click();
  assert.equal((await image(dialog)) === initial, true);
  await button('キャンセル').click();
  assert.ok(Object.values(store.landscapes())[0].picture);
  await button('メニュー').click();
  await button('設定').click();
  await dialog.getByLabel('挿絵のエージェント').selectOption('claude');
  await button('連携する').click();
  await button('連携中').waitFor();
  await snap('small-settings');
  await button('閉じる').click();
  await hero.click();
  await dialog.getByText('AIに挿絵を頼む').click();
  await dialog.getByLabel('絵の描き方').selectOption('full');
  await button('Claude Code に依頼する').click();
  await button('候補を取り消す').waitFor();
  await snap('small-preview');
  await button('候補を取り消す').click();
  await button('キャンセル').click();
  const requests = await calls();
  assert.equal(requests.length, 2);
  assert.doesNotMatch(JSON.stringify(requests), /内緒の場所/);
  assert.match(requests[1].prompt, /一枚の風景/);
  assert.deepEqual(errors, []);
  console.log('Two mock CLIs, landscape and overlay, preview, persistence and cancellation verified');
} catch (e) {
  await snap('failure');
  console.log(errors);
  throw e;
} finally {
  await browser.close();
  await close();
}
