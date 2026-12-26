import { memo, useEffect, useRef } from 'react';

// Small, deterministic pen-and-wash drawing. All coordinates are in paper units.
function draw(canvas: HTMLCanvasElement) {
  const c = canvas.getContext('2d')!;
  const width = 456,
    height = 156;
  canvas.width = width * 3;
  canvas.height = height * 3;
  c.scale(3, 3);
  c.lineCap = 'round';
  c.lineJoin = 'round';
  let seed = 7857;
  function rnd() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  function noise(n = 1) {
    return (rnd() * 2 - 1) * n;
  }
  type Point = [number, number];
  function line(points: Point[], color: string, size = 0.8, fill?: string) {
    c.beginPath();
    points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    if (fill) {
      c.fillStyle = fill;
      c.fill();
    }
    if (size) {
      c.strokeStyle = color;
      c.lineWidth = size;
      c.stroke();
    }
  }
  function ink(a: Point, b: Point, color: string, size = 0.7, rough = 0.35): Point[] {
    const count = Math.floor(Math.hypot(a[0] - b[0], a[1] - b[1]) / 2) + 1;
    const points: Point[] = Array.from({ length: count }, (_, i) => [
      a[0] + ((b[0] - a[0]) * i) / count,
      a[1] + ((b[1] - a[1]) * i) / count + noise(rough),
    ]);
    points.push(b);
    line(points, color, size);
    return points;
  }
  const charcoal = '#484b43';
  c.beginPath();
  c.arc(176, 47, 23.5, 0, Math.PI * 2);
  c.fillStyle = '#ed8b55';
  c.fill();
  for (let i = 0; i < 1100; i++) {
    const a = rnd() * Math.PI * 2,
      r = Math.sqrt(rnd()) * 23.4;
    c.fillStyle = rnd() > 0.5 ? '#ffe2be65' : '#c05e4225';
    c.fillRect(176 + Math.cos(a) * r, 47 + Math.sin(a) * r, rnd() * 0.75, rnd() * 0.75);
  }
  function profile(points: Point[], n = 1.2) {
    const ridge: Point[] = [];
    function split(a: Point, b: Point) {
      const dist = b[0] - a[0];
      if (dist < 1.6) {
        ridge.push(a);
        return;
      }
      const m: Point = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + noise(n * Math.sqrt(dist) * 0.6)];
      split(a, m);
      split(m, b);
    }
    for (let j = 0; j < points.length - 1; j++) split(points[j], points[j + 1]);
    ridge.push(points.at(-1)!);
    return ridge;
  }
  function mountains(points: Point[], wash: string, color: string, maxY: number) {
    const ridge = profile(points);
    line([...ridge, [points.at(-1)![0], maxY], [points[0][0], maxY]], '', 0, wash);
    line(ridge, color, 0.8);
    for (let i = 1; i < ridge.length; i++) {
      const [x, y] = ridge[i];
      if (rnd() < 0.18)
        line(
          [
            [x, y + noise(1.8)],
            [x - 8, y + noise(2) + 3],
          ],
          color,
          0.35,
        );
      if (ridge[i - 1][1] + 0.12 > y && rnd() > 0.33) continue;
      const m = (maxY - y) * (0.1 + rnd() * 0.67);
      if (m < 1) continue;
      c.globalAlpha = 0.18 + rnd() * 0.4;
      ink([x, y + 1], [x - m * 0.72, y + m], color, rnd() * 0.6 + 0.18, 0.55);
      c.globalAlpha = 1;
    }
  }
  mountains(
    [
      [8, 99],
      [45, 87],
      [72, 81],
      [92, 68],
      [107, 71],
      [127, 60],
      [170, 81],
      [210, 59],
      [223, 57],
      [242, 38],
      [257, 28],
      [282, 50],
      [287, 45],
      [339, 73],
      [372, 72],
      [437, 101],
    ],
    '#f4f3ef',
    '#a9a99e',
    101,
  );
  mountains(
    [
      [39, 101],
      [93, 91],
      [130, 79],
      [162, 72],
      [185, 80],
      [209, 83],
      [251, 64],
      [278, 69],
      [308, 51],
      [329, 62],
      [354, 69],
      [389, 84],
      [445, 102],
    ],
    '#eaece6',
    '#96998e',
    102,
  );
  for (let j = 0; j < 110; j++) {
    const x = rnd() * 399 + 27,
      y = 87 + rnd() * 14;
    ink([x, y], [x + rnd() * 36, y + noise()], '#ffffff98', rnd() * 2, 0.12);
  }
  // Ink on the far bank, and a path of light across the water.
  for (let j = 0; j < 116; j++) {
    const x = 15 + rnd() * 411,
      y = 104 + Math.pow(rnd(), 2) * 37;
    const r = 1 - Math.abs(x - 232) / 240;
    if ((y - 104) / 42 > r + 0.15) continue;
    ink(
      [x, y],
      [x + (4 + rnd() * 25) * r, y + noise(0.45)],
      rnd() < 0.5 ? '#babcb2' : '#deded7',
      rnd() * 0.7 + 0.22,
      0.18,
    );
  }
  for (let j = 0; j < 23; j++) {
    const x = 176 + noise(14),
      y = 103 + rnd() * 27;
    ink([x, y], [x + rnd() * 14, y + noise(0.45)], '#ec995e9c', 0.65, 0.18);
  }
  function fir(x: number, y: number, h: number, col: string) {
    const lean = noise(0.045);
    ink([x + h * lean, y - h], [x, y], col, h * 0.022 + 0.15, 0.2);
    const w = rnd() * 0.06 + 0.113;
    for (let i = 0; i < h * 1.1; i++) {
      const t = rnd() * 0.87,
        a = x + (1 - t) * lean * h,
        b = y - (1 - t) * h;
      const l = (0.25 + t) * w * h * (0.18 + rnd() * 0.88) * (i % 2 === 0 ? 1 : -1);
      line(
        [
          [a, b],
          [a + l * 0.42, b + Math.abs(l) * 0.35],
          [a + l * 0.65, b + Math.abs(l) * 0.68],
          [a + l, b + Math.abs(l) * 0.74 + noise(0.6)],
        ],
        col,
        0.38 + h * 0.012 * rnd(),
      );
      if (h > 28)
        line(
          [
            [a + l * 0.45, b + Math.abs(l) * 0.43],
            [a + l * 0.9, b + Math.abs(l) * 0.5 + noise(0.9)],
          ],
          col,
          0.6,
        );
    }
  }
  function bank(points: Point[], col: string, ht: number, toY: number) {
    const edge = profile(points, 0.4);
    line([...edge, [points.at(-1)![0], toY], [points[0][0], toY]], '', 0, col);
    edge.forEach(([x, y]) => {
      if (rnd() > 0.35) fir(x, y + 1, 2 + rnd() * ht, col);
    });
    ink([points[0][0] - 3, toY], [points.at(-1)![0] + 4, toY], col, 0.75);
  }
  bank(
    [
      [15, 102],
      [73, 91],
      [92, 92],
      [128, 99],
      [148, 102],
    ],
    '#979f93',
    6,
    102,
  );
  bank(
    [
      [199, 102],
      [243, 96],
      [275, 88],
      [303, 87],
      [366, 83],
      [409, 94],
      [430, 104],
    ],
    '#757f72',
    9,
    104,
  );
  bank(
    [
      [22, 106],
      [43, 102],
      [64, 99],
      [84, 101],
      [103, 106],
    ],
    '#596457',
    9,
    106,
  );
  bank(
    [
      [247, 113],
      [274, 110],
      [308, 106],
      [358, 101],
      [401, 109],
      [446, 113],
    ],
    '#50594e',
    7,
    113,
  );
  for (const [x, h] of [
    [63, 23],
    [54, 16],
    [48, 26],
    [76, 13],
    [286, 29],
    [296, 40],
    [278, 23],
    [362, 58],
    [371, 69],
    [353, 51],
    [385, 35],
    [395, 44],
    [401, 26],
    [414, 20],
    [384, 55],
    [421, 14],
    [336, 31],
  ]) {
    fir(x, x < 100 ? 104 : 110, h, charcoal);
    c.save();
    c.translate(0, x < 100 ? 106 : 115);
    c.scale(1, -0.32);
    c.globalAlpha = 0.16;
    fir(x, 0, h, charcoal);
    c.restore();
  }
  // A tiny cabin, with a terracotta roof and a lit window.
  line(
    [
      [306, 95],
      [316, 81],
      [349, 96],
      [349, 110],
      [306, 110],
      [306, 95],
    ],
    charcoal,
    1,
    '#fffaf0',
  );
  line(
    [
      [325, 95],
      [349, 95],
      [349, 110],
      [325, 110],
      [325, 95],
    ],
    charcoal,
    0.8,
    '#9a9079',
  );
  for (let i = 0; i < 6; i++) ink([326, 97 + i * 2], [348, 97 + i * 2], charcoal, 0.7);
  line(
    [
      [334, 85],
      [334, 77],
      [338, 77],
      [338, 87],
    ],
    charcoal,
    0.9,
    '#5b574c',
  );
  line(
    [
      [303, 96],
      [315, 81],
      [342, 81],
      [353, 96],
      [325, 96],
      [315, 82],
      [303, 96],
    ],
    charcoal,
    1.4,
    '#c96e42',
  );
  for (let i = 0; i < 12; i++) ink([316 + i * 2.3, 82], [325 + i * 2.3, 95], '#632f2266', 0.7);
  line(
    [
      [312, 109],
      [312, 98],
      [318, 98],
      [318, 109],
    ],
    charcoal,
    1,
    charcoal,
  );
  for (const x of [329, 339])
    line(
      [
        [x, 99],
        [x + 5, 99],
        [x + 5, 104],
        [x, 104],
        [x, 99],
      ],
      charcoal,
      0.8,
      '#ffe4a4',
    );
  for (let i = 0; i < 6; i++) fir(296 + rnd() * 64, 112, rnd() * 5 + 3, charcoal);
  for (let i = 0; i < 92; i++) {
    const x = 264 + rnd() * 158,
      y = 114 + Math.pow(rnd(), 2) * 19;
    ink(
      [x, y],
      [x + 2 + rnd() * 14, y + noise(0.4)],
      y < 118 ? '#565b50af' : '#85887f77',
      0.24 + rnd() * 0.78,
      0.2,
    );
  }
  for (const [x, y, w] of [
    [70, 52, 4.1],
    [85, 40, 6],
    [108, 46, 4.7],
    [211, 23, 3.6],
    [221, 17, 2.5],
  ]) {
    c.beginPath();
    c.moveTo(x - w, y - w * 0.36);
    c.quadraticCurveTo(x - 1, y - w * 0.42, x, y + w * 0.28);
    c.quadraticCurveTo(x + w * 0.4, y - w * 0.25, x + w, y - w * 0.45);
    c.strokeStyle = charcoal;
    c.lineWidth = w * 0.22;
    c.stroke();
  }
  const fade = c.createLinearGradient(0, 0, width, 0);
  fade.addColorStop(0, 'transparent');
  fade.addColorStop(0.1, 'black');
  fade.addColorStop(0.9, 'black');
  fade.addColorStop(1, 'transparent');
  c.globalCompositeOperation = 'destination-in';
  c.fillStyle = fade;
  c.fillRect(0, 0, width, height);
}

export const Landscape = memo(function Landscape() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (ref.current) draw(ref.current);
  }, []);
  return <canvas className="landscape" ref={ref} aria-hidden="true" />;
});
