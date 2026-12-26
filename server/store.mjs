import { cleanPlace, cleanWeather } from './place.mjs';
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { homedir } from 'node:os';
import { randomUUID } from 'node:crypto';
import { examples } from './sample.mjs';
import { laterRecords } from './story.mjs';

export const defaultPath = join(
  homedir(),
  process.platform === 'darwin' ? 'Library/Application Support' : '.local/share',
  'HibiLog',
  'journal.sqlite',
);
export class InputError extends Error {
  constructor(message, code = 400) {
    super(message);
    this.code = code;
  }
}
export function checkDate(date) {
  const timestamp = Date.parse(date);
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    !Number.isFinite(timestamp) ||
    new Date(timestamp).toISOString().slice(0, 10) !== date
  ) {
    throw new InputError('日付を確認してください。');
  }
  return date;
}
function placeValue(input) {
  try {
    return cleanPlace(input);
  } catch {
    throw new InputError('場所と風景の設定を確認してください。');
  }
}
function weatherValue(value) {
  try {
    return cleanWeather(value);
  } catch {
    throw new InputError('天気を選び直してください。');
  }
}

// A day can have weather without a place. Legacy rows are a place or null.
// Keep both choices in the same revision and never store a weather search.
function unpackLandscape(raw) {
  const { weather, ...place } = JSON.parse(raw) ?? {};
  return { place: place.country ? place : null, ...(weather ? { weather } : {}) };
}

