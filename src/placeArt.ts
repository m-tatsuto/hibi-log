// A miniature landscape painted in four passes: sky, distant relief, local
// landmarks and foreground. Coordinates are in points on a 600 × 240 sheet.
import type { Brush, Point, Paint } from './brush';
import type { sceneFor } from '../server/place.mjs';
import { weatherWash } from './weatherArt';
import { paintInland } from './inlandArt';
import { paintTown } from './townArt';
import { paintShore } from './shoreArt';

type PlaceArt = ReturnType<typeof sceneFor>;

const colors = {
  spring: {
    sky: '#8ac3d9',
    haze: '#ffe5c5',
    far: '#9ab8b2',
    near: '#597771',
    dark: '#334e44',
    grass: '#acb95f',
    sun: '#ff955a',
    water: '#499c9d',
    leaf: ['#924b59', '#cc7583', '#f8a3af', '#fdd6cf', '#fff2dd'],
  },
  summer: {
    sky: '#2c92c8',
    haze: '#e6f4e1',
    far: '#7aa9ae',
    near: '#3c7c77',
    dark: '#19463d',
    grass: '#9abe58',
    sun: '#ffd25a',
    water: '#317e9c',
    leaf: ['#274e35', '#417944', '#6a9b37', '#a8c347', '#e2de6d'],
  },
  autumn: {
    sky: '#a9989c',
    haze: '#ffd39d',
    far: '#b98068',
    near: '#8f5b43',
    dark: '#513d35',
    grass: '#cea245',
    sun: '#ff722c',
    water: '#bc7a5e',
    leaf: ['#70362a', '#a03922', '#e75520', '#ffa035', '#ffcd52'],
  },
  winter: {
    sky: '#719dba',
    haze: '#fff4e4',
    far: '#9eb0be',
    near: '#668195',
    dark: '#314859',
    grass: '#f7f9f8',
    sun: '#ffa756',
    water: '#568ea7',
    leaf: ['#62778d', '#94adbf', '#bed1d5', '#e8f4f6', '#fffefa'],
  },
  wet: {
    sky: '#52849d',
    haze: '#e1e7c7',
    far: '#80a5a1',
    near: '#3d7767',
    dark: '#194940',
    grass: '#76994b',
    sun: '#fbd896',
    water: '#419c91',
    leaf: ['#164a44', '#17705b', '#3c9164', '#8dc354', '#bed86e'],
  },
  dry: {
    sky: '#75adbf',
    haze: '#ffe4a6',
    far: '#bd916b',
    near: '#916443',
    dark: '#49352d',
    grass: '#d29b49',
    sun: '#ff8c3c',
    water: '#698d8b',
    leaf: ['#4e5535', '#767839', '#aca047', '#e4b949', '#ffe294'],
  },
};

