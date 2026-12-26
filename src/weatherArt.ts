import type { Light, Weather } from '../server/place.mjs';

// Both kinds of landscape are drawn on a 600 × 240 sheet. Weather has its
// own brush and seed: changing the sky must not move the shore or the houses.
export function weatherWash(
  c: CanvasRenderingContext2D,
  weather: Weather,
  seed: number,
  light: Light = 'day',
) {
  const night = light === 'night',
    evening = light === 'sunset',
    dawn = light === 'morning';
  const overcast = weather !== 'auto' && weather !== 'clear';
  const storm = weather === 'storm',
    rainy = storm || weather === 'rain';
  const snow = weather === 'snow',
    fog = weather === 'fog';
  let state = (seed ^ 0x6eb3a7d1) >>> 0;
  const rand = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  function wash(top: number, bottom: number, ...colors: string[]) {
    const paint = c.createLinearGradient(0, top, 0, bottom);
    colors.forEach((color, i) => paint.addColorStop(i / (colors.length - 1), color));
    c.fillStyle = paint;
    c.fillRect(0, 0, 600, 240);
  }
  function bloom(x: number, y: number, w: number, h: number, color: string) {
    c.save();
    c.translate(x, y);
    c.scale(w, h);
    const paint = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    paint.addColorStop(0, color);
    paint.addColorStop(1, color.slice(0, 7) + '00');
    c.fillStyle = paint;
    c.fillRect(-1, -1, 2, 2);
    c.restore();
  }
  function line(x: number, y: number, u: number, v: number, color: string, w: number) {
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(u, v);
    c.strokeStyle = color;
    c.lineWidth = w;
    c.stroke();
  }
  function lightning() {
    const x = 182 + rand() * 108;
    bloom(x, 52, 100, 51, '#fff1ffa1');
    // One branching flash disappears behind the ridge, with a diffuse violet halo.
    function fork(u: number, y: number, dx: number, span: number, w: number) {
      c.beginPath();
      c.moveTo(u, y);
      const n = Math.ceil(span / 4);
      for (let i = 1; i < n; i++)
        c.lineTo(u + (dx * i) / n + (rand() - 0.5) * 8, y + (span * i) / n + (rand() - 0.5) * 4);
      c.lineTo(u + dx, y + span);
      for (const [factor, color] of [
        [7, '#c6ccff2e'],
        [3, '#dde5ff73'],
        [1, '#fffdf6'],
      ] as const) {
        c.lineWidth = factor * w;
        c.strokeStyle = color;
        c.stroke();
      }
    }
    fork(x, 32, -32, 38, 2.15);
    fork(x - 32, 70, 16, 13, 2.0);
    fork(x - 16, 83, -33, 68, 1.7);
    fork(x - 14, 51, 32, 36, 0.94);
    fork(x + 4, 71, 6, 28, 0.7);
    fork(x - 30, 69, -34, 26, 0.82);
  }
  function sky() {
    const blue = storm ? '#3c4763' : rainy ? '#57788f' : snow ? '#799bb9' : fog ? '#adbcc3' : '#8d9fad';
    const base = storm ? '#a39cb1' : rainy ? '#becdd4' : snow ? '#e1ebf1' : fog ? '#f8edd9' : '#f1efde';
    const edge = night ? '#626c85' : evening ? '#f4b191' : dawn ? '#ffe2c2' : base;
    wash(8, 153, night ? '#111b37' : blue, night ? '#36476a' : base, edge);
    if (fog) {
      bloom(226, 62, 90, 64, night ? '#e2ebf98c' : '#fffae6fc');
      return;
    }
    // A cooler undershadow and flecks of backlit cloud. Break up the banks
    // into irregular clusters so the whole sky doesn't read as parallel lines.
    const shadow = night ? '#151931' : storm ? '#252749' : rainy ? '#324f6a' : snow ? '#6385a8' : '#72839a';
    const rim = night ? '#92a5c6' : evening ? '#ffd5bf' : storm ? '#c5badc' : rainy ? '#c0d1df' : '#fffdf5';
    const vapor = night ? '#516082' : storm ? '#535273' : rainy ? '#627f9b' : snow ? '#b8cde1' : '#c2cbd3';
    for (let i = 0; i < 48; i++)
      bloom(rand() * 600, rand() * 86, 56 + rand() * 110, 14 + rand() * 35, shadow + (rainy ? '5c' : '2c'));
    for (let i = 0; i < 9; i++) {
      const u = ((i * 167) % 600) + rand() * 48;
      const v = 28 + rand() * 62;
      const unit = 0.7 + rand() * 0.6;
      bloom(u, v - 6, 138 * unit, 28 * unit, shadow + '90');
      for (let j = -4; j <= 4; j++) {
        const h = (10 + (1 - Math.abs(j) * 0.2) * rand() * 32) * unit;
        const x = u + j * 20 * unit,
          y = v - h * 0.4;
        bloom(x, y, h * 2.3, h * 1.34, vapor + 'b3');
        for (let k = 0; k < 32; k++) {
          const r = (0.2 + rand() * 0.49) * h;
          const du = (rand() - 0.5) * h * 2;
          const dv = (rand() - 0.5) * h * 0.8;
          c.beginPath();
          c.ellipse(x + du, y + dv, r, r * 0.59, 0, 0, Math.PI * 2);
          c.fillStyle = dv < -h * 0.23 ? rim + '34' : dv > h * 0.16 ? shadow + '1d' : vapor + '3c';
          c.fill();
        }
        bloom(x, v - 2, h * 2, 7 * unit, shadow + '82');
        const l = x + (rand() - 0.5) * 80;
        line(l, v + rand() * 6, l + rand() * 37, v + rand() * 5, rim + '62', 0.3 + rand() * 1.5);
      }
    }
    if (storm) lightning();
  }
  // Ripples are painted on the water layer, under any rocks, docks and boats.
  function water(y: number) {
    if (!rainy) return;
    for (let i = 0; i < 100; i++) {
      const depth = rand(),
        x = rand() * 600,
        v = y + 4 + depth * (223 - y);
      const r = 1 + depth * (2 + rand() * 7);
      c.beginPath();
      c.ellipse(x, v, r, r * 0.21, 0, 0, Math.PI * 2);
      c.lineWidth = 0.45 + depth * 0.5;
      c.strokeStyle = '#e4f6ff9f';
      c.stroke();
      if (i % 3 === 0) line(x, v, x + 1, v - r * 0.5, '#fffdfac4', 1.1);
    }
  }
  function mist() {
    if (!fog) return;
    const color = night ? '#b8ccd9' : evening ? '#ffe9d4' : '#f9f9f0';
    // Leave the nearest banks and the first rows of trees in focus.
    wash(34, 191, color + '1f', color + 'a3', color + '5e', color + '00');
    for (let i = 0; i < 64; i++) {
      const x = rand() * 600,
        y = 93 + Math.cos(x * 0.024) * 17 + rand() * 54;
      bloom(x, y, 55 + rand() * 76, 5 + rand() * 11, color + '70');
    }
  }
  function finish() {
    if (!overcast) return;
    if (fog) {
      wash(70, 187, '#eef5ed00', night ? '#d9edf233' : '#fcfaf230', '#eef5ed00');
      for (let i = 0; i < 29; i++) {
        const x = rand() * 600;
        bloom(
          x,
          124 + Math.cos(x * 0.021) * 14 + rand() * 49,
          50 + rand() * 130,
          4 + rand() * 9,
          night ? '#b7ccd276' : '#fffff492',
        );
      }
    } else if (rainy) {
      wash(65, 216, '#203e5400', storm ? '#26335d72' : '#41698647', storm ? '#1a284e83' : '#234f6855');
      const wind = (storm ? 0.56 : 0.27) + rand() * 0.09;
      for (let i = 0; i < (storm ? 500 : 345); i++) {
        const x = rand() * 610,
          y = rand() * 233,
          d = rand() ** 3,
          len = (5 + d * 16) * (storm ? 1.5 : 1);
        const u = x - wind * len;
        if (d > 0.42) line(x + 1, y, u + 1, y + len, '#21395357', 1.5);
        line(x, y, u, y + len, d > 0.44 ? '#effbffb5' : '#e4f6ff77', d * 1.1 + 0.46);
      }
    } else if (snow) {
      wash(65, 208, '#6a8fb300', '#8bb0d33b', '#eff7ff42');
      for (let i = 0; i < 545; i++) {
        const x = rand() * 600,
          y = rand() * 232,
          d = rand() ** 4,
          r = 0.42 + d * 2.4;
        if (r > 1.75) bloom(x, y, r * 2.8, r * 2.8, '#ffffffbc');
        c.beginPath();
        c.ellipse(x, y, r * 0.85, r, 0.41, 0, 2 * Math.PI);
        c.fillStyle = d > 0.2 ? '#fffffbf2' : '#f6fcffd8';
        c.fill();
      }
    } else wash(58, 216, '#58718900', '#62749326', '#4957782e');
  }
  return { overcast, sky, water, mist, finish };
}
