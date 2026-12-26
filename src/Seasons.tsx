import { useLayoutEffect, useRef } from 'react';
import { weatherWash } from './weatherArt';
import { weatherNames, type Weather } from '../server/place.mjs';
import type { Season } from './season';
export { seasonOf, type Season } from './season';

type Pt = [number, number];
type Paint = string | CanvasGradient;
const plate = new Map<string, HTMLCanvasElement>();
const width = 600,
  height = 240,
  scale = 3;

const palettes = {
  spring: {
    sky: ['#9ecedd', '#ffeddb'],
    sun: '#ff985f',
    water: ['#f1e6d1', '#83b4b0', '#d2dbbf'],
    peak: ['#95a4b4', '#d2d8d0', '#f6ebda'],
    hills: ['#96a595', '#77968b', '#445f55'],
    grass: '#a7ac63',
    dark: '#495947',
    pine: '#304f43',
    light: '#c9cd7b',
    leaf: ['#be5f68', '#dd848c', '#ec9ea2', '#f6b6b5', '#ffcecc', '#ffe7dc', '#fff1df'],
    accents: ['#ffedda', '#f1a2ac', '#e47b83'],
  },
  summer: {
    sky: ['#3997c4', '#caf1e9'],
    sun: '#ffd16e',
    water: ['#b7e4d8', '#469ba4', '#88bdac'],
    peak: ['#698da2', '#a6c4c6', '#cddccd'],
    hills: ['#68968e', '#407a71', '#235b51'],
    grass: '#89a844',
    dark: '#234d3c',
    pine: '#183f37',
    light: '#d0cb68',
    leaf: ['#214c3e', '#34664b', '#47794d', '#60904a', '#81a94d', '#a8bf55', '#d4d871'],
    accents: ['#dfcf6e', '#fbf6dc', '#bece71'],
  },
  autumn: {
    sky: ['#c69991', '#ffcea0'],
    sun: '#fa6a31',
    water: ['#fdd498', '#cc9477', '#e6ab6b'],
    peak: ['#846b77', '#c99079', '#fad3a5'],
    hills: ['#aa7363', '#976054', '#694636'],
    grass: '#cb8a40',
    dark: '#5a4431',
    pine: '#323f34',
    light: '#e9b553',
    leaf: ['#7f3529', '#a53d25', '#cb4722', '#df5d19', '#ef7523', '#f59530', '#ffbe4f'],
    accents: ['#e2ab22', '#e56823', '#b43420'],
  },
  winter: {
    sky: ['#86abc5', '#fbeedb'],
    sun: '#ff995e',
    water: ['#e3e9e8', '#89aebf', '#c4d5dc'],
    peak: ['#638097', '#b5cad6', '#fcfcf9'],
    hills: ['#92aabb', '#628399', '#425664'],
    grass: '#f7f7f2',
    dark: '#405863',
    pine: '#2c4554',
    light: '#fffdf0',
    leaf: ['#7690a1', '#8ba3b0', '#aac2cb', '#bbd3e1', '#d9e5ea', '#eff6fa', '#fffefa'],
    accents: ['#748d9e', '#e7f1f4', '#fffefb'],
  },
};

