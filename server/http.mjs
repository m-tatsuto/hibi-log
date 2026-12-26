import { randomUUID } from 'node:crypto';
import { agents, illustrate, subjectFor, drawingAdvice } from './illustrators.mjs';
import { cleanPlace, cleanWeather, sceneFor } from './place.mjs';
import { createWeatherLookup } from './weather.mjs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { InputError, openStore, checkDate } from './store.mjs';
import { afterword } from './afterword.mjs';
import { suggestTitle } from './day-title.mjs';
import { retrieve, asMarkdown } from './recall.mjs';
import { askModel, modelStatus, summarize } from './model.mjs';
import { memoryQuote } from './quote.mjs';
import { readSessions } from './sessions.mjs';

async function body(req) {
  const chunks = [];
  let length = 0;
  for await (const chunk of req) {
    length += chunk.length;
    if (length > 4 * 1024 * 1024) throw new InputError('送信サイズが上限を超えています。', 413);
    chunks.push(chunk);
  }
  try {
    const data = JSON.parse(Buffer.concat(chunks).toString());
    if (data && typeof data === 'object') return data;
  } catch {}
  throw new InputError('リクエストを確認してください。');
}
const assets = new Map([
  ['/', 'text/html; charset=utf-8'],
  ['/mark.svg', 'image/svg+xml'],
  ['/app.js', 'text/javascript; charset=utf-8'],
  ['/app.css', 'text/css; charset=utf-8'],
]);

