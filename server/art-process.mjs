import { spawn } from 'node:child_process';

// Some launchers spawn their own CLI. Bound the whole process group, even when a
// child keeps the stdout pipe open after its parent has exited.
export function runArtTool(file, args, input, { cwd, env, timeout, maxBuffer }) {
  return new Promise((resolve, reject) => {
    const grouped = process.platform !== 'win32';
    const child = spawn(file, args, { cwd, env, detached: grouped, stdio: ['pipe', 'pipe', 'ignore'] });
    const parts = [];
    let size = 0,
      done = false;
    const timer = setTimeout(() => fail('timeout'), timeout);
    function fail(code) {
      if (done) return;
      done = true;
      clearTimeout(timer);
      if (child.pid) {
        try {
          process.kill(grouped ? -child.pid : child.pid, 'SIGKILL');
        } catch {}
      }
      child.stdin.destroy();
      child.stdout.destroy();
      reject(new Error(code));
    }
    child.on('error', () => fail('spawn'));
    child.stdin.on('error', () => {});
    child.stdout.on('error', () => fail('output'));
    child.stdout.on('data', (chunk) => {
      size += chunk.length;
      if (size > maxBuffer) return fail('size');
      parts.push(chunk);
    });
    child.on('close', (code) => {
      if (done) return;
      if (code !== 0) return fail('exit');
      done = true;
      clearTimeout(timer);
      resolve(Buffer.concat(parts));
    });
    child.stdin.end(input);
  });
}
