// Render the real canvas, including the four original no-location plates.
// Each sheet is small enough for visual review. No diary, network, or AI needed.
import { build } from 'esbuild';
import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';

const root = resolve(process.argv[2] || '.'),
  dest = resolve(process.argv[3] || '.runtime/plates');
await mkdir(dest, { recursive: true });
const { scenes, lights, phases, weatherNames, countries, regions, sceneFor, cleanPlace, motifName } =
  await import(pathToFileURL(join(root, 'server/place.mjs')));
const { outputFiles } = await build({
  stdin: {
    resolveDir: root,
    loader: 'tsx',
    contents: `
 import { paintPlace } from './src/placeArt';
 import { Seasons } from './src/Seasons';
 import { createRoot } from 'react-dom/client';
 import { flushSync } from 'react-dom';
 const target=document.createElement('div');
 const root=createRoot(target);
 export function draw(spec) {
   if(spec.scene) return paintPlace(spec);
   flushSync(()=>root.render(<Seasons season={spec.phase} weather={spec.weather}/>));
   return target.firstChild;
 }`,
  },
  jsx: 'automatic',
  bundle: true,
  write: false,
  format: 'iife',
  globalName: 'plates',
  define: { 'process.env.NODE_ENV': '"production"' },
});
const samples = {
  coast: 'JP-04',
  island: 'JP-47',
  mountain: 'CH',
  forest: 'CA-QC',
  city: 'JP-13',
  village: 'JP-26',
  desert: 'MA',
  savanna: 'KE',
  river: 'GB',
  polar: 'AQ',
  fields: 'JP-01',
  lake: 'JP-25',
};
const types = [
  ['春', 4, 'north'],
  ['夏', 7, 'north'],
  ['秋', 10, 'north'],
  ['冬', 1, 'north'],
  ['雨季', 7, 'monsoon-north'],
  ['乾季', 1, 'monsoon-north'],
  ['常緑', 7, 'equatorial'],
];
const spec = (code, month, overrides = {}, weather = 'auto') => {
  const [country, region = ''] = code.split('-');
  return sceneFor(
    cleanPlace({ country, region, ...overrides }),
    '2026-' + String(month).padStart(2, '0') + '-15',
    weather,
  );
};
const sheets = {};
const weatherPass = process.argv[4] === '--weather';
const skies = weatherPass ? Object.keys(weatherNames).filter((w) => w !== 'auto') : ['auto'];
for (const weather of skies) {
  const prefix = weatherPass ? 'sky-' + weather + '-' : '';
  const note = weatherPass ? weatherNames[weather] + ' ・ ' : '';
  for (const [scene, code] of Object.entries(samples)) {
    sheets[prefix + scene] = types.flatMap(([tag, month, climate]) =>
      Object.keys(lights).map((light) => ({
        label: scenes[scene] + '　' + tag + ' ・ ' + note + lights[light],
        spec: spec(code, month, { scene, climate, light }, weather),
      })),
    );
  }
  sheets[prefix + 'original'] = Object.keys(phases)
    .slice(0, 4)
    .map((phase) => ({ label: '場所なし ・ ' + note + phases[phase], spec: { phase, weather } }));
}
function paginate(prefix, items) {
  for (let i = 0; i < items.length; i += 24) sheets[prefix + (1 + i / 24)] = items.slice(i, i + 24);
}
function local(code, name) {
  const view = spec(code, 12);
  return {
    label:
      code +
      '　' +
      name +
      ' ・ ' +
      (motifName ? motifName(view) : scenes[view.scene]) +
      ' ・ ' +
      (view.climate === 'equatorial' ? '常緑' : phases[view.phase]),
    spec: view,
  };
}
paginate(
  'jp',
  regions('JP').map((r) => local('JP-' + r.code, r.name)),
);
paginate(
  'world',
  countries.map((r) => local(r.code, r.name)),
);
paginate(
  'layouts',
  Object.entries(samples).flatMap(([scene, code]) =>
    [0, 1, 2, 3].map((variant) => ({
      label: scenes[scene] + ' ・ 構図 ' + (variant + 1),
      spec: spec(code, 4, { scene, variant }),
    })),
  ),
);
sheets.landmarks = [
  'JP-13',
  'JP-23',
  'JP-27',
  'JP-40',
  'FR-75C',
  'CN-SH',
  'TW-TPE',
  'MY-14',
  'GB-WSM',
  'US-NY',
  'US-DC',
  'DE-BE',
  'TR-34',
  'AE-DU',
  'AU-NSW',
  'SG',
  'HK',
]
  .map((code) => ({ label: code, spec: spec(code, 6, { scene: 'city' }) }))
  .concat(
    ['JP', 'GB', 'BR', 'EG'].map((code) => ({
      label: code + ' ・ 川',
      spec: spec(code, 6, { scene: 'river' }),
    })),
  );
