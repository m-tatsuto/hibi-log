// Import identity is provider : original day : session hash : snapshot hash.
// The editable project, title and displayed date cannot establish a connection.
const identity = /^(codex|claude):(\d{4}-\d\d-\d\d):([0-9a-f]{24}):[0-9a-f]{16}$/;

export function laterRecords(db, item) {
  const origin = identity.exec(item.sourceId);
  if (!origin || item.archived) return [];
  const [, provider, start, session] = origin;
  const rows = db.prepare(`
    SELECT id, json_extract(entry,'$.sourceId') AS sourceId, json_extract(entry,'$.date') AS date,
      json_extract(entry,'$.title') AS title, json_extract(entry,'$.status') AS status
    FROM journal
    WHERE demo=? AND json_extract(entry,'$.archived')=0
      AND json_extract(entry,'$.sourceId') GLOB ?
      AND json_extract(entry,'$.date')>?
    ORDER BY date, json_extract(entry,'$.time') DESC, rowid DESC
  `).all(Number(item.demo), `${provider}:????-??-??:${session}:*`, item.date);

  // An import can capture several snapshots of a single day's conversation.
  // Keep the latest visible one. A redated snapshot cannot create a new day.
  const dates = new Set();
  const later = [];
  for (const { sourceId, ...row } of rows) {
    const match = identity.exec(sourceId);
    if (!match || match[2] <= start || dates.has(row.date)) continue;
    dates.add(row.date);
    later.push(row);
  }
  return later;
}
