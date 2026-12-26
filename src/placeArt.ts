// A miniature landscape painted in four passes: sky, distant relief, local
// landmarks and foreground. Coordinates are in points on a 600 × 240 sheet.
type Scene =
  | 'coast'
  | 'island'
  | 'mountain'
  | 'forest'
  | 'city'
  | 'village'
  | 'desert'
  | 'savanna'
  | 'river'
  | 'polar'
  | 'fields'
  | 'lake';
type Phase = 'spring' | 'summer' | 'autumn' | 'winter' | 'wet' | 'dry';
type PlaceArt = {
  scene: Scene;
  phase: Phase;
  seed: number;
  country?: string;
  region?: string;
  light: 'morning' | 'day' | 'sunset' | 'night';
};
type Point = [number, number];
type Paint = string | CanvasGradient;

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
  country = '',
  region = '',
}: PlaceArt): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  const scale = 2;
  canvas.width = 600 * scale;
  canvas.height = 240 * scale;
  const c = canvas.getContext('2d')!;
  c.scale(scale, scale);
  c.lineCap = 'round';
  c.lineJoin = 'round';
  const p = colors[phase];
  const eaves = ['JP', 'CN', 'TW', 'KR'].includes(country);
  const north = ['NO', 'SE', 'IS', 'FI', 'CA', 'DK', 'GL', 'RU', 'SJ', 'AX'].includes(country);
  const pacific = ['AU', 'NZ', 'FJ', 'VU', 'NC', 'PG', 'TO', 'WS'].includes(country);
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
  const tokyo = country === 'JP' && (!region || /東京|Tokyo|13/i.test(region));
  const evergreen = phase === 'dry' || phase === 'wet';

  const night = light === 'night',
    sunset = light === 'sunset',
    dawn = light === 'morning';
  const snowy = phase === 'winter' && !['desert', 'coast', 'island', 'savanna'].includes(scene);
  const tropical = phase === 'wet' || phase === 'dry' || scene === 'island';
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
  const anchor = between(359, 454),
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
    const zenith = night ? '#16284c' : sunset ? '#786491' : dawn ? '#91bac9' : p.sky;
    const middle = night
      ? '#354b7b'
      : sunset
        ? '#f27756'
        : dawn
          ? '#ffd1bd'
          : scene === 'desert'
            ? '#f9c992'
            : edge;
    box(0, 0, 600, 240, grad(8, 144, zenith, middle, edge));
    if (night) {
      for (let i = 0; i < 144; i++) ellipse(random() * 600, random() * 112, between(0.16, 1), '#fff4d8dc');
      if (scene === 'polar') {
        for (let x = 0; x < 600; x++) {
          const y = 75 + 12 * Math.cos(x * 0.045) + 15 * Math.sin(x * 0.024);
          box(x, y - 74, 1, 74, grad(y - 74, y, '#6afaab00', '#55fbdb24', '#76ffce90'));
        }
      }
    }
    const sy = (night ? 62 : sunset ? 98 : dawn ? 86 : 68) + drift(9),
      r = between(18, 30);
    glow(sun, sy, r * 4.5, night ? '#a6ccf648' : '#ffcb7cbf');
    ellipse(sun, sy, r, night ? '#fff8dc' : dawn ? '#ff9764' : sunset ? '#fff5bc' : p.sun);
    const cloud = night ? '#696c8b' : sunset ? '#ffdbad' : dawn ? '#fff3df' : '#fffcf2';
    for (let i = 0; i < 8; i++) {
      const x = between(38, 572),
        y = between(39, 117),
        radius = between(20, 86);
      const thick = phase === 'wet' ? 21 : phase === 'summer' ? 14 : 7;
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
    if (!night && scene !== 'polar') {
      const x = between(245, 310),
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
  // Paint a band and keep the rough edge, so the pen hatching follows
  // the contour. Multiple bands recede into the same horizon wash.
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
      const len = between(6, 52);
      stroke(
        x,
        y,
        x - len * 0.85,
        y + len * random(),
        (random() < 0.5 ? accent : shadow) + '33',
        between(0.4, 3),
      );
      stroke(x, y, x + len * 0.32, y + len * 0.47, shadow + '32', between(0.3, 1.5));
      ellipse(x + drift(4), between(y, bottom), between(1, 6), accent + '28', between(0.3, 1.6));
    }
    c.restore();
    shape(line, '', shadow + 'b8', 0.54);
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
    const points: Point[] = [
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
    const color = wide ? (phase === 'dry' ? p.leaf : green) : p.leaf;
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
      foliage(a, b, width * (wide ? 0.49 : 0.58), color, wide ? 0.38 : 0.97);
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
    box(0, y, 600, 240 - y, grad(y, 230, edge, hue, '#c1d5c4'));
    // Draw thin, horizontally displaced fragments of the actual shoreline.
    c.save();
    c.resetTransform();
    for (let row = 0; row < 215; row += 2) {
      const depth = row / scale;
      c.globalAlpha = 0.47 * (1 - depth / 125);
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
    for (let i = 0; i < 1050; i++) {
      const x = random() * 600,
        v = between(y, 230),
        length = between(1, 19);
      stroke(
        x,
        v,
        x + length,
        v + drift(0.65),
        pick(['#fafff58b', hue + '70', deep + '5a', '#fffadf6a']),
        between(0.18, 1.22),
      );
    }
    for (let i = 0; i < 124; i++) {
      const x = sun + drift(33),
        v = between(y, 220);
      stroke(
        x,
        v,
        x + between(2, 16),
        v + drift(0.44),
        sunset ? '#ffefa1ba' : '#fffbeaab',
        between(0.24, 1.9),
      );
    }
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
  function border(x: number, y: number, width: number, height: number, grass = true) {
    const hue = grass ? soil : p.near;
    const bottom = y + 3;
    const points: Point[] = [];
    for (let i = -6; i <= 6; i++) {
      const f = i / 6;
      points.push([x + width * f, y - height * (1 - f * f) + drift(2)]);
    }
    band(points, hue, bottom, 0.8);
    if (grass) {
      for (let i = 0; i < 166; i++) {
        const f = drift(0.97),
          u = x + width * f,
          v = y - height * (1 - f * f) * random();
        stroke(
          u,
          v,
          u + drift(5),
          v - between(1, 5),
          pick([deep + '63', soil, '#fff6ce8f']),
          between(0.3, 1.5),
        );
      }
    }
    stroke(x - width, y + 3, x + width, y + 3, deep, 1);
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
  function shore() {
    if (scene === 'coast') {
      band(
        [
          [0, 107],
          [125, 113],
          [174, 134],
          [204, 138],
          [234, 147],
        ],
        p.near,
        150,
        1,
      );
      water(149);
      band(
        [
          [anchor - 102, 182],
          [anchor - 75, 157],
          [anchor - 42, 141],
          [anchor + 9, 138],
          [anchor + 104, 126],
          [600, 106],
        ],
        grad(114, 182, p.near, deep),
        185,
        1.25,
      );
      band(
        [
          [anchor - 78, 160],
          [anchor - 53, 142],
          [anchor - 16, 137],
          [anchor + 47, 128],
          [549, 122],
          [600, 104],
        ],
        soil,
        153,
        1.25,
      );
      beacon(anchor, 137);
      house(anchor + 32, 138, 0.8);
      for (let i = 0; i < 50; i++) {
        const x = between(anchor - 80, 575),
          y = 180 + drift(6);
        ellipse(x, y, between(4, 16), pick([deep, p.near, '#544a44']), between(3, 7));
        stroke(x - 8, y + 4, x + 4, y + 5, snow + 'e3', 1.4);
      }
      sail(between(151, 242), 177, 0.84);
    } else if (scene === 'island') {
      peak(anchor, 150, between(102, 177), between(47, 84), false);
      border(anchor, 149, 154, 13);
      water(151, '#2badab');
      sail(between(250, 369), 176, 0.72);
      const beach: Point[] = [
        [0, 152],
        [164, 177],
        [242, 193],
        [305, 212],
        [440, 218],
        [600, 207],
      ];
      band(beach, '#fff4da', 240, 0.72);
      band(
        beach.map(([x, y]) => [x, y + 5]),
        '#efd198',
        240,
        0.65,
      );
      for (let i = 0; i < 3; i++) palm(84 + i * 36, 190 + drift(6), between(76, 122));
      for (let i = 0; i < 9; i++) foliage(100 + drift(84), 189, between(7, 17), green);
    } else {
      water(149);
      border(anchor + 46, 171, 147, 22);
      for (let i = 0; i < 13; i++) {
        const x = anchor + 42 + drift(86),
          h = between(19, 64);
        if (evergreen) tree(x, 157, h);
        else fir(x, 157, h);
      }
      house(anchor, 159, between(0.88, 1.16));
      for (let i = 0; i < 5; i++) tree(anchor + 69 + drift(38), 164, between(25, 52));
      const x = anchor - 64;
      for (let i = 0; i < 5; i++) stroke(x - i * 13, 170 + i * 4, x - i * 13, 181 + i * 4, deep, 2.2);
      shape(
        [
          [x - 55, 189],
          [x - 32, 189],
          [x + 26, 168],
          [x + 8, 167],
        ],
        '#b08a57',
        deep,
      );
      for (let i = 0; i < 8; i++)
        stroke(x - 52 + i * 8, 188 - i * 2.7, x - 37 + i * 8, 188 - i * 2.7, '#fdd983', 1);
      border(38, 167, 127, 12);
      for (let i = 0; i < 6; i++) {
        const x = between(38, 135),
          h = between(28, 64);
        if (evergreen) tree(x, 161, h);
        else fir(x, 161, h);
      }
      sail(between(185, 260), 178, 0.75);
    }
  }
  function ice() {
    for (let i = 0; i < 3; i++) peak(109 + i * 142, 146, 132, between(52, 86), true);
    water(146, '#467995');
    for (let i = 0; i < 9; i++) {
      const x = between(55, 557),
        y = between(152, 206),
        w = between(23, 74);
      shape(
        jagged(
          [
            [x - w, y],
            [x - w * 0.55, y - 3],
            [x + w * 0.25, y - 7],
            [x + w, y],
          ],
          1.23,
        ),
        '#eef9f5',
        p.near,
      );
      stroke(x - w, y, x + w, y, '#e5faed', 1.2);
      stroke(x - w, y + 2, x + w, y + 2, '#638fabc1', 2.1);
    }
    const x = anchor;
    shape(
      jagged(
        [
          [x - 99, 168],
          [x - 59, 122],
          [x - 42, 129],
          [x + 3, 74],
          [x + 24, 94],
          [x + 60, 98],
          [x + 78, 154],
          [x + 95, 169],
        ],
        1.2,
      ),
      '#ffffff',
      '#95b2c7',
    );
    shape(
      jagged(
        [
          [x - 99, 168],
          [x - 51, 126],
          [x - 45, 142],
          [x + 8, 82],
          [x + 34, 105],
          [x + 50, 104],
          [x + 78, 164],
          [x + 46, 169],
        ],
        1.3,
      ),
      grad(110, 164, '#739ac0', '#bfe9e8'),
    );
    for (let i = 0; i < 25; i++) {
      const dx = drift(47);
      stroke(x + dx, 123 + drift(15), x + dx - 21, 168, '#fffdeb93', between(0.4, 3));
    }
    stroke(x - 104, 169, x + 91, 169, snow, 1.3);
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
  function lattice(x: number, y: number) {
    const hue = tokyo ? '#ca482f' : '#584943';
    for (let j = 0; j < 13; j++) {
      const u = y - 8 * j;
      const w = 1 + 0.15 * (13 - j) ** 2,
        t = 1 + 0.15 * (12 - j) ** 2;
      for (const side of [-1, 1]) {
        stroke(x + w * side, u, x + t * side, u - 8, hue, 2.3);
        stroke(x + w * side, u, x + t * side * 0.42, u - 8, hue, 1.2);
        stroke(x + w * side * 0.55, u, x + t * side, u - 8, hue, 0.94);
      }
      if (j === 3 || j === 5 || j === 9) {
        box(x - w - 4, u - 2, w * 2 + 8, 4, hue);
        stroke(x - w - 4, u, x + w + 4, u, night ? '#f7c079' : '#fff3db', 1.3);
      }
    }
    stroke(x, y - 105, x, y - 123, hue, 2);
    ellipse(x, y - 123, 1.4, '#ff4d49');
  }
  function sails(x: number) {
    for (let j = 0; j < 5; j++) {
      const h = 43 - Math.abs(j - 2) * 9,
        u = x - 52 + j * 24;
      c.fillStyle = snow;
      c.strokeStyle = p.near;
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(u, 145);
      c.quadraticCurveTo(u + 4, 145 - h * 0.62, u - 18, 145 - h);
      c.quadraticCurveTo(u + 19, 146 - h, u + 31, 145);
      c.closePath();
      c.fill();
      c.stroke();
      shape(
        [
          [u, 145],
          [u + 3, 145 - h * 0.42],
          [u + 16, 145],
        ],
        p.far,
      );
    }
    box(x - 59, 145, 151, 5, deep);
  }
  function town() {
    const skyline = scene === 'city';
    if (skyline) {
      const tower = anchor - 47;
      for (let layer = 0; layer < 2; layer++) {
        for (let x = 0; x < 600;) {
          const w = between(7, 23),
            h = between(12, 54) * (1.65 - Math.min(1, Math.abs(x - tower) / 127)) * (layer === 1 ? 0.7 : 1);
          const hue = layer ? pick([p.near, '#756463', '#8b7c72', deep]) : p.far;
          box(x, 150 - h, w, h, hue);
          box(x, 150 - h, w * 0.24, h, edge + '72');
          box(x + w * 0.28, 148 - h, w * 0.5, 2, hue);
          for (let i = 154 - h; i < 147; i += 5)
            for (let j = x + 1; j < x + w - 1; j += 4)
              box(j, i, 1.8, 2, random() < 0.48 ? (night ? '#ffd880' : '#fff8d693') : deep + 'ab');
          x += w + drift(3);
        }
      }
      if (tokyo || country === 'FR') lattice(tower, 148);
      else if (pacific) sails(tower);
      else if (eaves) pavilion(tower, 148);
      else if (sand) {
        for (let i = 0; i < 6; i++)
          box(tower - 14 + 2 * i, 113 - i * 13, 29 - 4 * i, 34, i % 2 ? p.near : p.far);
        stroke(tower, 45, tower, 23, deep, 1.2);
      } else {
        const spire = between(52, 82);
        shape(
          [
            [tower - 9, 144],
            [tower, spire],
            [tower + 9, 144],
          ],
          '#445364',
          deep,
        );
        stroke(tower, spire - 30, tower, spire, deep, 1.8);
        ellipse(tower, spire + 6, 10, deep, 5);
        box(tower - 10, spire + 3, 20, 3, '#f6b066');
      }
      water(150);
      const pier = between(164, 236),
        high = between(80, 104);
      for (const x of [pier, pier + 220]) {
        box(x - 3, high, 6, 177 - high, deep);
        box(x - 2, high, 1.5, 176 - high, '#dfac7a');
        for (const dir of [-1, 1]) {
          let last = high;
          for (let i = 1; i < 24; i++) {
            const u = x + dir * i * 5,
              v = 159 - (159 - high) * (1 - i / 23) ** 2;
            stroke(u - dir * 5, last, u, v, deep, 1.38);
            stroke(u, v, u, 160, deep, 0.6);
            last = v;
          }
        }
      }
      stroke(0, 160, 600, 160, deep, 5);
      stroke(0, 159, 600, 159, '#f6bb77', 0.88);
      sail(239 + drift(72), 192, 0.74);
    } else {
      // Small river winding through a low valley under a stone viaduct.
      band(
        [
          [0, 102],
          [159, 123],
          [299, 142],
          [471, 103],
          [600, 83],
        ],
        soil,
        241,
        0.94,
      );
      shape(
        jagged(
          [
            [261, 142],
            [380, 168],
            [335, 180],
            [286, 191],
            [486, 230],
            [310, 240],
            [174, 191],
            [327, 169],
          ],
          1.22,
        ),
        grad(140, 219, edge, p.water, '#dbcd99'),
        p.near,
      );
      for (let i = 0; i < 80; i++) {
        const u = between(258, 314),
          y = between(184, 195);
        stroke(u - 20, y, u + 2, y, '#fffbdaa1', 0.92);
      }
      for (let i = 0; i < 27; i++) tree(85 + i * 17, 139 + drift(4), between(8, 34));
      const start = between(120, 171),
        width = between(63, 86);
      for (let i = 0; i < 5; i++) {
        const x = start + width * i;
        const arch: Point[] = [
          [x, 127],
          [x + width, 127],
          [x + width, 166],
        ];
        for (let k = 0; k <= 25; k++) {
          const a = (Math.PI * k) / 25;
          arch.push([x + width * 0.5 + Math.cos(a) * (width * 0.5 - 5), 165 - Math.sin(a) * 28]);
        }
        arch.push([x, 166]);
        shape(arch, '#ae8b6f', deep, 1);
        for (let j = 4; j < arch.length - 2; j++) {
          const [u, v] = arch[j];
          stroke(u, v - 1, u + (u - x - width * 0.5) * 0.16, v - 5, edge + '9b', 1.6);
        }
        stroke(x + 5, 143, x + 5, 166, deep + '95', 7);
        stroke(x, 127, x + width, 127, deep, 2.8);
      }
      for (let i = 0; i < 7; i++) tree(409 + i * 21, 182, between(32, 63));
    }
  }
  function inland() {
    const field = scene === 'fields',
      desert = scene === 'desert';
    const gold = desert ? '#ffd483' : snowy ? snow : phase === 'wet' ? '#b8bf62' : '#f3c15c';
    if (desert) {
      for (let i = 0; i < 5; i++) {
        const x = between(37, 486),
          h = between(20, 52);
        band(
          [
            [x - 33, 151],
            [x - 10, 151 - h * 0.59],
            [x, 151 - h],
            [x + 30, 151 - h],
            [x + 33, 151 - h * 0.65],
            [x + 77, 151],
          ],
          '#b57857',
          156,
          0.78,
          '#ffd197',
          '#765561',
        );
      }
    }
    for (let i = 0; i < 4; i++) {
      const y = 136 + i * 22,
        flip = i % 2;
      const hue = desert
        ? ['#f3ba62', '#d5834a', '#f6bc71', '#d18b57'][i]
        : [gold, soil, snowy ? '#bed5dc' : p.near, soil][i];
      const wave = drift(15);
      const line = band(
        [
          [0, y - 9],
          [135, y + wave],
          [259, y + flip * 12],
          [420, y - wave],
          [600, y - 7],
        ],
        hue,
        240,
        field ? 0.22 : 0.47,
        gold,
        deep,
      );
      if (field) {
        for (const [x, v] of line) {
          if (random() < 0.35)
            stroke(
              x,
              v,
              x + (x - 310) * 0.4,
              v + 43,
              pick([deep + '55', gold + '95', snow + '57']),
              between(0.63, 2.3),
            );
        }
      }
    }
    if (scene === 'savanna') {
      tree(anchor, 175, between(77, 105), true);
      for (let i = 0; i < 7; i++) tree(between(71, 304), 152 + drift(5), between(11, 28), true);
      // A pair of giraffes silhouetted in the grass.
      if (['KE', 'TZ', 'UG', 'RW', 'BW', 'NA', 'ZA', 'ZW', 'ZM', 'NE', 'SS'].includes(country))
        for (let i = 0; i < 2; i++) {
          c.save();
          c.translate(203 + drift(12) + i * 46, 181);
          c.scale(i ? 0.74 : 1, i ? 0.74 : 1);
          ellipse(0, -21, 10, deep, 5, -0.21);
          stroke(6, -22, 15, -48, deep, 4);
          ellipse(18, -48, 5.5, deep, 2.4, 0.42);
          for (let j = 0; j < 2; j++) {
            stroke(13 + j * 4, -48, 12 + j * 5, -53, deep, 1.6);
            stroke(-8 + j * 3, -20, -12 + j * 8, 0, deep, 1.7);
            stroke(5 + j * 2, -20, 4 + j * 5, 0, deep, 1.8);
          }
          stroke(-9, -21, -16, -10, deep, 1.3);
          c.restore();
        }
    } else if (desert) {
      ellipse(anchor, 174, 109, '#68a29a', 6);
      for (let i = 0; i < 9; i++) {
        const x = anchor + drift(51),
          h = between(12, 29),
          w = between(17, 32);
        box(x, 165 - h, w, h, '#955a3b');
        box(x + 6, 165 - h, w - 6, h, '#ecb47b');
        stroke(x, 165 - h, x + w, 165 - h, '#ffe9b3', 2);
        box(x + 7, 158 - h * 0.54, 4, 6, deep);
      }
      for (let i = 0; i < 4; i++) palm(anchor - 46 + drift(31), 171, between(34, 86));
      palm(121, 192, between(97, 134));
    } else if (field || scene === 'village') {
      for (let i = 0; i < 22; i++) tree(67 + i * 21, 157 + drift(3), between(21, 46));
      const center = field ? anchor : between(242, 343);
      for (let i = 0; i < (field ? 4 : 25); i++) {
        const x = center + drift(field ? 84 : 180),
          y = 145 + i * 0.92;
        house(x, y, between(0.41, 0.92));
      }
      if (eaves) {
        if (field) {
          for (let i = 0; i < 6; i++) {
            const y = 176 + 7 * i;
            const row = jagged(
              [
                [0, y + 9],
                [182, y - 4],
                [392, y],
                [600, y - 9],
              ],
              0.3,
            );
            shape(row, '', p.dark, 1.6);
            shape(
              row.map(([x, v]) => [x, v + 2.4]),
              '',
              snowy ? snow : p.haze + 'bc',
              3.5,
            );
          }
        } else pavilion(center, 158);
      } else if (field) {
        shape(
          [
            [center - 18, 156],
            [center - 10, 95],
            [center + 10, 95],
            [center + 18, 156],
          ],
          '#fbe7c8',
          deep,
        );
        shape(
          [
            [center - 14, 95],
            [center, 77],
            [center + 14, 95],
          ],
          '#963f27',
          deep,
        );
        box(center - 2, 144, 5, 12, deep);
        c.save();
        c.translate(center, 100);
        c.rotate(drift(0.6) + 0.61);
        for (let i = 0; i < 4; i++) {
          c.rotate(Math.PI / 2);
          box(14, -7, 37, 7, '#fff2d2');
          for (let j = 14; j <= 51; j += 4) stroke(j, -7, j, 0, deep, 0.72);
          stroke(14, -7, 51, -7, deep);
          stroke(0, 0, 51, 0, deep, 2.45);
        }
        ellipse(0, 0, 4.2, deep);
        c.restore();
      } else {
        const x = center + 7,
          y = between(75, 94);
        box(x, y, 23, 161 - y, '#fbe8be');
        box(x + 18, y, 5, 161 - y, '#bd8053');
        shape(
          [
            [x - 3, y],
            [x + 11, y - between(23, 42)],
            [x + 25, y],
          ],
          pick(['#983722', '#525468', '#40857a']),
          deep,
          1,
        );
        ellipse(x + 10, y + 13, 7, '#fffbe3');
        stroke(x + 10, y + 13, x + 9, y + 8, ink, 1.4);
        stroke(x + 10, y + 13, x + 14, y + 15, ink, 1.3);
        house(x + 18, 166, 1);
      }
      for (let i = 0; i < 8; i++) foliage(between(124, 507), 173 + drift(5), between(6, 13));
    } else {
      shape(
        jagged(
          [
            [245, 145],
            [326, 168],
            [248, 185],
            [344, 226],
            [426, 235],
            [285, 183],
            [350, 166],
          ],
          1,
        ),
        '#eacda0',
      );
      if (scene === 'forest') {
        for (let i = 0; i < 27; i++) {
          const x = 45 + i * 20,
            h = between(33, 99);
          if (evergreen || i % 4 === 0) tree(x, 151, h * 0.76);
          else fir(x, 152, h, p.near);
        }
        for (let i = 0; i < 11; i++) {
          const x = i < 5 ? between(35, 206) : between(383, 561);
          const h = between(86, 149),
            shift = drift(17);
          shape(
            [
              [x - 5, 186],
              [x + shift, 183 - h],
              [x + 6, 186],
            ],
            deep,
          );
          for (let j = 0; j < 5; j++) {
            const u = x + shift + drift(37),
              v = 180 - h + drift(19);
            stroke(x + shift * 0.52, 171 - h * 0.51, u, v, deep, between(1.6, 4));
            foliage(u, v, between(12, 27), evergreen ? green : p.leaf);
          }
          foliage(x, 181, between(7, 18), snowy ? p.leaf : green);
        }
        for (let i = 0; i < 7; i++) {
          const x = sun + drift(53);
          if (!night)
            shape(
              [
                [x, 29],
                [x + 14, 29],
                [x + 100, 200],
                [x + 69, 200],
              ],
              grad(29, 200, '#fff9d200', '#fff8c259', '#fff7ba00'),
            );
        }
        for (let i = 0; i < 130; i++) {
          const x = between(94, 505),
            y = between(78, 195);
          if (night) glow(x, y, 6, '#fdff819c');
          ellipse(x, y, between(0.3, 1), night ? '#fff4a1' : '#fffada96');
        }
        return;
      }
      for (let i = 0; i < 25; i++) {
        if (evergreen) tree(36 + i * 21, 157, between(10, 34));
        else fir(36 + i * 21, 157, between(10, 34), p.near);
      }
      house(anchor - 48, 159, 1.13);
      for (let i = 0; i < 11; i++) {
        const x = anchor + drift(26) + 34;
        if (evergreen) tree(x, 172, between(38, 87));
        else fir(x, 172, between(48, 115));
      }
      for (let i = 0; i < 7; i++) {
        if (evergreen) tree(60 + drift(65), 185, between(39, 82));
        else fir(60 + drift(65), 185, between(48, 135));
      }
    }
  }
  function closeup() {
    const sparse = scene === 'desert' || scene === 'savanna' || scene === 'polar' || scene === 'island';
    if (!sparse && scene !== 'city') {
      if (scene === 'coast' && !evergreen) {
        border(29, 205, 119, 21);
        for (let i = 0; i < 3; i++) fir(65 + i * 18, 194, between(52, 102));
      } else if (scene === 'mountain' && !evergreen) fir(137, 195, between(122, 164));
      else if (tropical) palm(88, 204, between(76, 104));
      else tree(between(90, 135), 191, between(66, 109));
    }
    if (scene !== 'polar') {
      for (let j = 0; j < 2; j++) {
        const x = j ? 555 : 38;
        const spread = between(111, 204);
        border(x, 236, spread, between(43, 61), false);
        const flowers =
          phase === 'spring' ? ['#ffbfc3', '#fffbe3', '#ec7893'] : ['#fffbd4', '#faaf37', '#e56740'];
        for (let i = 0; i < 600; i++) {
          const m = drift(1),
            u = x + m * spread,
            v = between(182 + m * m * 48, 232);
          const dx = drift(6),
            dy = between(1, 13);
          const hue = pick([deep, soil, p.near, snowy ? snow : '#c4a850']);
          stroke(u, v, u + dx, v - dy, hue, between(0.56, 2));
          if (i % 9 === 0) ellipse(u + dx, v - dy, between(0.57, 2), snowy ? snow : pick(flowers));
        }
      }
    }
    if (snowy || phase === 'wet') {
      for (let i = 0; i < 365; i++) {
        const x = random() * 600,
          y = random() * 225;
        if (snowy) ellipse(x, y, between(0.25, 1.4), '#fffefec6');
        else stroke(x, y, x - 2, y + 8, '#ddffff65', 0.6);
      }
    }
  }
  wash();
  layer(2);
  ridge(103, between(8, 26), p.far);
  if (scene === 'mountain' || scene === 'lake') {
    peak(anchor + 38, 150, 165, between(60, 93), snowy || (scene === 'mountain' && !evergreen));
    peak(anchor - 91, 147, 153, between(71, 111), !evergreen);
  }
  ridge(133, between(13, 25), p.near);
  layer(3);
  switch (scene) {
    case 'polar':
      ice();
      break;
    case 'coast':
    case 'island':
    case 'lake':
      shore();
      break;
    case 'river':
    case 'city':
      town();
      break;
    default:
      inland();
  }
  layer(5);
  closeup();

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
      const grainValue = drift(12) + drift(7) + grain;
      const glaze = night
        ? Math.min(1, Math.max(0, (y - 83) / 52)) * (red === 255 && g >= 190 && blue < 120 ? 0.13 : 1)
        : 0;
      rgba[pos] = red * (1 - glaze * 0.62) + (sunset ? 9 : 0) + grainValue;
      rgba[pos + 1] = g * (1 - glaze * 0.52) + grainValue;
      rgba[pos + 2] = blue * (1 - glaze * 0.35) + (night ? 22 * glaze : sunset ? -8 : 0) + grainValue;
    }
  }
  c.putImageData(pixels, 0, 0);
  return canvas;
}
