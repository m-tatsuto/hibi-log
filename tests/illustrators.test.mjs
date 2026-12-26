import test from 'node:test';
import assert from 'node:assert/strict';
import { journalWithArtists } from './mock-illustrators.mjs';
import { runArtTool } from '../server/art-process.mjs';

test('only bounded polygons, no raw markup or external resources', async () => {
  const { checkDrawing } = await import('../server/illustrators.mjs?validation');
  const valid = { color: '#a0fC98', points: [0, 240, 600, 1, 0, 2] };
  assert.deepEqual(checkDrawing({ layers: [{ ...valid, url: 'ignore' }], command: 'ignore' }), {
    layers: [valid],
  });
  for (const layer of [
    { ...valid, color: 'url(x)' },
    { ...valid, points: [0, 0, 0, 0, 601, 3] },
    { ...valid, points: [1, 1, 1, 1, 1, 241] },
    null,
    { ...valid, points: [1, 1, 2] },
  ])
    assert.throws(() => checkDrawing({ layers: [layer] }));
  assert.throws(() => checkDrawing({ layers: Array(65).fill(valid) }));
});

test('link, explicit confirmation, minimal input, draft expiry boundaries and local persistence', async (t) => {
  const { store, url, calls, close } = await journalWithArtists();
  t.after(close);
  async function post(path, payload, status = 200) {
    const res = await fetch(url + '/api/' + path, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-hibi': '1' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    assert.equal(res.status, status, JSON.stringify(data.error));
    return data;
  }
  const date = '2025-12-01',
    place = { country: 'JP', region: '25', locality: '秘密の桟橋' };
  const [id] = store.create([
    { date, title: '個人の記録', logs: '会話の中身', time: '13:00', status: 'done', place },
  ]);
  const request = { artist: 'codex', date, demo: false, place, hint: ' 帆船 ', confirm: true };
  await post('illustrate', request, 409);
  await post('artist', { demo: false, id: 'unknown' }, 400);
  await post('artist', { demo: false, id: 'codex' });
  await post('illustrate', { ...request, confirm: false }, 400);
  await post('illustrate', { ...request, hint: 'x'.repeat(141) }, 400);
  assert.deepEqual(await calls(), []);
  const { token, art } = await post('illustrate', request);
  assert.equal(art.layers.length, 5);
  const [call] = await calls();
  assert.ok(call.args.includes('--ignore-user-config'));
  assert.ok(call.args.includes('--output-schema'));
  assert.doesNotMatch(call.prompt, /秘密の桟橋|個人の記録|会話の中身|2025-12-01/);
  assert.deepEqual(JSON.parse(call.prompt.split('\n').at(-1)), {
    place: '日本・滋賀県',
    phase: '冬',
    month: 12,
    light: '昼',
    scene: '湖',
    hint: '帆船',
  });
  assert.deepEqual(store.landscapes(), {});
  const save = { token, slot: date, demo: false, revision: 0 };
  await post('landscape', { ...save, slot: '2025-12-02' }, 409);
  await post('landscape', { ...save, demo: true }, 409);
  const painted = await post('landscape', save);
  await post('landscape', save, 409);
  assert.deepEqual(await post('picture', { id: painted.picture }), art);
  const keep = { demo: false, slot: date, place, revision: 1, pictureId: painted.picture };
  await post('landscape', { ...keep, pictureId: 'unknown' }, 409);
  assert.equal((await post('landscape', keep)).picture, painted.picture);
  await post('mode', { demo: true });
  assert.equal(store.illustrator(), '');
  await post('picture', { id: painted.picture }, 404);
  await post('entry', { id }, 404);
  await post('update', { id, changes: { revision: 1, title: '別の画面' } }, 404);
  await post('mode', { demo: false });
  assert.equal(store.illustrator(), 'codex');
  await post('artist', { demo: false, id: 'claude' });
  await post('illustrate', request, 409);
  const claude = { ...request, artist: 'claude', full: true, weather: 'storm' };
  const next = await post('illustrate', claude);
  assert.deepEqual(next.art, art);
  const last = (await calls()).at(-1);
  assert.ok(last.args.includes('--safe-mode'));
  assert.match(last.prompt, /一枚の風景/);
  assert.match(last.prompt, /雷雨/);
  assert.doesNotMatch(last.prompt, /秘密の桟橋|2025-12-01/);
  await post('illustrate', { ...claude, hint: 'invalid-drawing' }, 400);
  await post('artist', { demo: false, id: '' });
  assert.deepEqual(store.picture(painted.picture), art);
  await post('landscape', { ...keep, revision: 2, pictureId: null });
  await post('picture', { id: painted.picture }, 404);
});

test(
  'adapter timeout also closes inherited output pipes',
  { skip: process.platform === 'win32' },
  async () => {
    await assert.rejects(
      runArtTool('/bin/sh', ['-c', 'sleep 8 & wait'], '', { timeout: 150, maxBuffer: 64 }),
      /timeout/,
    );
  },
);

test('art guidance follows local terrain without exposing locality, dates, or a seed', async () => {
  const { subjectFor, drawingAdvice } = await import('../server/illustrators.mjs?validation');
  const { cleanPlace, sceneFor, scenes } = await import('../server/place.mjs');
  const date = '2026-12-08';
  for (const scene of Object.keys(scenes)) {
    const place = cleanPlace({ country: 'JP', region: '31', scene, locality: '非公開の呼び名' });
    const spec = sceneFor(place, date);
    const guide = drawingAdvice(spec);
    const subject = subjectFor(place, date);
    if (scene === 'desert') assert.equal(subject.scene, '海辺の砂丘');
    assert.match(guide, /水平線/);
    assert.doesNotMatch(
      guide + JSON.stringify(subject),
      new RegExp('非公開|undefined|' + date + '|' + spec.seed),
    );
  }
});