// Each plate uses the same drawing, with different washes on the paper.
export function paintSeason(season: Season, weather: Weather = 'auto') {
  const canvas = document.createElement('canvas');
  canvas.width = width * scale;
  canvas.height = height * scale;
  const c = canvas.getContext('2d')!;
  c.scale(scale, scale);
  c.lineCap = 'round';
  c.lineJoin = 'round';
  const p = palettes[season],
    snowy = season === 'winter',
    fall = season === 'autumn',
    sunny = season === 'summer',
    bloom = season === 'spring';
  const air = weatherWash(c, weather, 1930);
  let seed = 1930;
  function rand() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const wiggle = (m = 1) => m * (rand() * 2 - 1);
  const pick = (colors: string[]) => colors[Math.floor(rand() * colors.length)];
  function gradient(from: number, to: number, ...colors: string[]) {
    const grad = c.createLinearGradient(0, from, 0, to);
    colors.forEach((color, i) => grad.addColorStop(i / (colors.length - 1), color));
    return grad;
  }
  function dot(x: number, y: number, rx: number, fill: Paint, ry = rx, angle = 0) {
    c.beginPath();
    c.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2);
    c.fillStyle = fill;
    c.fill();
  }
  function path(points: Pt[], color: Paint, size = 0, stroke = color) {
    c.beginPath();
    for (const [x, y] of points) c.lineTo(x, y);
    if (color) {
      c.fillStyle = color;
      c.fill();
    }
    if (size) {
      c.strokeStyle = stroke;
      c.lineWidth = size;
      c.stroke();
    }
  }
  function ink(x: number, y: number, tx: number, ty: number, stroke: string, size = 0.65, rough = 0.32) {
    const length = Math.ceil(Math.hypot(tx - x, ty - y) / 2);
    const pts: Pt[] = [[x, y]];
    for (let i = 1; i < length; i++)
      pts.push([x + ((tx - x) * i) / length + wiggle(rough), y + ((ty - y) * i) / length + wiggle(rough)]);
    pts.push([tx, ty]);
    path(pts, '', size, stroke);
  }
  function contour(points: Pt[], rough = 1): Pt[] {
    const line: Pt[] = [];
    function pair(a: Pt, b: Pt) {
      const d = Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
      if (d < 2) {
        line.push(a);
        return;
      }
      const mid: Pt = [
        (a[0] + b[0]) / 2 + wiggle(0.18),
        (a[1] + b[1]) / 2 + wiggle(Math.sqrt(d) * 0.39 * rough),
      ];
      if (d < 4) {
        line.push(a, mid);
        return;
      }
      pair(a, mid);
      pair(mid, b);
    }
    for (let i = 0; i + 1 < points.length; i++) pair(points[i], points[i + 1]);
    return [...line, points[points.length - 1]];
  }
  function haze(x: number, y: number, r: number, color: string) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, color.slice(0, 7) + '00');
    dot(x, y, r, g);
  }
  const lineColor = '#3c403b';
  const [sx, sy, sr] = fall ? [225, 83, 29] : sunny ? [226, 57, 21] : snowy ? [220, 71, 25] : [219, 65, 25];
  function fairSky() {
    c.fillStyle = weather === 'clear' ? gradient(12, 144, '#4ca2d2', p.sky[1]) : gradient(12, 144, ...p.sky);
    c.fillRect(0, 0, width, 161);
    haze(sx, sy, 130, fall ? '#ffad4faf' : '#fff4cd94');
    dot(sx, sy, sr, p.sun);
    for (let i = 0; i < 780; i++) {
      const a = rand() * Math.PI * 2,
        r = sr * Math.sqrt(rand());
      dot(sx + r * Math.cos(a), sy + r * Math.sin(a), rand() * 0.55, '#fff3ba4f');
    }
    if (weather === 'clear') return;
    // Cumulus, with blue shadow tucked under the sunlit cauliflower edges.
    function cloud(x: number, y: number, unit: number, tall = false) {
      const body = tall ? '#dbeced' : fall ? '#fbc197' : '#fef3de';
      const shade = tall ? '#94bed2' : fall ? '#cf8b78' : '#bbcbd3';
      c.save();
      c.translate(x, y);
      c.scale(unit, tall ? unit : unit * 0.45);
      const lobes: Pt[] = tall
        ? [
            [-78, -5],
            [-51, -18],
            [-30, -37],
            [-15, -65],
            [18, -44],
            [39, -27],
            [60, -11],
            [95, -3],
          ]
        : [
            [-72, -4],
            [-49, -9],
            [-28, -22],
            [-4, -32],
            [20, -22],
            [47, -10],
            [79, -3],
          ];
      c.globalAlpha = tall ? 0.96 : 0.55;
      dot(0, 0, 109, body, 5);
      for (const [cx, cy] of lobes) {
        const r = 10 - cy * 0.31;
        dot(cx, cy, r, body, r + 1);
        for (let j = 0; j < 28; j++) {
          const a = rand() * 5.5 - 3.6,
            s = r * (0.76 + wiggle(0.15)),
            v = r * (0.18 + rand() * 0.32);
          dot(
            cx + Math.cos(a) * s,
            cy + Math.sin(a) * s,
            v,
            Math.sin(a) < -0.56 ? '#fffef5' : body,
            v * 0.87,
          );
        }
        dot(cx - 1, cy - r * 0.52, r * 0.8, '#fffdf4', r * 0.5);
        dot(cx + 3, cy + r * 0.4, r * 0.8, shade + '59', r * 0.28);
      }
      for (let i = 0; i < 115; i++) {
        const a = wiggle(118),
          b = wiggle(6);
        ink(
          a,
          b,
          a + rand() * 42,
          b + wiggle(0.5),
          pick([shade + '77', body + 'bc', '#fff9e9bf']),
          rand() * 2 + 0.27,
          0.4,
        );
      }
      c.restore();
    }
    if (sunny) {
      cloud(420, 107, 0.9, true);
      cloud(110, 100, 0.61, true);
      cloud(253, 85, 0.28);
    } else {
      cloud(419, fall ? 64 : 62, 0.72);
      cloud(90, 58, 0.69);
      cloud(173, 93, 0.42);
      if (fall) cloud(258, 99, 0.62);
    }
    for (let i = 0; i < 65; i++) {
      const x = rand() * 600,
        y = 52 + rand() * 64;
      ink(x, y, x + rand() * 60, y + wiggle(1.1), fall ? '#fff0bb82' : '#fffdf5a0', rand() * 0.9, 0.25);
    }
  }
  if (air.overcast) air.sky();
  else fairSky();
  // Peaks, slopes and scored pen lines, drawn in separate layers to retain their silhouettes.
  seed = 3576;
  const peakLine = contour(
    [
      [0, 152],
      [83, 115],
      [120, 99],
      [135, 102],
      [176, 87],
      [227, 117],
      [276, 91],
      [291, 88],
      [313, 68],
      [340, 48],
      [357, 69],
      [363, 66],
      [404, 97],
      [426, 99],
      [478, 123],
      [600, 135],
    ],
    1.15,
  );
  path(
    [...peakLine, [600, 163], [0, 163]],
    gradient(46, 146, p.peak[2], p.peak[1], p.sky[1]),
    0.77,
    p.peak[0],
  );
  c.save();
  c.clip();
  for (const [x, y] of peakLine) {
    const z = (154 - y) * Math.pow(rand(), 2);
    const light = rand() < 0.4;
    const shadowY = y + Math.max(0, (snowy ? 87 : bloom ? 68 : 40) - y) * rand() * 0.9;
    ink(
      x,
      shadowY,
      x + z * 0.27,
      shadowY + z,
      light ? p.peak[2] + '8c' : p.peak[0] + '93',
      rand() * 1.9 + 0.28,
      0.5,
    );
  }
  for (const [x, y, size] of [
    [340, 48, 84],
    [363, 66, 61],
    [308, 77, 43],
    [176, 87, 40],
    [121, 99, 36],
    [425, 99, 39],
  ]) {
    const [low, high] = [y + size, y + size * 0.5];
    const edge = contour(
      [
        [x, y - 10],
        [x + size * 0.08, y + 9],
        [x + size * 0.31, high],
        [x + size * 0.22, high - 1],
        [x + size * 0.4, low - 9],
        [x + size * 0.24, low - 12],
        [x + size * 0.06, low],
        [x + size * 0.61, low + 8],
        [x + size * 0.8, high],
        [x + size * 0.36, y - 8],
      ],
      1,
    );
    path(edge, p.peak[0] + 'a1');
    for (let j = 0; j < 29; j++) {
      const v = rand() * 0.8,
        s = rand() * 0.31;
      ink(
        x + v * size,
        y + v * size,
        x + (v + s) * size,
        y + (v + s * 1.7) * size,
        p.peak[0] + 'e5',
        rand() * 0.7 + 0.15,
        0.72,
      );
      ink(
        x - v * size,
        y + v * size,
        x - (v + s * 1.4) * size,
        y + (v + s * 1.8) * size,
        p.peak[0] + 'a8',
        rand() * 0.75 + 0.22,
        0.58,
      );
    }
    if (snowy || bloom)
      path(
        contour(
          [
            [x - size * 0.9, y + 3],
            [x - size * 0.3, y + size * 0.45],
            [x - size * 0.2, y + size * 0.29],
            [x - size * 0.16, y + size * 0.48],
            [x, y + 4],
            [x + size * 0.06, y + 17],
            [x + size * 0.05, y + 5],
            [x + size * 0.36, y + size * 0.43],
            [x + size * 0.12, y - 1],
            [x, y - 9],
          ],
          0.85,
        ),
        snowy ? '#fffffbed' : '#fff9ebbf',
      );
  }
  const mist = gradient(90, 155, p.sky[1] + '00', p.sky[1] + 'f4');
  c.fillStyle = mist;
  c.fillRect(0, 90, 600, 88);
  c.restore();
  function hill(horizon: Pt[], color: string, edge: boolean) {
    const ridge = contour(horizon, 0.72);
    path([...ridge, [600, 161], [0, 161]], gradient(103, 164, color, color + '90'), 0.47, color);
    c.save();
    c.clip();
    for (const [x, y] of ridge) {
      const m = rand() * (164 - y);
      if (rand() < 0.25) ink(x, y, x - m * 0.76, y + m, p.peak[2] + '4d', 1 + rand() * 3, 1);
      if (edge) {
        for (let j = 0; j < 4; j++) {
          const v = x + wiggle(8),
            w = y + (160 - y) * rand();
          dot(v, w, rand() * 1.9, p.hills[1] + '62', rand() * 2.7);
        }
      }
    }
    c.restore();
  }
  seed = 11563;
  hill(
    [
      [0, 95],
      [73, 114],
      [128, 111],
      [173, 121],
      [211, 136],
      [277, 130],
      [315, 112],
      [355, 126],
      [411, 92],
      [441, 106],
      [498, 117],
      [555, 115],
      [600, 131],
    ],
    p.hills[0],
    false,
  );
  hill(
    [
      [0, 119],
      [59, 110],
      [91, 124],
      [125, 132],
      [200, 125],
      [252, 148],
      [320, 133],
      [380, 127],
      [435, 106],
      [490, 114],
      [540, 122],
      [600, 123],
    ],
    p.hills[1],
    true,
  );
  for (let i = 0; i < 76; i++) {
    const x = rand() * 600,
      y = 149 - rand() * 15;
    ink(x, y, x + rand() * 56, y + wiggle(0.5), p.sky[1] + '50', rand() * 2, 0.23);
  }
  function fir(x: number, y: number, h: number, col: string) {
    const lean = wiggle(0.042),
      w = h * (0.125 + rand() * 0.063),
      tiny = h < 28;
    ink(x + lean * h, y - h, x, y, col, h * 0.018 + 0.17, 0.14);
    for (const side of [-1, 1]) {
      const layers = 4 + Math.floor(h / 7);
      for (let l = 0; l < layers; l++) {
        const f = 0.04 + (0.84 * l) / layers + wiggle(0.03);
        const X = x + h * (1 - f) * lean,
          Y = y - h * (1 - f),
          b = side * (f + 0.17) * w * (0.68 + rand() * 0.47);
        const T = X + b,
          U = Y + Math.abs(b) * 0.68 + wiggle(0.28);
        path(
          [
            [X, Y],
            [X + b * 0.5, Y + Math.abs(b) * 0.42],
            [T, U - 0.6],
            [T - b * 0.17, U + Math.abs(b) * 0.17],
            [X, U + 1],
          ],
          col,
        );
        for (let j = 0; j < (tiny ? 3 : 12); j++) {
          const s = rand(),
            v = s * b,
            r = Math.abs(b) * 0.43 * (1.05 - s * 0.68) * rand();
          const tx = X + v,
            ty = Y + (U - Y) * s;
          ink(tx, ty, tx + side * r * 0.84, ty + r + wiggle(0.75), col, h * 0.009 + 0.33, 0.18);
        }
        if (snowy && !tiny) {
          ink(X, Y + 0.1, T, U - 0.8, '#c1d7e1', Math.abs(b) * 0.23 + 0.45, 0.76);
          ink(X, Y - 0.56, T, U - 1.2, '#fffefa', Math.abs(b) * 0.14 + 0.48, 0.68);
        } else if (side === -1 && !tiny) ink(X, Y, T, U - 0.34, p.light + 'a0', 0.55, 0.87);
      }
    }
  }
  for (let i = 0; i < 255; i++) {
    const x = rand() * 600;
    fir(x, 159, 2 + Math.abs(273 - x) * 0.074 * rand(), p.hills[1]);
  }
  c.fillStyle = gradient(157, 238, ...p.water);
  c.fillRect(0, 157, 600, 85);
  function island(points: Pt[], ground: number, color: string) {
    const bank = contour(points, 0.42);
    path([...bank, [bank.at(-1)![0], ground], [bank[0][0], ground]], color);
    bank.forEach(([x, y], i) => {
      if (i % 2 === 0) fir(x, y + 1.5, 2 + rand() * 10, color);
    });
    ink(bank[0][0] - 2, ground, bank.at(-1)![0] + 4, ground, color, 0.7);
  }
  island(
    [
      [0, 140],
      [86, 130],
      [143, 144],
      [204, 151],
      [222, 157],
    ],
    157,
    p.hills[2],
  );
  island(
    [
      [307, 159],
      [345, 153],
      [369, 143],
      [410, 146],
      [497, 130],
      [600, 145],
    ],
    159,
    p.hills[2],
  );

  // A peninsular point slopes toward the cabin. Its silhouette is fixed across seasons.
  air.mist();
  seed = 110;
  for (const [x, h] of [
    [371, 46],
    [349, 38],
    [363, 59],
    [452, 53],
    [478, 90],
    [489, 66],
    [506, 77],
    [557, 54],
    [524, 49],
    [560, 35],
    [574, 21],
  ]) {
    fir(x, 164, h, p.pine);
  }
  const headland = contour(
    [
      [302, 172],
      [323, 168],
      [340, 165],
      [359, 156],
      [393, 154],
      [477, 154],
      [527, 159],
      [600, 170],
    ],
    0.57,
  );
  path([...headland, [600, 172], [550, 175], [475, 173], [406, 174], [361, 171], [310, 173]], p.dark);
  path(
    [
      ...headland,
      [600, 169],
      [561, 171],
      [502, 166],
      [450, 165],
      [409, 166],
      [375, 164],
      [331, 169],
      [310, 172],
    ],
    p.grass,
  );
  for (let i = 0; i < 470; i++) {
    const x = 334 + rand() * 260,
      y = 163 + rand() * 10;
    ink(
      x,
      y,
      x + rand() * 5,
      y + wiggle(1.8),
      pick([p.dark, p.grass, p.light]) + '82',
      rand() * 1.3 + 0.2,
      0.3,
    );
  }
  function grove(x: number, y: number, r: number, colors: string[], density = 155) {
    dot(x, y, r, colors[2] + 'ad', r * 0.76);
    for (let i = 0; i < density; i++) {
      const a = rand() * 6.28,
        h = Math.sqrt(rand()),
        dx = Math.cos(a) * h,
        dy = Math.sin(a) * h;
      const tint = Math.max(0, Math.min(6, Math.floor(3 - dy * 2.7 - dx * 1.25 + wiggle(1.6))));
      dot(
        x + r * dx,
        y + r * dy * 0.79,
        r * (rand() * 0.15 + 0.038),
        colors[tint] + 'c7',
        r * (rand() * 0.11 + 0.043),
        wiggle(1),
      );
    }
  }
  const rightBank = fall
    ? ['#7b4220', '#995527', '#ab6721', '#cb842a', '#eba734', '#e5b84e', '#ffee8b']
    : p.leaf;
  for (const [x, r] of [
    [333, 6],
    [346, 7],
    [381, 12],
    [447, 9],
    [468, 17],
    [518, 23],
    [526, 15],
    [550, 14],
    [569, 10],
  ]) {
    grove(x, 162 - r * 0.7, r, x === 468 || x === 381 ? p.leaf : rightBank);
  }
  function cabin() {
    const wood = '#64452f',
      outline = '#40372c';
    path(
      [
        [390, 135],
        [409, 116],
        [453, 135],
        [453, 159],
        [390, 159],
        [390, 135],
      ],
      '#ffe7be',
      1,
      outline,
    );
    path(
      [
        [425, 135],
        [452, 135],
        [452, 158],
        [425, 158],
        [425, 135],
      ],
      '#ac7252',
      0.9,
      outline,
    );
    for (let i = 0; i < 10; i++) ink(425, 136 + i * 2.25, 451, 136 + i * 2.25, wood, 0.87, 0.16);
    for (let i = 0; i < 7; i++) ink(390, 138 + i * 3, 424, 138 + i * 3, '#90523067', 0.6, 0.14);
    path(
      [
        [433, 118],
        [433, 107],
        [439, 107],
        [439, 119],
      ],
      wood,
      1,
      outline,
    );
    ink(432, 107, 440, 107, outline, 2);
    if (snowy || fall) {
      c.beginPath();
      c.moveTo(436, 104);
      c.bezierCurveTo(452, 94, 419, 87, 440, 79);
      c.bezierCurveTo(454, 72, 475, 82, 467, 62);
      c.strokeStyle = '#fffdf5ba';
      c.lineWidth = 3;
      c.stroke();
    }
    path(
      [
        [385, 137],
        [407, 113],
        [438, 113],
        [458, 137],
        [426, 137],
        [407, 116],
        [387, 137],
      ],
      '#b34a2d',
      1.65,
      outline,
    );
    for (let i = 0; i < 12; i++)
      ink(408 + 2.64 * i, 114, 427 + i * 2.6, 136, pick(['#90391f', '#cb7041', '#e38655']), 0.95, 0.2);
    ink(407, 114, 437, 114, '#f8be86', 1.1);
    if (snowy) {
      path(
        contour(
          [
            [383, 135],
            [405, 110],
            [437, 110],
            [458, 133],
            [457, 136],
            [426, 134],
            [407, 114],
            [388, 136],
          ],
          0.46,
        ),
        '#fcfcfa',
        0.7,
        '#b8c6cd',
      );
      for (let i = 0; i < 12; i++) dot(428 + rand() * 26, 134, rand() * 1.6 + 0.5, 'white', rand() * 2 + 1);
    }
    function windowpane(x: number, y: number, r: number) {
      path(
        [
          [x, y],
          [x + r, y],
          [x + r, y + r],
          [x, y + r],
          [x, y],
        ],
        fall || snowy ? '#ffcf64' : '#6a7775',
        1,
        outline,
      );
      ink(x - 0.25, y + r / 2, x + r, y + r / 2, outline, 0.75, 0.03);
      ink(x + r / 2, y, x + r / 2, y + r, outline, 0.75, 0.03);
      if (fall || snowy) haze(x + r / 2, y + r / 2, r * 1.5, '#ffd0518b');
    }
    windowpane(403, 126, 6);
    windowpane(430, 141, 7);
    windowpane(442, 141, 7);
    windowpane(394, 141, 7);
    path(
      [
        [407, 159],
        [407, 139],
        [418, 139],
        [418, 159],
      ],
      wood,
      1,
      outline,
    );
    ink(412, 140, 412, 158, outline, 0.74, 0.1);
    dot(416, 149, 0.8, '#f3d898');
    ink(389, 159, 453, 159, outline, 2);
    for (let i = 0; i < 3; i++) ink(405 - i, 160 + i * 1.5, 419 + i, 160 + i * 1.5, wood, 1.2, 0.17);
  }
  seed = 3490;
  cabin();
  for (const [x, r] of [
    [379, 8],
    [388, 7],
    [452, 6],
    [458, 8],
    [470, 6],
    [495, 9],
  ])
    grove(x, 162 - r * 0.55, r, p.leaf, 95);
  // Near shore, branches and loose dabs of blossom or foliage.
  seed = 6724;
  path(
    contour(
      [
        [0, 160],
        [53, 150],
        [81, 157],
        [119, 163],
        [146, 174],
        [172, 178],
        [152, 181],
        [101, 184],
        [0, 182],
      ],
      0.6,
    ),
    p.dark,
  );
  for (const [x, h] of [
    [47, 50],
    [53, 66],
    [62, 37],
    [121, 44],
    [130, 51],
    [143, 26],
  ])
    fir(x, 167, h, p.pine);
  const bark = snowy ? '#475764' : '#593d32';
  function twig(x: number, y: number, u: number, v: number, size: number) {
    ink(x, y, u, v, bark, size, 0.64);
    if (snowy) ink(x, y - size * 0.52, u, v - size * 0.52, '#fffef8', size * 0.43, 0.68);
  }
  function tree(x: number, y: number, h: number) {
    const tips: Pt[] = [];
    function branch(a: number, b: number, length: number, dir: number, depth: number) {
      const mid = dir + wiggle(0.19),
        u = a + length * Math.cos(mid),
        v = b + length * Math.sin(mid);
      twig(a, b, u, v, (h * 0.073 * (depth + 0.5) ** 1.5) / 13);
      if (depth) {
        branch(u, v, length * (0.68 + wiggle(0.06)), dir - 0.54 + wiggle(0.24), depth - 1);
        branch(u, v, length * (0.77 + wiggle(0.08)), dir + 0.28 + wiggle(0.18), depth - 1);
        if (depth === 2 || depth === 4) branch(u, v, length * 0.78, dir + 0.82 + wiggle(0.2), depth - 1);
      } else tips.push([u, v]);
    }
    branch(x, y, h * 0.3, -1.52, 5);
    if (!snowy) {
      const smaller = tips.filter((_, i) => i % 3 === 0).sort((a, b) => b[1] - a[1]);
      for (const [u, v] of smaller) grove(u, v, h * (0.097 + rand() * 0.072), p.leaf, 101);
      for (let i = 0; i < 350; i++) {
        const [u, v] = tips[Math.floor(rand() * tips.length)];
        const a = u + wiggle(h * 0.137),
          b = v + wiggle(h * 0.1);
        dot(a, b, rand() * 1.48 + 0.39, pick(p.leaf), rand() * 0.89 + 0.24, wiggle(Math.PI));
      }
    }
  }
  tree(77, 174, 112);
  seed = 4524;
  tree(124, 175, 64);
  for (const [x, r] of [
    [21, 16],
    [43, 13],
    [59, 9],
    [92, 9],
    [98, 7],
    [129, 6],
    [146, 8],
  ])
    grove(x, 174 - r * 0.79, r, p.leaf, 92);
  for (let j = 0; j < 350; j++) {
    const x = rand() * 158,
      y = 172 + rand() * 9;
    ink(x, y, x + rand() * 8, y + wiggle(2), pick([p.light, p.grass, p.dark]) + 'ab', rand() * 2 + 0.2, 0.5);
  }
  if (snowy)
    path(
      contour(
        [
          [0, 160],
          [30, 158],
          [69, 167],
          [120, 168],
          [160, 175],
          [137, 177],
          [84, 177],
          [22, 181],
          [0, 182],
        ],
        0.67,
      ),
      '#eef5fa',
    );
  // A broken reflection, vertically compressed and disturbed by the ripples.
  function reflection(x: number, shore: number, w: number, rows: number) {
    c.save();
    c.globalAlpha = 0.38;
    for (let j = 1; j < rows; j++) {
      const shake = wiggle(0.35 + j * 0.11);
      c.drawImage(canvas, x * scale, (shore - j * 2.1) * scale, w * scale, scale, x + shake, shore + j, w, 1);
    }
    c.restore();
  }
  reflection(5, 182, 159, 41);
  reflection(164, 159, 138, 33);
  reflection(304, 174, 295, 53);
  for (let i = 0; i < 450; i++) {
    const x = rand() * 590,
      y = (x < 160 ? 183 : x < 311 ? 161 : 175) + Math.pow(rand(), 1.4) * 53;
    ink(
      x,
      y,
      x + rand() * 30,
      y + wiggle(0.4),
      pick(['#fffefabe', '#fffefaea', p.peak[0] + '69', p.water[1] + 'b9']),
      rand() * 1.04 + 0.22,
      0.19,
    );
  }
  air.water(181);
  for (let i = 0; i < 109; i++) {
    const v = rand(),
      x = sx + wiggle(12 + v * 27),
      y = 159 + v * 57;
    ink(
      x,
      y,
      x + rand() * 12,
      y + wiggle(0.5),
      pick(air.overcast ? ['#e4f5fa44'] : ['#fff9d6', p.sun + 'c6', '#fffef5', '#ffce79']),
      rand() * 1.6 + 0.22,
      0.18,
    );
  }
  // A small, weathered timber landing in front of the house.
  const brown = '#554937';
  path(
    [
      [384, 170],
      [396, 170],
      [366, 186],
      [345, 186],
      [384, 170],
    ],
    snowy ? '#eef5f6' : '#d9a572',
    0.8,
    brown,
  );
  for (let k = 0; k < 12; k++) {
    const d = (k / 11) ** 1.2;
    ink(384 - 39 * d, 170 + 16 * d, 396 - 30 * d, 170 + 16 * d, brown, 0.63, 0.19);
  }
  for (const [x, y] of [
    [347, 185],
    [365, 185],
    [369, 176],
    [383, 176],
    [389, 172],
  ]) {
    ink(x, y - 5, x, y + 4, brown, 2.5, 0.12);
    dot(x, y - 5, 1.5, snowy ? 'white' : '#a88a66', 0.65);
    ink(x, y + 5, x + wiggle(), y + 12, brown + '5d', 1, 0.9);
  }
  const waterline = snowy ? '#5b7687' : '#594732';
  if (!snowy) {
    path(
      [
        [303, 187],
        [321, 188],
        [335, 186],
        [329, 191],
        [312, 192],
        [306, 190],
        [303, 187],
      ],
      '#9b603e',
      1,
      waterline,
    );
    ink(307, 188, 331, 187, '#fcdfbc', 0.94, 0.24);
    ink(314, 183, 326, 195, waterline, 1.12, 0.15);
    ink(304, 192, 332, 192, '#fff4d4', 1, 0.5);
    ink(311, 194, 331, 194, waterline + '65', 1, 0.66);
    ink(335, 187, 347, 181, waterline, 0.46, 0.23);
  }
  if (!snowy) {
    for (let j = 0; j < 21; j++) {
      const x = 111 + rand() * 70,
        y = 76 + rand() * 116;
      dot(x, y, rand() * 1.52 + 0.48, pick(p.accents), rand() * 0.71 + 0.4, wiggle(Math.PI));
    }
  } else if (weather === 'auto') {
    for (let i = 0; i < 495; i++) {
      const x = rand() * 588,
        y = rand() * 196;
      dot(x, y, rand() ** 2 * 1.56 + 0.21, '#fffefbce');
    }
  }
  // The lake stays in the same place. Only the little signs of the season
  // move: petals in the shallows, an egret, fallen leaves or a cold breeze.
  if (sunny) {
    const x = 186,
      y = 181;
    ink(x - 4, y, x - 4, y - 14, '#474d45', 1.12);
    ink(x + 1, y, x + 2, y - 14, '#474d45', 1.19);
    dot(x - 1, y - 14, 8.1, '#fffefa', 3.5, -0.21);
    dot(x - 2, y - 13, 6, '#c0d0cb', 1.8, -0.21);
    path(
      [
        [x + 4, y - 14],
        [x + 8, y - 20],
        [x + 5, y - 26],
        [x + 9, y - 31],
      ],
      '',
      2.3,
      '#fffefa',
    );
    dot(x + 9, y - 31, 2.7, '#fffefa', 1.9);
    dot(x + 10, y - 31, 0.52, p.dark);
    ink(x + 11, y - 31, x + 17, y - 30, '#d38d36', 1.1);
    dot(x, y + 1, 13, '#edf7dca0', 0.89);
  } else if (bloom || fall) {
    for (let i = 0; i < 40; i++) {
      const x = 93 + rand() * 139,
        y = 183 + rand() * 18;
      const leaf = fall ? pick(['#f1b22d', '#af4a24', '#fed467']) : pick(['#f9abaf', '#fff3ee', '#fffefd']);
      dot(x, y, fall ? 2.8 : 1.8, leaf, fall ? 0.95 : 0.7, wiggle(0.32));
      ink(x - 3, y + 1, x + 2, y + 1, p.peak[0] + '72', 0.46);
    }
  } else {
    for (let i = 0; i < 26; i++) {
      const x = 129 + rand() * 310,
        y = 193 + rand() * 26;
      ink(x, y, x + rand() * 35, y + wiggle(0.54), '#f7fbffb3', rand() * 1.46 + 0.42);
    }
  }
  const flock = fall
    ? [
        [213, 64, 6],
        [229, 58, 7],
        [247, 51, 7],
        [263, 57, 6],
        [279, 63, 5],
        [294, 69, 4],
      ]
    : snowy
      ? [
          [239, 59, 4.8],
          [252, 54, 4.2],
        ]
      : bloom
        ? [
            [226, 75, 5],
            [240, 68, 7],
            [256, 66, 6],
            [271, 59, 4],
          ]
        : [
            [245, 65, 5],
            [257, 59, 4.2],
            [269, 61, 4],
          ];
  for (const [x, y, w] of air.overcast ? [] : flock) {
    c.beginPath();
    c.moveTo(x - w, y - w * 0.42);
    c.quadraticCurveTo(x - 1, y - w * 0.42, x, y + w * 0.31);
    c.quadraticCurveTo(x + 1, y - w * 0.38, x + w, y - w * 0.53);
    c.strokeStyle = lineColor;
    c.lineWidth = w * 0.19;
    c.stroke();
  }
  air.finish();
  // Watercolour grain and a ragged, feathered margin. The canvas itself stays transparent.
  const image = c.getImageData(0, 0, canvas.width, canvas.height);
  const rgba = image.data;
  for (let j = 0; j < canvas.height; j++) {
    const v = j / scale;
    const outer = Math.abs((v - 122) / 116);
    const edge = wiggle(0.01);
    for (let i = 0; i < canvas.width; i++) {
      const u = i / scale,
        offset = (i + j * canvas.width) * 4;
      const val = wiggle(12) + wiggle(7);
      rgba[offset] += val;
      rgba[offset + 1] += val;
      rgba[offset + 2] += val;
      const t = Math.abs((u - 300) / 298);
      const d =
        Math.sqrt(t ** 4 + outer ** 4) +
        edge +
        wiggle(0.038) +
        Math.sin(u * 0.16 + v * 0.093) * 0.024 +
        Math.sin(u * 0.35 - v * 0.25) * 0.009;
      const opacity = Math.min(1, Math.max(0, (0.99 - d) * 2.14));
      rgba[offset + 3] *= opacity * opacity * (3 - 2 * opacity);
    }
  }
  c.putImageData(image, 0, 0);
  return canvas;
}

export function Seasons({
  season,
  weather = 'auto',
  className,
}: {
  season: Season;
  weather?: Weather;
  className?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const key = season + ':' + weather;
    if (!plate.has(key)) {
      if (plate.size >= 6) plate.delete(plate.keys().next().value!);
      plate.set(key, paintSeason(season, weather));
    }
    const ctx = el.getContext('2d')!;
    ctx.clearRect(0, 0, el.width, el.height);
    ctx.drawImage(plate.get(key)!, 0, 0);
  }, [season, weather]);
  return (
    <canvas
      ref={ref}
      width={width * scale}
      height={height * scale}
      className={className}
      role="img"
      aria-label={
        { spring: '春', summer: '夏', autumn: '秋', winter: '冬' }[season] +
        'の湖' +
        (weather === 'auto' ? '' : ' ・ ' + weatherNames[weather])
      }
    />
  );
}
