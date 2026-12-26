import { spawn } from 'node:child_process';
import { start } from '../server/http.mjs';

const port = Number(process.env.PORT || 4317);
const url = 'http://127.0.0.1:' + port;
const shouldOpen = process.argv.includes('--open') && process.platform === 'darwin';
if (shouldOpen) {
  const response = await fetch(url, { signal: AbortSignal.timeout(1200), redirect: 'error' }).catch(() => null);
  if (response && response.headers.get('X-Hibi-Log') === '1') {
    spawn('/usr/bin/open', [url], { stdio: 'ignore' });
    process.exit(0);
  }
}
await import('./build.mjs');
const server = await start(port);
const actual = 'http://127.0.0.1:' + server.address().port;
console.log('日々ログ  ' + actual);
if (shouldOpen) spawn('/usr/bin/open', [actual]);
