import { mkdtemp, readFile, writeFile, rm, access } from 'node:fs/promises';
import { constants } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openStore } from '../server/store.mjs';

// Use an isolated PATH for CLI discovery before the server is imported.
// Exercise actual subprocess I/O, with no account, network or model usage.
export async function journalWithArtists() {
  const dir = await mkdtemp(join(tmpdir(), 'hibi-test-'));
  const log = join(dir, 'calls');
  await writeFile(log, '');
  const layers = [
    ['#663621', 245, 172, 356, 172, 343, 182, 260, 182],
    ['#875735', 298, 90, 301, 90, 301, 172, 298, 172],
    ['#e0b252', 304, 97, 346, 167, 304, 167],
    ['#fff4db', 294, 117, 294, 167, 252, 167],
    ['#c3312b', 301, 90, 326, 94, 301, 99],
  ].map(([color, ...points]) => ({ color, points }));
  for (const name of ['codex', 'claude']) {
    const file = join(dir, name);
    const payload = name === 'claude' ? { structured_output: { layers } } : { layers };
    await writeFile(
      file,
      `#!${process.execPath}
const fs = require('node:fs');
const prompt = fs.readFileSync(0,'utf8');
fs.appendFileSync(${JSON.stringify(log)},JSON.stringify({args:process.argv.slice(2),prompt})+'\\n');
if(prompt.includes('invalid-drawing'))console.log('bad-reply');
else console.log(${JSON.stringify(JSON.stringify(payload))});
`,
      { mode: 0o700 },
    );
    await access(file, constants.X_OK);
  }
  const before = process.env.PATH;
  const store = openStore(':memory:');
  let server;
  try {
    process.env.PATH = dir;
    const { start } = await import('../server/http.mjs');
    server = await start(0, { store });
  } finally {
    process.env.PATH = before;
  }
  return {
    store,
    url: 'http://127.0.0.1:' + server.address().port,
    calls: async () =>
      (await readFile(log, 'utf8'))
        .split('\n')
        .filter(Boolean)
        .map((line) => JSON.parse(line)),
    close: async () => {
      server.close();
      await rm(dir, { force: true, recursive: true });
    },
  };
}
