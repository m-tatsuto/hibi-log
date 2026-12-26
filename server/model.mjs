import { execFile } from 'node:child_process';
import { mkdir, rename, rm, stat } from 'node:fs/promises';
import { release } from 'node:os';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const execute = promisify(execFile);
const source = fileURLToPath(new URL('./model.swift', import.meta.url));
const runtime = fileURLToPath(new URL('../.runtime/', import.meta.url));
const binary = runtime + 'journal-model';
let preparing;

async function prepare() {
  const existing = await stat(binary).catch(() => null);
  if (existing?.mtimeMs >= (await stat(source)).mtimeMs) return;
  await mkdir(runtime, { recursive: true, mode: 0o700 });
  const staging = binary + '.' + process.pid;
  try {
    await execute('/usr/bin/xcode-select', ['-p'], { timeout: 2_000 });
    await execute(
      '/usr/bin/swiftc',
      ['-parse-as-library', '-target', 'arm64-apple-macosx26.0', source, '-o', staging],
      { timeout: 60_000 },
    );
    await rename(staging, binary);
  } finally {
    await rm(staging, { force: true });
  }
}

async function invoke(input) {
  if (process.platform !== 'darwin' || process.arch !== 'arm64' || parseInt(release(), 10) < 25) {
    return { available: false, reason: '端末のAIには Apple シリコン搭載の Mac と macOS 26 以降が必要です。' };
  }
  try {
    preparing ??= prepare();
    await preparing;
  } catch {
    return { available: false, reason: '端末のAIを準備できません。Swift と macOS 26 以降の SDK が必要です。' };
  }
  try {
    // Never put journal text in argv, environment variables or files.
    const job = execute(binary, [], { timeout: input ? 45_000 : 5_000, maxBuffer: 64 * 1024 });
    job.child.stdin.on('error', () => {}); // The helper may exit early if availability changes.
    job.child.stdin.end(input ? JSON.stringify(input) : '');
    const { stdout } = await job;
    return JSON.parse(stdout);
  } catch {
    return { available: false, reason: '端末のAIから回答を取得できませんでした。' };
  }
}

export async function modelStatus() {
  const { available, reason } = await invoke();
  return { available, reason };
}

export async function askModel(question, evidence) {
  if (typeof question !== 'string' || !question.trim() || !Array.isArray(evidence) || !evidence.length) {
    throw new Error('質問と根拠になる記録が必要です。');
  }
  const records = evidence.slice(0, 5).map(({ index, text }) => {
    if (!Number.isSafeInteger(index) || index < 1 || typeof text !== 'string' || !text.trim()) {
      throw new Error('記録の番号か本文を確認してください。');
    }
    return { index, text: Array.from(text).slice(0, 700).join('') };
  });
  const result = await invoke({
    question: Array.from(question.trim()).slice(0, 500).join(''),
    evidence: records,
  });
  if (!result.answer) throw new Error(result.reason);
  return { answer: result.answer, used: result.used };
}

export async function summarize(item) {
  const raw = [item.title, item.summary, item.details, item.logs].filter(Boolean).join('\n');
  if (!raw.trim()) throw new Error('詳細かログを入力してください。');
  const chars = Array.from(raw);
  const excerpt =
    chars.length > 1800 ? chars.slice(0, 650).join('') + '\n（中略）\n' + chars.slice(-1150).join('') : raw;
  const result = await invoke({ summarize: true, question: '', evidence: [{ index: 1, text: excerpt }] });
  if (!result.draft?.title || !result.draft.summary)
    throw new Error(result.reason || '下書きを作成できませんでした。');
  return {
    title: result.draft.title.slice(0, 180),
    summary: result.draft.summary.slice(0, 650),
    next: result.draft.next?.slice(0, 1500) || '',
  };
}