// The optional longer pass covers every remaining subdivision with the
// same date as the JP and country sheets. Keep the quick sample set small.
const remaining = process.argv[4] === '--subdivisions';
if (remaining) {
  paginate(
    'regions',
    countries
      .filter(({ code }) => code !== 'JP')
      .flatMap(({ code }) => regions(code).map((r) => local(code + '-' + r.code, r.name))),
  );
}
const selected = weatherPass ? /^sky-/ : remaining ? /^regions/ : new RegExp(process.argv[4] || '');
const browser = await chromium.launch({ channel: 'chrome' });
const failures = [];
let total = 0;
try {
  const page = await browser.newPage();
  await page.route('**/*', (r) => r.abort());
  await page.addScriptTag({ content: outputFiles[0].text });
  for (const [name, rows] of Object.entries(sheets)) {
    if (!selected.test(name)) continue;
    const { image, stats } = await page.evaluate((rows) => {
      const sheet = document.createElement('canvas');
      sheet.width = 1680;
      sheet.height = Math.ceil(rows.length / 4) * 200;
      const ctx = sheet.getContext('2d');
      ctx.fillStyle = '#fdfbf6';
      ctx.fillRect(0, 0, sheet.width, sheet.height);
      ctx.textAlign = 'center';
      ctx.font = '14px sans-serif';
      ctx.fillStyle = '#443e39';
      const stats = rows.map(({ spec, label }, i) => {
        const x = (i % 4) * 420,
          y = Math.floor(i / 4) * 200;
        const art = plates.draw(spec);
        ctx.drawImage(art, x + 5, y, 410, 164);
        ctx.fillText(label, x + 210, y + 180, 404);
        const d = art.getContext('2d').getImageData(0, 0, art.width, art.height).data;
        let sum = 0,
          n = 0,
          alpha = 0,
          min = 255,
          max = 0;
        for (let j = 0; j < d.length; j += 4 * 67) {
          if (d[j + 3] < 128) continue;
          const y = d[j] * 0.299 + d[j + 1] * 0.587 + d[j + 2] * 0.114;
          sum += y;
          min = Math.min(min, y);
          max = Math.max(max, y);
          n++;
        }
        alpha = (n * 67 * 4) / d.length;
        if (spec.scene) art.width = 0;
        return { label, alpha, contrast: max - min, mean: sum / n };
      });
      return { image: sheet.toDataURL('image/jpeg', 0.94).split(',')[1], stats };
    }, rows);
    await writeFile(join(dest, name + '.jpg'), Buffer.from(image, 'base64'));
    await writeFile(join(dest, name + '.json'), JSON.stringify(stats));
    for (const row of stats) {
      if (!(row.alpha > 0.43 && row.alpha < 0.97 && row.contrast > 65)) failures.push({ name, ...row });
    }
    total += stats.length;
  }
  console.log(total, 'paintings checked');
  assert.equal(failures.length, 0, JSON.stringify(failures.slice(0, 10)));
} finally {
  await browser.close();
}