const limits = {
  title: 180,
  summary: 650,
  details: 30000,
  next: 1500,
  logs: 150000,
  project: 80,
  source: 50,
  sourceId: 256,
  date: 10,
  time: 5,
  status: 12,
};
function clean(input) {
  if (!input || typeof input !== 'object') throw new InputError('記録を指定してください。');
  const entry = {};
  for (const [field, size] of Object.entries(limits)) {
    const value = input[field] ?? '';
    if (typeof value !== 'string' || value.length > size || value.includes('\0'))
      throw new InputError(`${field} の入力を確認してください（上限${size}文字）。`);
    entry[field] = value.trim();
  }
  checkDate(entry.date);
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(entry.time)) throw new InputError('時刻を確認してください。');
  if (!entry.title) throw new InputError('作業名を入力してください。');
  if (!['doing', 'waiting', 'done'].includes(entry.status)) throw new InputError('状態を選択してください。');
  entry.source ||= '手入力';
  entry.project ||= '未分類';
  if (input.place != null) entry.place = placeValue(input.place);
  const weather = weatherValue(input.weather);
  if (weather !== 'auto') entry.weather = weather;
  entry.bookmarked = !!input.bookmarked;
  entry.archived = !!input.archived;
  return entry;
}
export function openStore(path = process.env.HIBI_DB || defaultPath) {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(path);
  db.exec(`PRAGMA busy_timeout=3000;
    CREATE TABLE IF NOT EXISTS journal (
      id TEXT PRIMARY KEY, demo INTEGER NOT NULL, revision INTEGER NOT NULL DEFAULT 1, entry TEXT NOT NULL
    );
    CREATE UNIQUE INDEX IF NOT EXISTS origin ON journal(json_extract(entry,'$.sourceId')) WHERE json_extract(entry,'$.sourceId') != '';
    CREATE TABLE IF NOT EXISTS days (
      demo INTEGER NOT NULL, date TEXT NOT NULL, title TEXT NOT NULL DEFAULT '', note TEXT NOT NULL DEFAULT '',
      revision INTEGER NOT NULL, PRIMARY KEY(demo,date)
    );
    CREATE TABLE IF NOT EXISTS landscapes (
      demo INTEGER NOT NULL, slot TEXT NOT NULL, revision INTEGER NOT NULL, place TEXT,
      PRIMARY KEY(demo, slot)
    );
    CREATE TABLE IF NOT EXISTS illustrations (
      demo INTEGER NOT NULL, slot TEXT NOT NULL, id TEXT UNIQUE NOT NULL, content TEXT NOT NULL,
      PRIMARY KEY(demo,slot)
    );
    CREATE TABLE IF NOT EXISTS settings (name TEXT PRIMARY KEY, value INTEGER NOT NULL);`);
  const transaction = (action) => {
    db.exec('BEGIN IMMEDIATE');
    try {
      const result = action();
      db.exec('COMMIT');
      return result;
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
  };
  function useDemo(value) {
    db.prepare("INSERT OR REPLACE INTO settings VALUES('demo',?)").run(Number(value));
  }
  function isDemo() {
    return !!db.prepare("SELECT value FROM settings WHERE name='demo'").get()?.value;
  }
  function insert(entry, demo = false) {
    const id = randomUUID();
    db.prepare('INSERT INTO journal (id,demo,entry) VALUES(?,?,?)').run(
      id,
      Number(demo),
      JSON.stringify(clean(entry)),
    );
    return id;
  }
  transaction(() => {
    if (db.prepare("SELECT name FROM settings WHERE name='demo'").get()) return;
    examples().forEach((entry) => insert(entry, true));
    useDemo(true);
  });
  function create(entries) {
    if (!Array.isArray(entries) || entries.length < 1 || entries.length > 60)
      throw new InputError('1〜60件を選んでください。');
    return transaction(() => {
      const ids = [];
      for (const entry of entries) {
        if (entry?.sourceId && imported(entry.sourceId)) continue;
        ids.push(insert({ ...entry, archived: false }));
      }
      if (ids.length) useDemo(false);
      return ids;
    });
  }
  function pastLogs(demo, today) {
    return db
      .prepare(
        `SELECT id, json_extract(entry,'$.date') AS date, json_extract(entry,'$.source') AS source,
          json_extract(entry,'$.sourceId') AS sourceId, substr(json_extract(entry,'$.logs'), 1, 240) AS logs
          FROM journal WHERE demo=? AND json_extract(entry,'$.date')<?
          AND NOT json_extract(entry,'$.archived') AND json_extract(entry,'$.logs')!=''
          ORDER BY rowid DESC`,
      )
      .iterate(Number(demo), today);
  }
  function imported(id) {
    return !!db.prepare("SELECT id FROM journal WHERE json_extract(entry,'$.sourceId') = ?").get(id);
  }
  function continued(id) {
    const prefix = id.slice(0, id.lastIndexOf(':') + 1);
    return !!db
      .prepare("SELECT id FROM journal WHERE instr(json_extract(entry,'$.sourceId'),?)=1 LIMIT 1")
      .get(prefix);
  }
  function get(id) {
    const row = db.prepare('SELECT entry, revision, demo FROM journal WHERE id=?').get(id);
    if (!row) throw new InputError('記録が見つかりません。', 404);
    return { ...JSON.parse(row.entry), id, revision: row.revision, demo: !!row.demo };
  }
  function visibleEntry(id) {
    const entry = get(id);
    if (entry.demo !== isDemo()) throw new InputError('記録が見つかりません。画面を更新してください。', 404);
    return entry;
  }
  function update(id, data) {
    return transaction(() => {
      const current = visibleEntry(id);
      if (current.revision !== data?.revision)
        throw new InputError('別の画面で更新されています。再読み込みしてから編集してください。', 409);
      const revised = clean({ ...current, ...data, sourceId: current.sourceId });
      db.prepare('UPDATE journal SET revision=revision+1, entry=? WHERE id=?').run(
        JSON.stringify(revised),
        id,
      );
      return get(id);
    });
  }
  function list(demo = isDemo(), full = false, keyword = '') {
    const fields = full ? 'entry' : "json_remove(entry,'$.logs','$.details','$.sourceId') AS entry";
    const where = keyword
      ? "AND instr(lower(json_extract(entry,'$.title')||char(10)||json_extract(entry,'$.summary')||char(10)||json_extract(entry,'$.project')||char(10)||json_extract(entry,'$.details')||char(10)||json_extract(entry,'$.logs')||char(10)||json_extract(entry,'$.next')||char(10)||json_extract(entry,'$.source')),lower(?))>0"
      : '';
    const rows = db
      .prepare(
        `SELECT id,revision,${fields} FROM journal WHERE demo=? ${where} ORDER BY json_extract(entry,'$.date') DESC, json_extract(entry,'$.time') DESC, rowid DESC`,
      )
      .all(Number(demo), ...(keyword ? [keyword] : []));
    return rows.map(({ id, revision, entry }) => ({ id, revision, demo, ...JSON.parse(entry) }));
  }
  function days(demo = isDemo()) {
    const rows = db.prepare('SELECT date, title, note, revision FROM days WHERE demo=?').all(Number(demo));
    return Object.fromEntries(rows.map(({ date, ...fields }) => [date, fields]));
  }
  function saveDay({ demo, date, title, note, revision }) {
    checkDate(date);
    if (typeof date !== 'string' || typeof title !== 'string' || title.length > 60 || /[\r\n\0]/u.test(title))
      throw new InputError('一日の名前は60文字以内の一行で入力してください。');
    if (note !== undefined && (typeof note !== 'string' || note.length > 200 || /[\r\n\0]/u.test(note)))
      throw new InputError('ひとことは200文字以内の一行で入力してください。');
    return transaction(() => {
      if (demo !== isDemo()) throw new InputError('表示が切り替わりました。画面を更新してください。', 409);
      const scope = Number(demo);
      const current = db.prepare('SELECT revision, note FROM days WHERE demo=? AND date=?').get(scope, date);
      if (revision !== (current?.revision ?? 0))
        throw new InputError('別の画面で更新されています。再読み込みしてから編集してください。', 409);
      // Preserve the revision even when cleared, so an old tab cannot restore an erased name.
      const text = note?.trim() ?? current?.note ?? '';
      db.prepare(
        `INSERT INTO days (demo,date,title,note,revision) VALUES(?,?,?,?,1)
        ON CONFLICT(demo,date) DO UPDATE SET title=excluded.title, note=excluded.note, revision=revision+1`,
      ).run(scope, date, title.trim(), text);
      return { title: title.trim(), note: text, revision: revision + 1 };
    });
  }
  function landscapes(demo = isDemo()) {
    const rows = db
      .prepare(
        `SELECT slot,revision,place,illustrations.id AS picture FROM landscapes
      LEFT JOIN illustrations USING(demo,slot) WHERE landscapes.demo=?`,
      )
      .all(Number(demo));
    return Object.fromEntries(
      rows.map(({ slot, revision, place, picture }) => [
        slot,
        { revision, ...unpackLandscape(place), picture },
      ]),
    );
  }
  function picture(id) {
    if (typeof id !== 'string') throw new InputError('絵を指定してください。');
    const row = db
      .prepare('SELECT content FROM illustrations WHERE demo=? AND id=?')
      .get(Number(isDemo()), id);
    if (!row) throw new InputError('絵が見つかりません。', 404);
    return JSON.parse(row.content);
  }
  function illustrator() {
    return db.prepare('SELECT value FROM settings WHERE name=?').get('art:' + Number(isDemo()))?.value || '';
  }
  function linkIllustrator(demo, id) {
    if (demo !== isDemo()) throw new InputError('表示が切り替わりました。', 409);
    db.prepare('INSERT OR REPLACE INTO settings(name,value) VALUES(?,?)').run('art:' + Number(demo), id);
  }
  function saveLandscape({ demo, slot, revision, place, pictureId, weather }, artwork) {
    if (typeof slot !== 'string' || place === undefined) throw new InputError('場所を指定してください。');
    if (slot !== 'home') checkDate(slot);
    const value = placeValue(place);
    const sky = weatherValue(weather);
    if (slot === 'home' && sky !== 'auto') throw new InputError('天気は日付ごとに選んでください。');
    // Choosing a seasonal sky can override a memo even on a placeless day.
    // Removing the day override omits weather and restores the memo's sky.
    const explicit = sky !== 'auto' || (!value && slot !== 'home' && weather !== undefined);
    const json = JSON.stringify(explicit ? { ...value, weather: sky } : value);
    return transaction(() => {
      if (demo !== isDemo()) throw new InputError('表示が切り替わりました。画面を更新してください。', 409);
      const current = db
        .prepare('SELECT revision FROM landscapes WHERE demo=? AND slot=?')
        .get(Number(demo), slot);
      if ((current?.revision ?? 0) !== revision)
        throw new InputError('場所が別の画面で変わりました。再読み込みしてください。', 409);
      db.prepare(
        `INSERT INTO landscapes(demo,slot,revision,place) VALUES(?,?,1,?)
        ON CONFLICT(demo,slot) DO UPDATE SET revision=revision+1, place=excluded.place`,
      ).run(Number(demo), slot, json);
      let picture = null;
      if (artwork && value && slot !== 'home') {
        picture = randomUUID();
        db.prepare('INSERT OR REPLACE INTO illustrations(demo,slot,id,content) VALUES(?,?,?,?)').run(
          Number(demo),
          slot,
          picture,
          JSON.stringify(artwork),
        );
      } else if (pictureId && value) {
        const existing = db
          .prepare('SELECT id FROM illustrations WHERE demo=? AND slot=?')
          .get(Number(demo), slot);
        if (existing?.id !== pictureId)
          throw new InputError('絵が変わりました。画面を更新してください。', 409);
        picture = pictureId;
      } else {
        db.prepare('DELETE FROM illustrations WHERE demo=? AND slot=?').run(Number(demo), slot);
      }
      return { revision: revision + 1, ...unpackLandscape(json), picture };
    });
  }
  const later = (item) => laterRecords(db, item);
  return {
    get,
    visibleEntry,
    list,
    days,
    saveDay,
    landscapes,
    saveLandscape,
    picture,
    illustrator,
    linkIllustrator,
    isDemo,
    useDemo,
    create,
    imported,
    continued,
    pastLogs,
    update,
    later,
    close: () => db.close(),
  };
}
