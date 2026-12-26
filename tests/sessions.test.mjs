import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { readSessions } from '../server/sessions.mjs';

const day = '2024-02-29';
const stamp = (time) => new Date(day + 'T' + time).toISOString();
const meta = (id, source = 'vscode') => ({
  type: 'session_meta',
  payload: { source, id, cwd: '/Users/FakePerson/日報' },
});
const codex = (time, role, text, phase) => ({
  type: 'response_item',
  timestamp: stamp(time),
  payload: {
    type: 'message',
    role,
    phase,
    content: [{ type: role === 'user' ? 'input_text' : 'output_text', text }],
  },
});
const claude = (time, role, content, extra = {}) => ({
  type: role,
  timestamp: stamp(time),
  cwd: '/home/FakePerson',
  sessionId: 'synthetic-id',
  message: { role, content },
  ...extra,
});

async function fixture(t) {
  const dir = await mkdtemp(join(tmpdir(), 'hibi-test-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const codexRoot = join(dir, 'sessions');
  const claudeRoot = join(dir, 'projects');
  const codexDir = join(codexRoot, '2024/02/29');
  const claudeDir = join(claudeRoot, 'work');
  await mkdir(codexDir, { recursive: true });
  await mkdir(claudeDir, { recursive: true });
  return { codexDir, claudeDir, roots: { codexRoot, claudeRoot } };
}

function save(dir, filename, rows) {
  const path = join(dir, filename + '.jsonl');
  return writeFile(path, rows.map((row) => JSON.stringify(row)).join('\n') + '\n{"incomplete"');
}

test('previews only visible messages for the local date and redacts common sensitive data', async (t) => {
  const { codexDir, claudeDir, roots } = await fixture(t);
  const user = codex('00:01', 'user', '検索画面を整えて\n/Users/FakePerson/work\nAPI_KEY=HiddenValue');
  const conversation = [
    meta('private-id'),
    codex('00:00', 'developer', 'Excluded'),
    codex('00:00', 'user', '# AGENTS.md instructions\nExcluded'),
    codex('00:00', 'user', '<environment_context>Excluded</environment_context>'),
    {
      ...user,
      timestamp: new Date('2024-02-28T23:59').toISOString(),
      payload: codex('00:00', 'user', 'Excluded').payload,
    },
    user,
    codex('00:02', 'assistant', 'Excluded', 'commentary'),
    {
      type: 'response_item',
      timestamp: stamp('00:03'),
      payload: { type: 'function_call_output', output: 'Excluded' },
    },
    codex(
      '00:04',
      'assistant',
      '**レイアウトを調整しました。**\n次の作業：表示を確認\n<oai-mem-citation>Excluded',
      'final_answer',
    ),
    { ...codex('00:05', 'user', 'Excluded'), timestamp: new Date('2024-03-01T00:00').toISOString() },
  ];
  await save(codexDir, 'one', conversation);
  await save(codexDir, 'duplicate', conversation);
  await save(codexDir, 'child', [meta('child', { subagent: {} }), user]);
  await save(claudeDir, 'main', [
    claude('08:30', 'user', 'Excluded', { isMeta: true }),
    claude('08:31', 'user', 'Excluded', { isSidechain: true }),
    claude('08:32', 'user', '仕様を確認\nFakePerson@example.com\nhttps://example.org/?key=HiddenValue'),
    claude('08:33', 'user', [{ type: 'tool_result', content: 'Excluded' }]),
    claude('08:34', 'assistant', [
      { type: 'thinking', thinking: 'Excluded' },
      { type: 'text', text: '承認待ちです。' },
    ]),
  ]);
  const records = await readSessions(day, roots);
  assert.equal(records.length, 2);
  const [a, b] = records;
  assert.deepEqual([a.source, a.time, a.project, a.status], ['Claude Code', '08:34', 'Claude Code', 'waiting']);
  assert.deepEqual([b.source, b.time, b.project, b.status], ['Codex', '00:04', '日報', 'doing']);
  assert.match(b.title, /^検索画面を整えて/);
  assert.match(b.summary, /^レイアウトを調整しました。/);
  assert.match(b.logs, /00:01.*検索画面.*00:04.*レイアウト/s);
  assert.equal(b.next, '表示を確認');
  assert.match(b.sourceId, /^codex:2024-02-29:[a-f0-9]{24}:[a-f0-9]{16}$/);
  assert.doesNotMatch(JSON.stringify(records), /Excluded|FakePerson|HiddenValue|private-id|synthetic-id/);
});

test('reads the ends of large transcripts and skips symlinks and disabled sources', async (t) => {
  const { codexDir, claudeDir, roots } = await fixture(t);
  const old = join(codexDir, '..', '28');
  await mkdir(old);
  await save(old, 'overnight', [
    meta('overnight'),
    codex('06:00', 'user', '日付を確認して'),
    { type: 'tool', content: 'x'.repeat(550_000) },
    codex('06:05', 'assistant', '本日はうるう日です。', 'final_answer'),
  ]);
  await save(claudeDir, 'ignored', [claude('06:03', 'user', '別セッション')]);
  await save(claudeDir, 'outside', [meta('other'), codex('06:04', 'user', '含めない')]);
  await symlink(join(claudeDir, 'outside.jsonl'), join(codexDir, 'link.jsonl'));
  const records = await readSessions(day, { ...roots, claudeRoot: null });
  assert.equal(records.length, 1);
  assert.match(records[0].logs, /抜粋/);
  assert.equal(records[0].summary, '本日はうるう日です。');
});

test('rejects malformed day input before any session scan', async () => {
  const roots = { claudeRoot: null, codexRoot: null };
  await assert.rejects(readSessions('2023-02-29', roots), RangeError);
  await assert.rejects(readSessions('../../projects', roots), RangeError);
  assert.deepEqual(await readSessions(day, roots), []);
});
