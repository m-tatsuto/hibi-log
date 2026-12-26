import { createHash } from 'node:crypto';
import { constants } from 'node:fs';
import { lstat, open, readdir } from 'node:fs/promises';
import { homedir } from 'node:os';
import { basename, join } from 'node:path';

const two = (value) => String(value).padStart(2, '0');
const dateOf = (date) => [date.getFullYear(), two(date.getMonth() + 1), two(date.getDate())].join('-');
const timeOf = (date) => two(date.getHours()) + ':' + two(date.getMinutes());
const limit = (s, n) => (s.length <= n ? s : s.slice(0, n - 1).toWellFormed() + '…');

async function entries(dir) {
  if (!dir) return [];
  try {
    if ((await lstat(dir)).isDirectory()) return await readdir(dir, { withFileTypes: true });
  } catch (error) {
    if (!['ENOENT', 'ENOTDIR', 'EACCES', 'EPERM'].includes(error.code)) throw error;
  }
  return [];
}

// Bound concurrent metadata reads, especially for machines with many Claude projects.
async function batches(items, read) {
  const result = [];
  for (let i = 0; i < items.length; i += 16) {
    result.push(...(await Promise.all(items.slice(i, i + 16).map(read))));
  }
  return result;
}

async function recentFiles(root, codex, start, end) {
  if (!root) return [];
  const previous = new Date(start);
  previous.setDate(previous.getDate() - 1);
  // Also cover overnight sessions. Claude subagent transcripts are in subdirectories.
  const directories = codex
    ? [start, previous, ...(start.getTimezoneOffset() > 0 ? [end] : [])].map((d) =>
        join(root, ...dateOf(d).split('-')),
      )
    : (await entries(root))
        .filter((d) => d.isDirectory())
        .slice(0, 1024)
        .map((d) => join(root, d.name));
  const paths = (await batches(directories, entries))
    .flat()
    .filter((f) => f.isFile() && f.name.endsWith('.jsonl') && !f.name.startsWith('agent-'))
    .slice(0, 4096)
    .map((f) => join(f.parentPath, f.name));
  const files = await batches(paths, async (path) => {
    const info = await lstat(path).catch(() => null);
    if (!info?.isFile() || !info.size || info.mtimeMs < start) return;
    // Prefer sessions last modified on this date, then sessions continued afterward.
    return { path, rank: info.mtimeMs < end ? -info.mtimeMs : info.mtimeMs };
  });
  return files
    .filter(Boolean)
    .sort((a, b) => a.rank - b.rank)
    .slice(0, 144);
}

async function chunk(file, position, size) {
  const buffer = Buffer.alloc(size);
  const { bytesRead } = await file.read(buffer, 0, size, position);
  return buffer.subarray(0, bytesRead);
}

function parse(line) {
  try {
    return JSON.parse(line);
  } catch {
    return null;
  } // An active session can end mid-line.
}

function personalSession(meta) {
  return (
    meta &&
    !meta.parent_thread_id &&
    !meta.agent_role &&
    !meta.agent_nickname &&
    (!meta.thread_source || ['user', 'interactive'].includes(meta.thread_source)) &&
    (!meta.source || ['cli', 'vscode', 'app', 'desktop', 'app-server', 'user'].includes(meta.source))
  );
}

async function sample(path, codex) {
  const file = await open(path, constants.O_RDONLY | (constants.O_NOFOLLOW || 0));
  try {
    const { size } = await file.stat();
    const header = await chunk(file, 0, Math.min(size, 32 * 1024));
    if (codex) {
      const first = parse(header.toString('utf8').split('\n', 1)[0]);
      if (first?.type === 'session_meta' && !personalSession(first.payload)) return;
    }
    // Skip the potentially very large middle (tool calls, screenshots, etc.).
    const headSize = (codex ? 320 : 96) * 1024;
    const tailSize = 96 * 1024;
    const partial = size > headSize + tailSize;
    const rest = await chunk(file, header.length, (partial ? headSize : size) - header.length);
    const lines = Buffer.concat([header, rest]).toString('utf8').split('\n');
    if (partial) {
      lines.pop();
      const tail = await chunk(file, size - tailSize, tailSize);
      lines.push(...tail.toString('utf8').split('\n').slice(1));
    }
    return { lines, partial };
  } finally {
    await file.close();
  }
}

