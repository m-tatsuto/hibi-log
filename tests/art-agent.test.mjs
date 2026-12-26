import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { crc32, deflateSync } from 'node:zlib';

const scene = {
  place: '日本 北海道',
  month: 1,
  phase: '冬',
  scene: '湖',
  light: '朝',
  hint: '霧の向こうに白樺',
};

let instance = 0;
async function bridge(path) {
  const key = process.env.HIBI_ART_AGENT;
  try {
    process.env.HIBI_ART_AGENT = path;
    return await import('../server/art-agent.mjs?test=' + ++instance);
  } finally {
    if (key === undefined) delete process.env.HIBI_ART_AGENT;
    else process.env.HIBI_ART_AGENT = key;
  }
}

function int(value) {
  const bytes = Buffer.alloc(4);
  bytes.writeUInt32BE(value);
  return bytes;
}
function chunk(type, data) {
  const content = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([int(data.length), content, int(crc32(content))]);
}

function pixels(width = 5) {
  const header = Buffer.concat([int(width), int(2), Buffer.from([8, 2, 0, 0, 0])]);
  return Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', header),
    chunk('tEXt', Buffer.from('Comment\0private-tag')),
    chunk('IDAT', deflateSync(Buffer.alloc((width * 3 + 1) * 2))),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

test('unconfigured, remote and relative agent paths cannot start a process', async () => {
  for (const path of ['', 'https://example.invalid', './adapter']) {
    const art = await bridge(path);
    assert.deepEqual(art.agentStatus(), { connected: false, name: '' });
    await assert.rejects(art.generatePicture(scene), /接続してください/);
  }
});

test(
  'a local executable only sees the agreed fields and returns a normalized picture',
  { skip: process.platform !== 'darwin' },
  async (t) => {
    const dir = mkdtempSync(join(tmpdir(), 'hibi-adapter-'));
    t.after(() => rmSync(dir, { force: true, recursive: true }));
    const path = join(dir, 'local art.mjs');
    const source = join(dir, 'test.png');
    const other = join(dir, 'test.jpg');
    writeFileSync(source, pixels());
    execFileSync('/usr/bin/sips', ['-s', 'format', 'jpeg', source, '--out', other], { stdio: 'ignore' });
    // A real subprocess, without an AI model or network.
    writeFileSync(
      path,
      `#!${process.execPath}
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
assert.equal(process.argv.length, 2);
assert.ok(!process.env.HIBI_ART_AGENT && !process.env.HIBI_TEST_SECRET);
const raw = readFileSync(0, 'utf8');
assert.equal(raw.includes('private-log'), false);
const {prompt,...fields} = JSON.parse(raw);
assert.equal(Object.keys(fields).sort().join(','),'hint,light,month,phase,place,scene');
assert.ok(prompt.includes('北海道') && prompt.includes('5対2'));
if (fields.hint === 'failure') {
  console.error('private-secret');
  process.exit(2);
}
if (fields.hint === 'huge') process.stdout.write(Buffer.alloc(12*1024*1024+1));
else if (fields.hint === 'wide') process.stdout.write(Buffer.from('${pixels(9000).toString('base64')}','base64'));
else if (fields.hint === 'invalid') process.stdout.write('<svg/>');
else process.stdout.write(readFileSync(new URL(fields.hint==='jpeg'?'./test.jpg':'./test.png',import.meta.url)));
`,
      { mode: 0o700 },
    );
    const art = await bridge(path);
    assert.deepEqual(art.agentStatus(), { connected: true, name: '連携エージェント' });
    process.env.HIBI_TEST_SECRET = 'must not leak';
    t.after(() => delete process.env.HIBI_TEST_SECRET);
    for (const hint of [scene.hint, 'jpeg']) {
      const image = await art.generatePicture({
        ...scene,
        hint,
        logs: 'private-log',
        executable: '/unknown',
      });
      assert.ok(Buffer.isBuffer(image));
      assert.deepEqual(image.subarray(0, 8), pixels().subarray(0, 8));
      assert.equal(image.readUInt32BE(16), 1200);
      assert.equal(image.readUInt32BE(20), 480);
      assert.equal(image.includes('private-tag'), false);
    }
    await assert.rejects(
      art.generatePicture({ ...scene, hint: 'failure' }),
      (e) =>
        !e.message.includes('private-secret') &&
        !e.message.includes(path) &&
        e.message.includes('受け取れません'),
    );
    await assert.rejects(art.generatePicture({ ...scene, hint: 'huge' }), /12 MiB/);
    for (const hint of ['wide', 'invalid']) {
      await assert.rejects(art.generatePicture({ ...scene, hint }), /PNG/);
    }
    for (const item of [
      { month: 13 },
      { month: '1' },
      { place: '' },
      { scene: [] },
      { hint: 'a'.repeat(501) },
    ]) {
      await assert.rejects(art.generatePicture({ ...scene, ...item }), /描写/);
    }
  },
);