export async function start(
  port = 4317,
  {
    store = openStore(),
    sessions = readSessions,
    generate = askModel,
    weatherLookup = createWeatherLookup(),
  } = {},
) {
  let reading = false,
    thinking = false;
  const previews = new Map();
  const expiry = 15 * 60_000;
  async function api(route, data) {
    switch (route) {
      case '/state': {
        const demo = store.isDemo();
        return {
          demo,
          entries: store.list(demo),
          days: store.days(demo),
          landscapes: store.landscapes(demo),
          artists: agents,
          artist: store.illustrator(),
        };
      }
      case '/weather': {
        if (data.demo !== store.isDemo() || data.confirm !== true)
          throw new InputError('天気を調べる操作を確認してください。');
        const { action, query, country, id, date } = data;
        if (action !== 'search' && action !== 'lookup') throw new InputError('操作を確認してください。');
        try {
          // Deliberately omit the journal, saved location and agent settings.
          const request = action === 'search' ? { action, query, country } : { action, id, date };
          const response = await weatherLookup(request);
          if (data.demo !== store.isDemo()) throw new Error('表示が切り替わりました。');
          return response;
        } catch (error) {
          throw new InputError(error.message);
        }
      }
      case '/artist': {
        if (data.id !== '' && !agents.some((a) => a.available && a.id === data.id))
          throw new InputError('エージェントを選んでください。');
        store.linkIllustrator(data.demo, data.id);
        return { artist: store.illustrator() };
      }
      case '/picture':
        return store.picture(data.id);
      case '/illustrate': {
        const { demo, date, hint, artist } = data;
        if (demo !== store.isDemo() || !artist || artist !== store.illustrator())
          throw new InputError('表示と連携先を確認してください。', 409);
        if (
          typeof date !== 'string' ||
          typeof hint !== 'string' ||
          hint.length > 140 ||
          data.confirm !== true
        )
          throw new InputError('絵の資料を確認してください。');
        checkDate(date);
        let place, weather;
        try {
          weather = cleanWeather(data.weather);
          place = cleanPlace(data.place);
        } catch {}
        if (!place) throw new InputError('場所を選んでください。');
        if (thinking) throw new InputError('AIが処理中です。', 409);
        thinking = true;
        try {
          const art = await illustrate(
            artist,
            subjectFor(place, date, hint),
            data.full === true,
            drawingAdvice(sceneFor(place, date, weather)),
          );
          if (demo !== store.isDemo() || artist !== store.illustrator())
            throw new InputError('表示または連携先が変わりました。', 409);
          const token = randomUUID();
          if (previews.size >= 4) previews.delete(previews.keys().next().value);
          previews.set(token, { demo, date, place, weather, art, until: Date.now() + expiry });
          const timer = setTimeout(() => previews.delete(token), expiry);
          timer.unref();
          return { token, art };
        } catch (error) {
          if (error instanceof InputError) throw error;
          throw new InputError(error.message);
        } finally {
          thinking = false;
        }
      }
      case '/landscape': {
        if (!data.token) return store.saveLandscape(data);
        const pending = previews.get(data.token);
        if (
          !pending ||
          pending.demo !== data.demo ||
          pending.date !== data.slot ||
          pending.until < Date.now()
        )
          throw new InputError('候補の期限が切れました。もう一度絵を作ってください。', 409);
        const saved = store.saveLandscape(
          { ...data, place: pending.place, weather: pending.weather },
          pending.art,
        );
        previews.delete(data.token);
        return saved;
      }
      case '/mode': {
        if (typeof data.demo !== 'boolean') throw new InputError('表示を指定してください。');
        store.useDemo(data.demo);
        return { demo: data.demo };
      }
      case '/quote':
        return memoryQuote(store, data);
      case '/search':
        return store
          .list(
            store.isDemo(),
            false,
            String(data.query || '')
              .trim()
              .slice(0, 200),
          )
          .map((r) => r.id);
      case '/entry':
        return store.visibleEntry(data.id);
      case '/create':
        return store.create(data.entries);
      case '/update':
        return store.update(data.id, data.changes);
      case '/story': {
        if (typeof data.id !== 'string') throw new InputError('記録を指定してください。');
        const item = store.get(data.id);
        if (item.demo !== data.demo || item.demo !== store.isDemo() || item.archived)
          throw new InputError('記録が見つかりません。画面を更新してください。', 404);
        return data.open === true ? item : store.later(item);
      }
      case '/preview': {
        if (reading) throw new InputError('履歴の読み込み中です。', 409);
        const day = checkDate(data.date);
        reading = true;
        try {
          const items = await sessions(day, {
            codexRoot: data.codex ? undefined : null,
            claudeRoot: data.claude ? undefined : null,
          });
          return items
            .filter((r) => !store.imported(r.sourceId))
            .map((r) => ({ ...r, continued: store.continued(r.sourceId) }));
        } finally {
          reading = false;
        }
      }
      case '/day':
        return store.saveDay(data);
      case '/afterword':
      case '/day-title': {
        if (data.demo !== store.isDemo())
          throw new InputError('表示が切り替わりました。画面を更新してください。', 409);
        if (thinking) throw new InputError('AIが処理中です。少し待ってからお試しください。', 409);
        thinking = true;
        try {
          if (route === '/afterword') return await afterword(store, data, generate);
          checkDate(data.date);
          const records = store.list(data.demo).filter((r) => r.date === data.date);
          return await suggestTitle(records, generate);
        } catch (error) {
          if (error instanceof InputError) throw error;
          return { reason: error.message };
        } finally {
          thinking = false;
        }
      }
      case '/model':
        return modelStatus();
      case '/summarize': {
        if (thinking) throw new InputError('AIが処理中です。少し待ってからお試しください。', 409);
        thinking = true;
        try {
          return await summarize(data);
        } catch (error) {
          throw new InputError(error.message);
        } finally {
          thinking = false;
        }
      }
      case '/export-all': {
        if (data.demo !== store.isDemo())
          throw new InputError('表示が切り替わりました。画面を更新してください。', 409);
        const records = store.list(data.demo, true).filter((r) => !r.archived);
        return asMarkdown(records, '', store.days(data.demo));
      }
      case '/export':
      case '/ask': {
        const { ids } = data;
        if (!Array.isArray(ids) || ids.length === 0) throw new InputError('対象になる記録がありません。');
        const demo = store.isDemo();
        const selected = new Set(ids);
        const question = String(data.question || '')
          .trim()
          .slice(0, 500);
        const records = [...selected]
          .map((id) => store.get(id))
          .filter((r) => r.demo === demo && !r.archived);
        records.sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));
        if (!records.length) throw new InputError('記録が見つかりません。画面を更新してください。');
        if (route === '/export') {
          const map = new Map(records.map((r) => [r.id, r]));
          return asMarkdown([...selected].map((id) => map.get(id)).filter(Boolean), question);
        }
        if (!question) throw new InputError('質問を入力してください。');
        if (thinking) throw new InputError('前の質問に回答しています。少し待ってからお試しください。', 409);
        const evidence = retrieve(question, records);
        thinking = true;
        try {
          const { answer, used } = await generate(question, evidence);
          return { answer, evidence: evidence.filter((r) => used.includes(r.index)) };
        } catch (error) {
          return { answer: '', reason: error.message, evidence };
        } finally {
          thinking = false;
        }
      }
      default:
        throw new InputError('ページが見つかりません。', 404);
    }
  }
  const server = createServer(async (req, res) => {
    const host = req.headers.host;
    const localPort = server.address().port;
    const json = (payload) => res.end(JSON.stringify(payload));
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Hibi-Log', '1');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; style-src 'self' 'unsafe-inline'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
    );
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    try {
      if (
        !['127.0.0.1:' + localPort, 'localhost:' + localPort].includes(host) ||
        (req.headers.origin && req.headers.origin !== 'http://' + host)
      )
        throw new InputError('接続元を確認してください。', 403);
      if (req.method === 'GET' && assets.has(req.url)) {
        const name = req.url === '/' ? '/index.html' : req.url;
        const content = await readFile(new URL('../dist' + name, import.meta.url));
        res.setHeader('Content-Type', assets.get(req.url));
        res.end(content);
        return;
      }
      if (
        req.method !== 'POST' ||
        !req.url.startsWith('/api/') ||
        req.headers['content-type'] !== 'application/json' ||
        req.headers['x-hibi'] !== '1'
      ) {
        throw new InputError('リクエストを確認してください。', 403);
      }
      json(await api(req.url.slice(4), await body(req)));
    } catch (error) {
      res.statusCode = error instanceof InputError ? error.code : 500;
      json({
        error:
          error instanceof InputError
            ? error.message
            : '処理に失敗しました。アプリの状態と入力内容を確認してください。',
      });
      if (!(error instanceof InputError)) console.error(error.code || error.name);
    }
  });
  server.on('close', () => store.close());
  await new Promise((resolve, reject) => server.once('error', reject).listen(port, '127.0.0.1', resolve));
  return server;
}