function redact(text) {
  return text
    .replace(/<oai-mem-citation>[\s\S]*/gi, '')
    .replace(/```[\s\S]*?(?:```|$)/g, '［コード省略］')
    .replace(/-----BEGIN [^-]*PRIVATE KEY-----[\s\S]*/gi, '［秘密鍵省略］')
    .replace(/(?:https?|ssh|postgres(?:ql)?|mysql|mongodb):\/\/[^\s)）]+/gi, '［URL］')
    .replace(/(?:\/(?:Users|home|private|var|tmp)\/|~\/|[a-z]:[\\/]Users[\\/])[^\s)）`]*/gi, '［パス］')
    .replace(/[\w.+-]{1,256}@[\w.-]+\.[a-z]{2,}/gi, '［メール］')
    .replace(
      /^.*(?:authorization|bearer\s|cookie\s*:|(?:password|passwd|api[_ -]?key|secret|token|パスワード|トークン|秘密鍵|APIキー)["']?\s*(?:[:=：]|は|が)).*$/gim,
      '［機密情報省略］',
    )
    .replace(
      /(?:sk-|gh[pousr]_|github_pat_|xox[baprs]-|AKIA|AIza)[\w.-]{6,}|[A-Za-z0-9_+/=-]{32,}/g,
      '［伏字］',
    )
    .trim();
}

function ordinaryText(row, codex) {
  const msg = codex ? row.payload : row.message;
  if (!msg || !['user', 'assistant'].includes(msg.role)) return;
  if (codex) {
    if (row.type !== 'response_item' || msg.type !== 'message') return;
    if (msg.role === 'assistant' && msg.phase && msg.phase !== 'final_answer') return;
  } else if (
    row.type !== msg.role ||
    row.isMeta ||
    row.isSidechain ||
    row.agentId ||
    row.isCompactSummary ||
    row.isApiErrorMessage ||
    row.toolUseResult ||
    row.sourceToolAssistantUUID
  )
    return;
  const expected = codex ? (msg.role === 'user' ? 'input_text' : 'output_text') : 'text';
  const blocks = Array.isArray(msg.content) ? msg.content : [{ type: expected, text: msg.content }];
  if (blocks.some((block) => block?.type === 'tool_result')) return;
  const text = blocks
    .filter((block) => block?.type === expected && typeof block.text === 'string')
    .map((block) => block.text.trim())
    .filter(
      (s) =>
        !/^(?:<|#\s*AGENTS\.md\b|Message Type:|\[Request interrupted|This session is being continued from a previous conversation)/i.test(
          s,
        ),
    )
    .join('\n');
  if (
    /<(?:environment_context|instructions|system-reminder|subagent_notification|tool_result|developer_message)\b/i.test(
      text,
    )
  )
    return;
  return limit(redact(text.slice(0, 16_384)), 3400);
}

function plain(text) {
  return text
    .replace(/\[([^\]\n]+)\]\([^)\n]+\)/g, '$1')
    .replace(/^[\s#>*-]+/, '')
    .replace(/[`*]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function candidate({ lines, partial }, codex, day, path) {
  const source = codex ? 'Codex' : 'Claude Code';
  const messages = [];
  let meta, cwd, id;
  for (const line of lines) {
    const row = parse(line);
    if (!row) continue;
    if (codex && row.type === 'session_meta') {
      if (!personalSession(row.payload)) return;
      meta ??= row.payload;
      cwd = meta.cwd;
      id = meta.session_id || meta.id;
      continue;
    }
    const at = new Date(row.timestamp);
    if (dateOf(at) !== day) continue;
    const body = ordinaryText(row, codex);
    if (!body) continue;
    if (!codex) {
      cwd ??= row.cwd;
      id ??= row.sessionId;
    }
    messages.push({ at, body, user: (codex ? row.payload : row.message).role === 'user' });
  }
  if (codex && !meta) return;
  messages.sort((a, b) => a.at - b.at);
  const first = messages.find((m) => m.user);
  if (!first) return;
  const last = messages.at(-1);
  const request = messages.findLast((m) => m.user);
  const reply = last.user ? '' : last.body;
  const key = createHash('sha256')
    .update(String(id || path))
    .digest('hex')
    .slice(0, 24);
  const project =
    typeof cwd === 'string' && cwd !== homedir() && !/^\/(?:Users|home)\/[^/]+\/?$/.test(cwd)
      ? redact(basename(cwd))
      : '';
  const version = createHash('sha256')
    .update(last.at.toISOString())
    .update(last.body)
    .digest('hex')
    .slice(0, 16);
  const history = messages.map((m) => `[${timeOf(m.at)}] ${m.user ? '自分' : source}\n${m.body}`).join('\n\n');
  const logs =
    history.length > 7900
      ? history.slice(0, 2400).toWellFormed() + '\n\n（中略）\n\n' + history.slice(-5400).toWellFormed()
      : history;
  return {
    sourceId: `${codex ? 'codex' : 'claude'}:${day}:${key}:${version}`,
    source,
    date: day,
    time: timeOf(last.at),
    project: limit(project || source, 48),
    title: limit(plain(first.body) || source, 64),
    summary: limit(plain(reply) || '直近の依頼への回答は抜粋に含まれていません。', 160),
    details: limit('直近の依頼\n' + limit(request.body, 650) + (reply ? '\n\n回答\n' + reply : ''), 2000),
    logs: (partial ? '（セッションの冒頭と末尾から抜粋）\n\n' : '') + logs,
    next: limit(
      plain(
        reply.match(
          /^(?:#+\s*|-\s*)?(?:次にやること|次の作業|次のステップ|次の一手|Next steps?)\s*[:：]\s*(.+)/im,
        )?.[1] || '',
      ),
      140,
    ),
    // A final message does not mean that the task was finished.
    status: /(?:承認|確認|返答)待ち(?:です|の状態です|[。\n]|$)/.test(reply) ? 'waiting' : 'doing',
  };
}

/** Local-only, read-only preview. No background scanning. A null root disables that source. */
export async function readSessions(
  day,
  {
    codexRoot = join(homedir(), '.codex', 'sessions'),
    claudeRoot = join(homedir(), '.claude', 'projects'),
  } = {},
) {
  const start = new Date(`${day}T00:00:00`);
  if (typeof day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(day) || dateOf(start) !== day) {
    throw new RangeError('正しい日付を指定してください。');
  }
  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  const candidates = new Map();
  for (const [root, codex] of [
    [codexRoot, true],
    [claudeRoot, false],
  ]) {
    let reads = 0;
    for (const { path } of await recentFiles(root, codex, start, end)) {
      const data = await sample(path, codex).catch((error) => {
        if (!['ENOENT', 'ELOOP', 'EACCES', 'EPERM', 'EISDIR'].includes(error.code)) throw error;
      });
      if (!data) continue;
      const record = candidate(data, codex, day, path);
      if (record && !candidates.has(record.sourceId)) candidates.set(record.sourceId, record);
      if (++reads === 60) break;
    }
  }
  return [...candidates.values()].sort((a, b) => b.time.localeCompare(a.time)).slice(0, 60);
}
