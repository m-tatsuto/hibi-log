import { build } from 'esbuild';
import { join, resolve } from 'node:path';
import { readFile, mkdir, writeFile } from 'node:fs/promises';

// Build only drawing and selection code. The result can be read offline and
// doesn't load a journal, a local API client, or any image-generation adapter.
const dest = resolve('.runtime/art-book');
await mkdir(dest, { recursive: true });
async function art(root, name) {
  const bundled = await build({
    stdin: {
      resolveDir: resolve(root),
      contents: `
  import {paintPlace} from './src/placeArt';
  import {paintSeason} from './src/Seasons';
  import * as api from './server/place.mjs';
  export {api};
  export function draw(spec){return spec.scene?paintPlace(spec):paintSeason(spec.phase, spec.weather)}
 `,
    },
    // In the first release the four plates were private to the React component.
    // Expose them only for this bundle. Leave the archived sources untouched.
    plugins:
      name === 'prior'
        ? [
            {
              name: 'legacy-lake',
              setup(ctx) {
                ctx.onLoad({ filter: /\/Seasons\.tsx$/ }, async ({ path }) => {
                  const source = await readFile(path, 'utf8');
                  if (!source.includes('function paint(season: Season)')) return;
                  return { loader: 'tsx', contents: source + '\nexport { paint as paintSeason };' };
                });
              },
            },
          ]
        : [],
    write: false,
    bundle: true,
    jsx: 'automatic',
    globalName: name,
    format: 'iife',
    minify: true,
    legalComments: 'inline',
    define: { 'process.env.NODE_ENV': '"production"' },
  });
  return bundled.outputFiles[0].text;
}
const here = (path) => readFile(new URL(path, import.meta.url), 'utf8');
const css = await here('gallery.css');
const body = await here('body.html');
const js =
  (await art('.', 'current')) +
  (process.argv[2] ? await art(process.argv[2], 'prior') : '') +
  (await here('gallery.js'));
if (/fetch\(|\/api\/|localStorage|<\/script/i.test(js)) throw Error('Unexpected gallery content');
const html = (style, script) =>
  `<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>風景の見本帳 ｜ 日々ログ</title>${style}<body>${body}${script}</body></html>`;
await writeFile(
  join(dest, 'landscapes.html'),
  html('<style>' + css + '</style>', '<script>' + js + '</script>'),
);
await writeFile(
  join(dest, 'art.html'),
  html('<link rel="stylesheet" href="art.css">', '<script src="art.js"></script>'),
);
await writeFile(join(dest, 'art.css'), css);
await writeFile(join(dest, 'art.js'), js);