export function paintPlace({
  scene,
  phase,
  seed,
  light,
  country,
  region,
  biome,
  relief,
  layout,
  month,
  weather = 'auto',
  snow: snowCover,
  rain,
  climate,
}: PlaceArt): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  const scale = 2;
  canvas.width = 600 * scale;
  canvas.height = 240 * scale;
  const c = canvas.getContext('2d')!;
  c.scale(scale, scale);
  c.lineCap = 'round';
  c.lineJoin = 'round';
  const air = weatherWash(c, weather, seed, light);
  const snowy = snowCover;
  const tropical = biome === 'tropical';
  const evergreen = tropical || climate === 'equatorial';
  const p = { ...colors[phase] };
  const blossom = ['JP', 'CN', 'KR', 'TW'].includes(country) && !tropical && phase === 'spring';
  if (phase === 'spring' && !blossom) {
    p.leaf = ['#385938', '#739347', '#9db750', '#bdd669', '#f0edbd'];
  }
  if (phase === 'winter' && !snowy)
    Object.assign(p, {
      grass: '#baa67b',
      near: '#697f78',
      leaf: ['#5a5141', '#887256', '#9a8764', '#bfaa78', '#dcc5a3'],
    });
  if (climate === 'equatorial')
    Object.assign(p, {
      sky: '#409fc1',
      haze: '#d5eddb',
      near: '#2f726b',
      water: '#28878e',
      grass: '#7fb65c',
    });
  if (biome === 'mild' && phase === 'winter')
    Object.assign(p, { grass: '#91a065', leaf: ['#344d44', '#477258', '#637c57', '#8e9f5f', '#c4c67a'] });
  if (scene === 'polar')
    Object.assign(p, {
      far: '#7195b0',
      near: '#536e92',
      dark: '#243f60',
      water: '#315783',
      grass: '#f2f9fb',
    });
  if ((biome === 'arid' || scene === 'desert') && !(country === 'JP' && region === '31'))
    Object.assign(p, {
      far: '#cd9270',
      near: '#a26d54',
      grass: '#dca968',
      dark: '#573e35',
      leaf: ['#53522b', '#71632f', '#9d9348', '#c2b964', '#dfd797'],
    });
  if (scene === 'island' || scene === 'coast' || scene === 'lake') {
    p.water = tropical
      ? '#269d9b'
      : biome === 'boreal'
        ? '#416e84'
        : phase === 'autumn'
          ? '#527f83'
          : p.water;
  }
  const eaves = ['JP', 'CN', 'TW', 'KR'].includes(country);
  const north = ['NO', 'SE', 'IS', 'FI', 'CA', 'DK', 'GL', 'RU', 'SJ', 'AX'].includes(country);

  const sand = [
    'DZ',
    'TN',
    'MA',
    'EG',
    'JO',
    'AE',
    'BH',
    'SA',
    'QA',
    'SY',
    'IL',
    'IQ',
    'LY',
    'YE',
    'OM',
    'KW',
  ].includes(country);

  const night = light === 'night',
    sunset = light === 'sunset',
    dawn = light === 'morning';
  // Re-seed each layer separately. A change in the leaves or weather
  // should never move a coastline or change the shape of a house.
  let state = 0;
  function layer(n: number) {
    state = (Math.imul(seed | 0, 0x85ebca6b) ^ Math.imul(n, 0x27d4eb2d)) >>> 0;
  }
  function random() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), state | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  const between = (lo: number, hi: number) => lo + (hi - lo) * random();
  const drift = (n: number) => (2 * random() - 1) * n;
  const pick = (a: string[]) => a[Math.floor(random() * a.length)];
  const green = ['#194b43', '#35624b', '#518457', '#88a84c', '#ccd36d'];
  const deep = night ? '#283449' : p.dark;
  const snow = '#fffdf5';
  const soil =
    scene === 'desert'
      ? '#e9ad65'
      : scene === 'savanna' && !tropical
        ? '#d69a47'
        : !snowy && phase === 'winter'
          ? '#b0ab87'
          : p.grass;
  const ink = '#383738';
  const warm = night ? '#ffce66' : sunset ? '#fff0b2' : '#3e4951';
  layer(1);
  if (random() < 0.5) {
    c.translate(600, 0);
    c.scale(-1, 1);
  }
  const anchor = [386, 416, 342, 407][layout] + drift(21),
    sun = between(164, 277);
  const edge = sunset ? '#ffbd83' : night ? '#9e8fa8' : dawn ? '#ffcfac' : p.haze;
  function grad(a: number, b: number, ...hues: string[]) {
    const g = c.createLinearGradient(0, a, 0, b);
    hues.forEach((color, i) => g.addColorStop(i / (hues.length - 1), color));
    return g;
  }
  function ellipse(x: number, y: number, rx: number, color: Paint, ry = rx, angle = 0) {
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(x, y, Math.abs(rx), Math.abs(ry), angle, 0, Math.PI * 2);
    c.fill();
  }
  function box(x: number, y: number, w: number, h: number, color: Paint) {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  }
  function stroke(x: number, y: number, u: number, v: number, color: Paint, w = 0.7) {
    c.strokeStyle = color;
    c.lineWidth = w;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(u, v);
    c.stroke();
  }
  function shape(points: Point[], color: Paint, outline = '', weight = 0.6) {
    c.beginPath();
    for (const [x, y] of points) c.lineTo(x, y);
    if (color) {
      c.closePath();
      c.fillStyle = color;
      c.fill();
    }
    if (outline) {
      c.strokeStyle = outline;
      c.lineWidth = weight;
      c.stroke();
    }
  }
  function jagged(points: Point[], amount = 1) {
    const result: Point[] = [points[0]];
    function divide(a: Point, b: Point) {
      const distance = Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
      if (distance < 4) {
        result.push(b);
        return;
      }
      const mid: Point = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + Math.sqrt(distance) * amount * drift(0.33)];
      divide(a, mid);
      divide(mid, b);
    }
    for (let i = 1; i < points.length; i++) divide(points[i - 1], points[i]);
    return result;
  }
  function glow(x: number, y: number, r: number, color: string) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, color.slice(0, 7) + '00');
    ellipse(x, y, r, g);
  }
  function wash() {
    if (air.overcast) return air.sky();
    // Separate weather from terrain. Winter light falls lower on the ridge.
    const zenith = night
      ? '#132347'
      : sunset
        ? '#7b749b'
        : dawn
          ? '#7aadc7'
          : rain
            ? '#6c8d9f'
            : weather === 'clear'
              ? '#419ace'
              : p.sky;
    const middle = night
      ? '#445785'
      : sunset
        ? '#e7755d'
        : dawn
          ? '#ffd4bd'
          : scene === 'desert'
            ? '#f9cf9a'
            : p.haze;
    box(0, 0, 600, 240, grad(0, 153, zenith, middle, edge));
    if (night) {
      for (let i = 0; i < 125; i++) ellipse(random() * 600, random() * 116, between(0.14, 0.87), '#fff8dcca');
      if (scene === 'polar' && layout !== 3) {
        for (let x = 0; x < 600; x++) {
          const y = 68 + 11 * Math.cos(x * 0.044) + 16 * Math.sin(x * 0.025);
          box(x, y - 69, 1.1, 69, grad(y - 69, y, '#79dbbb00', '#78fddb1b', '#76ffce5e'));
        }
      }
    }
    layer(19 + month);
    const sy = (night ? 51 : sunset ? 93 : dawn ? 82 : phase === 'winter' ? 70 : 52) + drift(6);
    const r = between(13, 18) * (sunset ? 1.36 : 1);
    if (!rain) {
      glow(sun, sy, r * 5.7, night ? '#a6ccf648' : dawn ? '#ffd6a6ea' : '#ffda8faf');
      ellipse(sun, sy, r, night ? '#fff8dc' : dawn ? '#ff9764' : sunset ? '#fff5bc' : p.sun);
      glow(sun, sy, r * 1.3, night ? '#fffffe6b' : '#fff9d2a3');
    }
    const cloud = night ? '#696c8b' : sunset ? '#ffdbad' : dawn ? '#fff3df' : '#fffcf2';
    for (let i = 0; i < (weather === 'clear' ? 2 : 8); i++) {
      const x = between(38, 572),
        y = between(39, 117),
        radius = between(20, 86);
      const thick = rain ? 22 : phase === 'summer' ? 15 : 8;
      for (let j = 0; j < 48; j++) {
        const dx = drift(1),
          h = thick * (1 - dx * dx);
        ellipse(
          x + radius * dx,
          y - random() * h,
          radius * between(0.05, 0.26),
          cloud + (night ? '16' : '53'),
          h * between(0.12, 0.8) + 0.4,
        );
      }
      for (let j = 0; j < 16; j++)
        stroke(
          x + drift(radius),
          y + drift(2),
          x + drift(radius * 1.1),
          y + drift(2),
          cloud + '65',
          random() * 1.6,
        );
    }
    if (!night && !rain && scene !== 'polar' && layout !== 2) {
      const x = between(278, 315),
        y = between(46, 71);
      for (let i = 0; i < 6; i++) {
        const dx = x + (i - 2) * 14,
          dy = y + drift(8),
          w = between(3, 7);
        c.beginPath();
        c.moveTo(dx - w, dy - w * 0.47);
        c.quadraticCurveTo(dx, dy - w * 0.33, dx, dy + 1.6);
        c.quadraticCurveTo(dx + 1, dy - w * 0.35, dx + w, dy - w * 0.55);
        c.strokeStyle = '#3e5054d4';
        c.lineWidth = w * 0.19;
        c.stroke();
      }
    }
  }
  // Broken washes follow the ridge. Clip pigment to the same silhouette.
  function band(
    points: Point[],
    hue: Paint,
    bottom: number,
    rough: number,
    accent = '#fff3d8',
    shadow = p.near,
  ) {
    const line = jagged(points, rough);
    const start = line[0][0],
      end = line.at(-1)![0];
    c.save();
    shape([...line, [end, bottom], [start, bottom]], hue);
    c.clip();
    for (const [x, y] of line) {
      const d = Math.max(1, bottom - y);
      const length = between(3, 18);
      const v = y + random() * d;
      ellipse(
        x + drift(3),
        v,
        length,
        random() > 0.46 ? accent + '1c' : shadow + '1e',
        between(0.35, Math.min(d, 5)),
        drift(0.19),
      );
      stroke(
        x - length * 0.6,
        y + 1,
        x + length * 0.45,
        y + between(1, 4),
        accent + '35',
        between(0.28, 1.2),
      );
      stroke(x, v, x + length, v + drift(2), shadow + '22', between(0.34, 1.3));
    }
    c.restore();
    shape(line, '', shadow + '75', 0.52);
    return line;
  }
  function ridge(y: number, h: number, color: string, to = 166) {
    const points: Point[] = [];
    const wave = between(35, 98),
      shift = drift(5);
    for (let x = 0; x <= 600; x += 20)
      points.push([x, y + h * (Math.sin(x / wave + shift) * 0.68 + drift(0.34))]);
    band(points, grad(y - h, to, color, edge), to, 0.92);
  }
  function peak(x: number, y: number, w: number, h: number, frozen: boolean) {
    const ridgeType = (seed + Math.round(x)) % 3;
    const points: Point[] =
      ridgeType === 1
        ? [
            [x - w, y],
            [x - w * 0.55, y - h * 0.5],
            [x - w * 0.28, y - h * 0.56],
            [x - w * 0.11, y - h * 0.85],
            [x - w * 0.02, y - h * 0.92],
            [x, y - h],
            [x + w * 0.23, y - h * 0.63],
            [x + w * 0.4, y - h * 0.67],
            [x + w * 0.56, y - h * 0.45],
            [x + w, y],
          ]
        : ridgeType === 2
          ? [
              [x - w, y],
              [x - w * 0.48, y - h * 0.35],
              [x - w * 0.31, y - h * 0.64],
              [x - w * 0.21, y - h * 0.6],
              [x - w * 0.13, y - h * 0.88],
              [x, y - h],
              [x + w * 0.17, y - h * 0.79],
              [x + w * 0.21, y - h * 0.65],
              [x + w * 0.39, y - h * 0.47],
              [x + w * 0.56, y - h * 0.52],
              [x + w, y],
            ]
          : [
              [x - w, y],
              [x - w * 0.45, y - h * 0.46],
              [x - w * 0.34, y - h * 0.44],
              [x - w * 0.12, y - h * 0.87],
              [x, y - h],
              [x + w * 0.27, y - h * 0.57],
              [x + w * 0.35, y - h * 0.61],
              [x + w, y],
            ];
    const rocky = frozen ? '#6a869c' : p.near;
    const line = band(points, grad(y - h, y, frozen ? snow : p.far, edge), y + 2, 1.2);
    c.save();
    shape([...line, [x + w, y + 2], [x - w, y + 2]], '');
    c.clip();
    for (const [u, v] of line) {
      const len = (y - v) * random();
      const dx = (u - x) * 0.24 + len * 0.34;
      const slope = (u - x) / w;
      const color = slope > 0 ? rocky : frozen ? '#b3c1c6' : p.far;
      const top = v + (frozen && slope < 0 ? between(3, 15) : random() * 6);
      shape(
        jagged(
          [
            [u, top],
            [u + dx * 0.4, top + len * 0.47],
            [u + dx, top + len],
            [u + dx - 8, top + len * 0.9],
            [u - 6, top + 7],
          ],
          0.63,
        ),
        color + '8c',
      );
      stroke(u, top, u + dx, top + len, slope > 0 ? deep + '6d' : snow + 'b0', between(0.34, 1.36));
    }
    box(x - w, y - h, 2 * w, h, grad(y - h, y, edge + '00', edge + '15', edge + 'ce'));
    c.restore();
  }

  function foliage(x: number, y: number, r: number, colors = p.leaf, flat = 0.8) {
    ellipse(x, y, r * 0.88, colors[1] + 'e0', r * flat * 0.87);
    const count = Math.min(162, Math.round(24 + r * 5));
    for (let i = 0; i < count; i++) {
      const a = random() * Math.PI * 2,
        d = Math.sqrt(random());
      const dx = Math.cos(a) * d,
        dy = Math.sin(a) * d;
      const tone = Math.max(0, Math.min(4, Math.floor(2.4 - dy * 2.13 - dx * 0.84 + drift(1.11))));
      ellipse(
        x + r * dx,
        y + r * dy * flat,
        r * between(0.068, 0.24),
        colors[tone] + 'd1',
        r * flat * between(0.054, 0.22),
        drift(0.51),
      );
    }
  }
  function tree(x: number, y: number, h: number, wide = false) {
    const brown = wide ? '#493321' : deep;
    const tilt = drift(h * 0.13);
    const line: Point[] = [
      [x, y],
      [x + tilt * 0.26, y - h * 0.31],
      [x + tilt, y - h * 0.78],
    ];
    const width = h * (wide ? 0.55 : 0.32);
    const bare = phase === 'winter' && !evergreen && !wide && biome !== 'mild' && biome !== 'arid';
    ellipse(x + 2, y, h * 0.22, deep + '38', h * 0.028);
    const leaves =
      blossom && random() > 0.38 ? ['#456147', '#6a843d', '#98a656', '#b2bf6f', '#d3d995'] : p.leaf;
    const color = wide ? (phase === 'dry' ? p.leaf : green) : leaves;
    shape(line, '', brown, h * 0.058);
    shape(
      line.map(([u, v]) => [u - h * 0.018, v]),
      '',
      '#e4c58797',
      h * 0.019,
    );
    for (let i = 0; i < 7; i++) {
      const w = i / 3 - 1;
      const a = x + tilt + w * width,
        b = y - h * (0.93 - 0.24 * Math.abs(w) + drift(0.07));
      const branch: Point[] = [
        [x + tilt * 0.33, y - h * 0.33],
        [x + tilt * 0.65 + width * w * 0.6, b + h * 0.16],
        [a, b],
      ];
      shape(branch, '', brown, h * 0.026);
      stroke(a - w * width * 0.24, b + h * 0.11, a + width * drift(0.46), b - h * 0.056, brown, h * 0.015);
      if (bare) {
        for (let j = -2; j <= 2; j++) {
          const u = a + width * (w * 0.19 + j * 0.16),
            v = b - h * between(0.045, 0.15);
          stroke(a, b, u, v, brown, h * 0.009);
          stroke(u, v, u + w * width * 0.12, v - h * 0.03, brown, h * 0.005);
          if (snowy) ellipse(u, v, width * 0.12, '#f5f5f2af', width * 0.035);
        }
      } else foliage(a, b, width * (wide ? 0.49 : 0.56), color, wide ? 0.38 : 0.85);
    }
  }
  function fir(x: number, y: number, h: number, hue = deep) {
    const top = y - h;
    shape(
      [
        [x - h * 0.018, y],
        [x, top],
        [x + h * 0.018, y],
      ],
      hue,
    );
    for (let i = 0; i < 50; i++) {
      const f = i / 50,
        side = i % 2 ? 1 : -1;
      const w = side * h * (0.028 + f * 0.173) * between(0.61, 1.24);
      const base = top + f * h * 0.74;
      const rise = between(0.052, 0.097) * h * (0.72 + f * 0.65);
      shape(
        [
          [x, base],
          [x + w, base + rise],
          [x, base + rise * 0.86],
        ],
        hue + 'ee',
      );
      for (let j = 0; j < 6; j++) {
        const q = j / 6;
        const u = x + w * q,
          v = base + rise * q;
        stroke(u, v, u + w * 0.25, v + rise * between(0.41, 0.88), hue, h * 0.011);
        stroke(
          u,
          v,
          u + w * 0.23,
          v + rise * 0.32,
          snowy ? '#f6ffffcc' : '#a6c4824a',
          between(0.005, 0.019) * h,
        );
      }
    }
  }
  function palm(x: number, y: number, h: number) {
    const bend = random() < 0.5 ? 1 : -1;
    const crown = x + bend * h * between(0.13, 0.29);
    for (let i = 0; i < 24; i++) {
      const f = i / 24;
      const u = x + (crown - x) * (2 * f - f * f);
      stroke(
        u,
        y - h * f,
        u + (crown - x) * (1 - f) * 0.081,
        y - h * (f + 0.053),
        i % 2 ? '#674c35' : '#825c3b',
        h * (0.065 - f * 0.039),
      );
      stroke(u - h * 0.019, y - h * f, u - h * 0.021, y - h * (f + 0.03), '#c89767', h * 0.012);
    }
    for (let i = 0; i < 13; i++) {
      const direction = i % 2 === 0 ? -1 : 1;
      const length = h * direction * between(0.18, 0.53),
        lift = between(0.08, 0.38) * h,
        dip = h * between(-0.12, 0.26);
      const hue = pick(['#21554c', '#2c714e', '#649747', '#366841', '#839f3e']);
      let prev: Point = [crown, y - h];
      for (let j = 1; j <= 20; j++) {
        const f = j / 20;
        const u = crown + length * f,
          v = y - h - lift * (1 - f) * f * 2 + dip * f * f;
        const spread = (1 - f) * h * between(0.055, 0.19);
        stroke(prev[0], prev[1], u, v, hue, 0.016 * h);
        stroke(u, v, u + length * 0.13, v + spread, hue, 0.022 * h);
        stroke(u, v, u + length * 0.11, v - spread * 0.19, '#d3d45fac', 0.009 * h);
        prev = [u, v];
      }
    }
    for (let i = 0; i < 5; i++)
      ellipse(crown + drift(h * 0.06), y - h * 0.96 + drift(h * 0.03), h * 0.037, deep);
  }
  function house(x: number, y: number, s: number) {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    ellipse(1, 0, 31, deep + '60', 2);
    if (tropical && !sand && !eaves) {
      // Raised timber walls, deep shade beneath a low hipped roof.
      for (let u = -20; u <= 20; u += 10) stroke(u, 0, u, -23, deep, 1.6);
      box(-21, -22, 42, 17, '#ae7953');
      box(12, -22, 9, 17, '#765340');
      for (let u = -19; u < 21; u += 2.5) stroke(u, -20, u, -5, '#66372666', 0.6);
      for (const u of [-16, -4, 7]) box(u, -17, 6, 8, warm);
      for (let i = 0; i < 3; i++) stroke(-23, -5 + i * 2, -10, -5 + i * 2, '#d3a776', 1);
      shape(
        [
          [-28, -20],
          [-8, -35],
          [14, -35],
          [28, -20],
        ],
        '#965535',
        deep,
        1.2,
      );
      for (let u = -24; u < 26; u += 2.5) stroke(u, -20, u * 0.45, -34, '#edbd88ab', 1.1);
      stroke(-28, -20, 28, -20, deep, 1.8);
      c.restore();
      return;
    }
    if (eaves || sand) {
      const tile = snowy ? snow : eaves ? '#384952' : '#b46d42';
      const post = eaves ? '#563c32' : '#a37354';
      box(-24, -17, 48, 17, eaves ? '#f2ddbe' : '#ffe2b0');
      box(13, -17, 11, 17, '#b08560');
      for (let i = -21; i < 13; i += 8) {
        box(i, -14, 5, 14, post);
        box(i + 1, -12, 3, 7, warm);
        stroke(i + 1, -9, i + 4, -9, '#ffddac');
      }
      if (eaves) {
        shape(
          [
            [-30, -15],
            [-14, -28],
            [14, -28],
            [30, -15],
            [0, -12],
          ],
          tile,
          deep,
          1.4,
        );
        for (let x = -22; x < 23; x += 3) stroke(x * 0.46, -26, x, -15, '#cbbaa480');
        stroke(-15, -28, 15, -28, ink, 1.6);
      } else {
        box(-26, -22, 51, 5, tile);
        stroke(-27, -22, 26, -22, deep);
      }
      c.restore();
      return;
    }
    const wall = north
      ? pick(['#ac5139', '#e0ab4b', '#f9ead3'])
      : pick(['#fbdeb0', '#f7ecd1', '#f2bc82', '#ebe6ca']);
    const tile = pick(['#9f4b34', '#9c6148', '#be5835', '#45606b']);
    box(8, -35, 5, 17, deep);
    shape(
      [
        [-25, 0],
        [-25, -18],
        [-12, -31],
        [24, -16],
        [24, 0],
      ],
      wall,
      ink,
    );
    shape(
      [
        [3, 0],
        [3, -19],
        [24, -19],
        [24, 0],
      ],
      '#ad7554',
      ink,
    );
    for (let i = 1; i < 7; i++) stroke(4, -i * 2.7, 23, -i * 2.7, '#745347', 0.6);
    shape(
      [
        [-13, -32],
        [15, -32],
        [29, -17],
        [2, -17],
      ],
      snowy ? snow : tile,
      ink,
      1.2,
    );
    for (let j = 0; j < 11; j++) stroke(-11 + j * 2.5, -31, 2 + j * 2.5, -18, '#633d3663', 0.94);
    shape(
      [
        [-28, -16],
        [-13, -32],
        [2, -17],
      ],
      '',
      deep,
      2,
    );
    if (snowy) stroke(-28, -18, -13, -34, snow, 2);
    box(-12, -13, 6, 13, deep);
    box(-10, -11, 2, 4, warm);
    for (const u of [-21, -4, 9, 17]) {
      box(u, -13, 4.9, 7, deep);
      box(u + 0.6, -12.5, 3.7, 5.8, warm);
      stroke(u + 2.5, -13, u + 2.5, -6, wall);
      stroke(u, -9.8, u + 5, -9.8, wall);
    }
    ellipse(3, 0.3, 31, '#4b432963', 1.4);
    c.restore();
  }
  function water(y: number, hue = p.water) {
    box(
      0,
      y,
      600,
      240 - y,
      grad(y, 232, night ? '#9e98b4' : sunset ? '#ffd59c' : edge, hue, night ? '#466383' : hue),
    );
    // Draw thin, horizontally displaced fragments of the actual shoreline.
    c.save();
    c.resetTransform();
    for (let row = 0; row < Math.min((240 - y) * scale, ((y - 2) * scale) / 1.2); row += 2) {
      const depth = row / scale;
      c.globalAlpha = 0.5 * (1 - depth / 114);
      c.drawImage(
        canvas,
        0,
        (y - depth * 1.2 - 2) * scale,
        canvas.width,
        3,
        drift(3 + depth * 0.34),
        y * scale + row,
        canvas.width,
        2,
      );
    }
    c.restore();
    for (let i = 0; i < 680; i++) {
      const x = random() * 600,
        v = between(y, 230),
        length = between(0.8, 5 + (v - y) * 0.19);
      stroke(
        x,
        v,
        x + length,
        v + drift(0.65),
        pick(['#fafff58b', hue + '70', deep + '5a', '#fffadf6a']),
        between(0.18, 1.22),
      );
    }
    // Keep the original number of brush strokes in the terrain random stream,
    // even when there is no visible sun and the highlights are transparent.
    const wetSeason = phase === 'wet' && climate !== 'equatorial';
    for (let i = 0; i < (wetSeason ? 12 : 98); i++) {
      const x = sun + drift(33),
        v = between(y, 220);
      stroke(
        x,
        v,
        x + between(2, 16),
        v + drift(0.44),
        air.overcast ? 'transparent' : sunset ? '#ffefa1ba' : '#fffbeaab',
        between(0.24, 1.9),
      );
    }
    air.water(y);
  }
  function sail(x: number, y: number, s: number) {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    ellipse(0, 2, 24, deep + '79', 1.9);
    stroke(-1, -36, -1, 0, ink, 1.1);
    shape(
      [
        [-3, -33],
        [-3, -7],
        [-16, -6],
      ],
      '#fff8db',
      deep,
    );
    shape(
      [
        [1, -29],
        [2, -8],
        [11, -10],
        [8, -22],
      ],
      pick(['#d95b34', '#f8dc9a', '#fffaf4']),
      deep,
    );
    shape(
      [
        [-18, -4],
        [-12, 1],
        [11, 1],
        [17, -4],
      ],
      deep,
      ink,
    );
    stroke(-16, -3, 14, -3, '#fead64', 1.3);
    for (let i = 0; i < 9; i++) {
      const dx = drift(9);
      stroke(dx, 5 + i * 1.75, dx + 7, 5 + i * 1.75, i % 2 ? '#fff7e5b3' : '#a5555575', 1.5);
    }
    c.restore();
  }
  function snowCone(x: number, y: number) {
    const h = 92;
    const outline: Point[] = [
      [x - 222, y],
      [x - 127, y - 23],
      [x - 77, y - 42],
      [x - 16, y - h],
      [x + 13, y - h],
      [x + 68, y - 45],
      [x + 127, y - 20],
      [x + 213, y],
    ];
    band(outline, grad(y - h, y, '#6386a5', '#557a9d', '#b6c6ce'), y, 0.46);
    if (phase !== 'summer' && phase !== 'wet') {
      const cap = phase === 'winter' || phase === 'spring' ? 38 : 20;
      shape(
        jagged(
          [
            [x - 15, y - h],
            [x + 12, y - h],
            [x + 12 + cap, y - h + 0.86 * cap],
            [x + 23, y - h + cap * 0.47],
            [x + 23, y - h + cap],
            [x + 6, y - h + cap * 0.39],
            [x - 15, y - h + cap * 1.1],
            [x - 10, y - h + cap * 0.58],
            [x - 20, y - h + cap * 0.8],
            [x - 22, y - h + cap * 0.48],
            [x - 13 - cap, y - h + cap * 0.84],
          ],
          0.85,
        ),
        '#fffdfa',
      );
    }
    for (let i = 0; i < 65; i++) {
      const j = drift(1),
        u = x + j * 57;
      stroke(
        u,
        y - 82 + Math.abs(j) * 42,
        u + j * 56,
        y - 24,
        random() < 0.5 ? '#f9ecdc59' : '#21486f42',
        between(0.5, 2),
      );
    }
  }
  function beacon(x: number, y: number) {
    const h = between(53, 77),
      stripe = pick(['#c2533d', '#e69a39', '#aa4935']);
    shape(
      [
        [x - 13, y],
        [x - 8, y - h],
        [x + 8, y - h],
        [x + 13, y],
      ],
      snow,
      deep,
      1.4,
    );
    const n = 1 + Math.floor(random() * 3);
    for (let i = 0; i < n; i++) {
      const pct = 0.19 + i * 0.28;
      const w = 12 - 4 * pct,
        v = y - h * pct;
      shape(
        [
          [x - w, v],
          [x + w, v],
          [x + w - 0.8, v - h * 0.13],
          [x - w + 0.8, v - h * 0.13],
        ],
        stripe,
      );
    }
    shape(
      [
        [x + 2, y - h],
        [x + 8, y - h],
        [x + 13, y],
        [x + 4, y],
      ],
      deep + '65',
    );
    box(x - 4, y - 12, 7, 12, ink);
    for (let i = 1; i <= 3; i++) box(x - 2, y - h * i * 0.265 - 6, 3, 5, warm);
    box(x - 12, y - h - 2, 24, 4, deep);
    box(x - 7, y - h - 12, 14, 11, deep);
    box(x - 5.8, y - h - 11, 11, 8, '#ffcd62');
    for (let i = -2; i <= 2; i++) stroke(x + i * 3, y - h - 12, x + i * 3, y - h, deep, 0.85);
    shape(
      [
        [x - 10, y - h - 12],
        [x, y - h - 20],
        [x + 10, y - h - 12],
      ],
      stripe,
      deep,
    );
    stroke(x, y - h - 23, x, y - h - 18, ink, 1.1);
    if (night || sunset) glow(x, y - h - 7, 23, '#ffdc7ba4');
  }
  function pavilion(x: number, y: number) {
    c.save();
    c.translate(x, y);
    const roof = snowy ? snow : '#304248',
      pillar = '#ae492e';
    stroke(0, -91, 0, -130, deep, 1.2);
    for (let i = 0; i < 7; i++) ellipse(0, -109 - i * 2.6, 3.6 - i * 0.32, '#d4a346', 1.15);
    for (let i = 4; i >= 0; i--) {
      const w = 32 - 2 * i,
        b = -i * 19;
      box(-w * 0.6, b - 18, w * 1.2, 19, pillar);
      box(-w * 0.5, b - 15, w, 11, '#f5d7aa');
      for (let j = -2; j <= 2; j++) box(j * 0.2 * w - 2, b - 15, 4, 13, night ? '#fed681' : '#77352b');
      shape(
        [
          [-w, b - 21],
          [-w * 0.62, b - 22],
          [0, b - 32],
          [w * 0.62, b - 22],
          [w, b - 21],
          [w + 5, b - 24],
          [w, b - 17],
          [0, b - 15],
          [-w, b - 17],
          [-w - 5, b - 24],
        ],
        roof,
        ink,
      );
      stroke(-w, b - 17, w, b - 17, '#e9bd7b');
    }
    c.restore();
  }
  function closeup() {
    // Reed banks and grasses stay below the waterline. No meadow in the ice,
    // no trees sprouting from open sea, no blossom in the winter foreground.
    if (!['polar', 'city', 'desert'].includes(scene)) {
      for (let j = 0; j < 2; j++) {
        const x = j ? 564 : 36;
        const spread = between(109, 169),
          crest = between(185, 217);
        const bank: Point[] = [];
        for (let i = -10; i <= 10; i++)
          bank.push([x + i * 0.1 * spread, crest + Math.pow(i / 10, 2) * (240 - crest)]);
        band(bank, grad(crest, 240, soil, deep), 245, 0.68, soil, deep);
        for (let i = 0; i < 360; i++) {
          const m = drift(1),
            u = x + m * spread,
            v = between(crest + m * m * (240 - crest), 238);
          const dx = drift(6),
            dy = between(2, 18);
          const hue = pick([deep, soil, p.near, snowy ? snow : '#ba9e52']);
          stroke(u, v, u + dx, v - dy, hue, between(0.41, 1.6));
          if (i % 12 === 0 && !snowy && phase !== 'winter' && phase !== 'dry')
            ellipse(
              u + dx,
              v - dy,
              between(0.63, 2.13),
              phase === 'spring' ? pick(['#ffccdb', '#fff4ce', '#ef7c64']) : '#ffed9d',
            );
        }
      }
    }
    if (weather === 'auto' && (snowy || rain)) {
      for (let i = 0; i < (rain ? 210 : 158); i++) {
        const x = random() * 600,
          y = random() * 230;
        if (snowy) ellipse(x, y, between(0.22, 1.16), '#fffefed0');
        else stroke(x, y, x - 2, y + 7, '#ddffff74', 0.56);
      }
    }
  }

  const b: Brush = {
    c,
    p,
    month,
    scene,
    phase,
    light,
    seed,
    country,
    region,
    biome,
    relief,
    layout,
    anchor,
    sun,
    night,
    sunset,
    dawn,
    snowy,
    evergreen,
    tropical,
    eaves,
    north,

    sand,

    edge,
    soil,
    deep,
    snow,
    warm,
    ink,
    green,
    layer,
    random,
    between,
    drift,
    pick,
    grad,
    ellipse,
    box,
    stroke,
    shape,
    jagged,
    glow,
    band,
    ridge,
    peak,
    foliage,
    tree,
    fir,
    palm,
    house,
    water,
    sail,
    snowCone,
    pavilion,
  };
  wash();
  layer(2);
  const waterScene = ['coast', 'island', 'polar', 'lake'].includes(scene);
  const dunes = country === 'JP' && region === '31' && scene === 'desert';
  if (!waterScene && !dunes) {
    const flat = relief === 'flat' && scene !== 'mountain';
    ridge(flat ? 131 : 112, flat ? 5 : between(8, 21), p.far);
    if (scene === 'mountain') {
      const japan = country === 'JP';
      const alpine = relief === 'alpine' || biome === 'boreal';
      const frost =
        snowy || (alpine && !tropical && biome !== 'arid' && (!japan || month <= 5 || month >= 10));
      if (japan && region === '19') snowCone(327, 146);
      else if (japan && ['03', '43', '44'].includes(region)) {
        const base = region === '43' ? 94 : 61;
        band(
          [
            [0, 146],
            [157, 117],
            [260, base + 17],
            [293, base],
            [341, base + 3],
            [368, base + 24],
            [410, base + 16],
            [530, 125],
            [600, 143],
          ],
          grad(base, 143, snowy ? snow : p.far, p.near, edge),
          160,
          1.27,
        );
        if (region === '43')
          for (let i = 0; i < 70; i++)
            ellipse(307 + drift(13) - i * 0.24, base - i * 0.44, between(3, 16), '#fffdf421', between(2, 10));
      } else if (
        (japan && ['16', '20', '21'].includes(region)) ||
        ['NP', 'BT', 'CH', 'AT', 'KG'].includes(country)
      ) {
        for (let i = 0; i < 5; i++)
          peak(74 + i * 115 + drift(34), 151, between(97, 135), between(69, 101), frost);
        peak(anchor - 58, 152, 191, 104, frost);
      } else {
        peak(anchor + 94, 150, 173, between(52, 96), frost);
        peak(anchor - 51, 149, 158 + layout * 10, between(79, 111), frost);
        if (layout === 2) peak(166, 151, 143, 76, frost);
      }
    }
    ridge(flat ? 144 : 138, flat ? 4 : between(11, 20), p.near);
  }
  if (!waterScene) air.mist();
  layer(3);
  if (waterScene) paintShore(b, beacon);
  else if (scene === 'city' || scene === 'river') paintTown(b);
  else paintInland(b);
  if (waterScene) air.mist();
  layer(5);
  closeup();

  // Carry the sky colour into the landscape, including high treetops.
  const blueShadow = phase === 'winter' ? 0.36 : 0.3;
  if (night) {
    c.save();
    c.globalCompositeOperation = 'multiply';
    box(0, 0, 600, 240, grad(10, 126, '#3b528300', '#46578069', '#5b64812d'));
    c.restore();
  } else if (dawn || sunset) {
    box(
      0,
      84,
      600,
      156,
      grad(84, 222, sunset ? '#f286521b' : '#fff4da23', sunset ? '#87506645' : '#8cacbc32'),
    );
  }
  air.finish();
  // Fine paper tooth, pooled pigment, dusk glaze and a dry-brush margin.
  layer(6);
  const pixels = c.getImageData(0, 0, canvas.width, canvas.height);
  const rgba = pixels.data;
  const dx = new Float32Array(canvas.width);
  for (let x = 0; x < dx.length; x++) dx[x] = ((x / scale - 300) / 298) ** 4;
  for (let j = 0; j < canvas.height; j++) {
    const y = j / scale,
      dy = ((y - 122) / 116) ** 4;
    const grain = drift(1.6),
      edge = drift(0.018) + 0.018 * Math.sin(y * 0.3);
    for (let i = 0; i < canvas.width; i++) {
      const pos = 4 * (j * canvas.width + i);
      const x = i / scale;
      const distance =
        dx[i] +
        dy +
        edge +
        drift(0.066) +
        0.034 * Math.sin(x * 0.13 + y * 0.1) +
        0.015 * Math.sin(x * 0.39 - y * 0.46);
      const opacity = Math.max(0, Math.min(1, (0.995 - distance) * 1.69));
      rgba[pos + 3] = Math.round(opacity * opacity * (3 - 2 * opacity) * 255);
      const red = rgba[pos],
        g = rgba[pos + 1],
        blue = rgba[pos + 2];
      const grainValue = drift(9) + drift(5) + grain + 2.5 * Math.sin(x * 0.94 + Math.sin(y * 0.6));
      const lit =
        (red > 225 && g >= 155 && blue < 142) || (air.overcast && red > 195 && g > 201 && blue > 223);
      const glaze = night ? Math.min(1, Math.max(0, (y - 37) / 76)) * (lit ? 0.09 : 1) : 0;
      rgba[pos] = red * (1 - glaze * 0.54) + (sunset ? 9 : 0) + grainValue;
      rgba[pos + 1] = g * (1 - glaze * 0.41) + grainValue;
      rgba[pos + 2] = blue * (1 - glaze * blueShadow) + (night ? 22 * glaze : sunset ? -8 : 0) + grainValue;
    }
  }
  c.putImageData(pixels, 0, 0);
  return canvas;
}
