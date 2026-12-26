import type { Brush, Point } from './brush';

// Land is painted from the horizon towards the viewer. Sample the same contours
// for the washes, their highlights and the objects that stand on them.
export function paintInland(b: Brush) {
  const {
    c,
    p,
    scene,
    country,
    region,
    biome,
    relief,
    phase,
    layout,
    month,
    snowy,
    night,
    edge,
    soil,
    deep,
    snow,
    green,
    eaves,
    warm,
    anchor,
    sun,
    between,
    drift,
    pick,
    random,
    layer,
    grad,
    ellipse,
    box,
    stroke,
    shape,
    jagged,
    tree,
    fir,
    foliage,
    house,
    palm,
    glow,
    pavilion,
  } = b;
  const japan = country === 'JP';
  const tropics = biome === 'tropical';
  const winter = phase === 'winter';
  const harvest = phase === 'autumn' || phase === 'dry';
  const light = snowy ? snow : edge;
  const hedge = snowy ? p.leaf : green;
  const straw = snowy ? '#d5e4ea' : harvest ? '#e6aa56' : tropics ? '#bdd476' : '#dfc874';
  const shadow = snowy ? '#6b8ba4' : deep;
  const center = [anchor, 285, anchor - 48, 228][layout];

  function scatter(y: number, bottom: number, colors: string[], count: number, length: number) {
    for (let i = 0; i < count; i++) {
      const x = random() * 600,
        v = between(y, bottom),
        w = between(0.8, length);
      ellipse(x, v, w, pick(colors), between(0.17, 1.45), drift(0.09));
    }
  }

  function bank(y: number, slope: number, height: number, top: string, foot: string) {
    const angle = drift(3),
      period = between(64, 122);
    const level = (x: number) => y + (x - 300) * slope + height * Math.sin(x / period + angle);
    const line: Point[] = [];
    for (let x = 0; x <= 600; x += 5) line.push([x, level(x) + drift(0.37)]);
    c.save();
    shape([...line, [600, 242], [0, 242]], grad(y - height, y + 32, top, foot));
    c.clip();
    scatter(y - height - 8, y + 42, [light + '35', foot + '4b', shadow + '1e'], 180, 12);
    for (const [x, v] of line) {
      if (random() < 0.43) stroke(x, v, x + 7, v + 0.25, light + '78', between(0.4, 1.1));
    }
    c.restore();
  }

  function meadow() {
    bank(130, drift(0.024), 4, snowy ? '#eef4f3' : p.far, straw);
    bank(148, drift(0.022), 7, snowy ? snow : soil, snowy ? '#b4cbd9' : p.near);
    bank(171, drift(0.045), 6, snowy ? '#c6d8e5' : p.near, soil);
    bank(199, drift(0.033), 8, snowy ? snow : soil, snowy ? '#cee0e4' : shadow);
  }

  function tuft(x: number, y: number, h: number, hue: string) {
    ellipse(x + 1, y, h * 0.86, shadow + '44', h * 0.17);
    for (let i = 0; i < 12; i++) {
      const dx = drift(h * 0.9);
      stroke(
        x + dx * 0.2,
        y,
        x + dx,
        y - between(0.2, 1) * h,
        pick([hue, hue, light + 'ab', shadow + 'af']),
        h * 0.097,
      );
    }
  }
  function copse(x: number, y: number, h: number, pine = false) {
    ellipse(x + h * 0.16, y, h * 0.54, shadow + '57', h * 0.031, -0.038);
    if (pine) fir(x, y, h);
    else tree(x, y, h);
  }

  function hedgeRow(x0: number, x1: number, y: number, size: number) {
    for (let x = x0; x < x1; x += between(5, 14)) {
      const v = y + drift(3),
        r = size * between(0.51, 1.12);
      ellipse(x, v + 1, r, shadow + '66', 1.8);
      foliage(x, v - r * 0.47, r, hedge, 0.62);
    }
  }

  // Separate the two banks in depth. Horizontal ripples stay inside the water,
  // even at the narrowest bends.
  function trail(
    start: number,
    end: number,
    amplitude: number,
    breadth: number,
    stream: boolean,
    bridge = false,
  ) {
    const turns = layout % 2 === 0 ? 2.4 : 3.1;
    const left: Point[] = [],
      right: Point[] = [];
    for (let i = 0; i <= 100; i++) {
      const t = i / 100,
        y = 145 + 96 * t;
      const x = start + (end - start) * t + amplitude * Math.sin(t * turns * Math.PI) * Math.sin(Math.PI * t);
      const w = 1.5 + breadth * t ** 1.43;
      left.push([x - w + drift(1.4), y]);
      right.push([x + w + drift(1.4), y]);
    }
    const hue = stream
      ? grad(145, 233, edge, p.water, p.far)
      : grad(145, 225, light, snowy ? '#9fb7ce' : '#c09268', snowy ? '#ebf1ef' : '#edcca1');
    shape([...left, ...right.slice().reverse()], hue);
    for (const bank of [left, right]) {
      shape(bank, '', shadow + '9a', 1.09);
      for (let i = 4; i < 95; i += 4) {
        const [x, y] = bank[i];
        if (stream) {
          ellipse(x, y, i * between(0.02, 0.063), pick([shadow, p.near, p.far]), i * 0.017);
          stroke(x - 2, y + 1, x + 3, y + 1, snow + 'bc');
        } else if (i > 27) tuft(x, y, between(0.9, 5.3), straw);
      }
    }
    for (let i = 1; i < 96; i++) {
      const [x, y] = left[i],
        w = right[i][0] - x;
      if (w < 3) continue;
      const u = x + w * between(0.02, 0.67);
      stroke(
        u,
        y,
        u + w * between(0.02, 0.32),
        y + drift(0.6),
        pick([light + 'ac', snow + '73', shadow + '37']),
        between(0.22, 1.3),
      );
    }
    if (bridge) {
      // Measure the span on the rendered stream. Both posts need dry ground
      // even where the bend crosses the bridge at a shallow angle.
      const slice = [19, 20, 21, 22, 23, 24, 25];
      const a = Math.floor(Math.min(...slice.map((i) => left[i][0]))) - 13;
      const u = Math.ceil(Math.max(...slice.map((i) => right[i][0]))) + 13;
      const y = left[22][1];
      stroke(a - 6, y, u + 6, y, deep, 4.5);
      stroke(a - 6, y - 2, u + 6, y - 2, snowy ? snow : '#d1ad75', 1.4);
      for (const x of [a, u]) {
        stroke(x, y + 4, x, y - 12, deep, 2);
        ellipse(x, y + 4, 4, shadow + '74', 1.4);
      }
      for (let i = 1; i < 6; i++) {
        const x = a + ((u - a) * i) / 6;
        stroke(x, y - 11, x, y - 2, deep, 1.12);
      }
      stroke(a - 1, y - 11, u + 1, y - 11, deep, 1.7);
      stroke(a - 1, y - 12, u + 1, y - 12, light, 0.8);
    }
  }

  function rockTower(x: number, y: number, h: number, span: number) {
    // Wind-eroded sandstone. Light rims, stepped ledges and vertical fractures.
    const points: Point[] = [
      [x - span * 1.8, y],
      [x - span * 0.8, y - h * 0.34],
      [x - span * 0.72, y - h * 0.86],
      [x - span * 0.43, y - h * 0.9],
      [x - span * 0.38, y - h],
      [x + span * 0.6, y - h * 0.97],
      [x + span * 0.62, y - h * 0.65],
      [x + span * 0.81, y - h * 0.63],
      [x + span * 0.88, y - h * 0.33],
      [x + span * 1.65, y],
    ];
    c.save();
    shape(jagged(points, 0.65), grad(y - h, y, '#a05546', '#cd7141', '#e1a061'));
    c.clip();
    for (let i = 0; i < 60; i++) {
      const a = x + drift(span),
        j = between(0.1, 1) * h;
      stroke(
        a,
        y - h,
        a + drift(3),
        y - h + j,
        pick(['#ffd58e88', '#793e4055', '#7f353752']),
        between(0.3, 2.2),
      );
    }
    for (let i = 0; i < 10; i++) {
      const v = y - random() * h;
      stroke(x - span, v, x + span, v + 2, '#7432346e', between(0.5, 1.8));
    }
    shape(
      [
        [x + span * 0.16, y - h - 1],
        [x + span * 2, y - h - 1],
        [x + span * 2, y],
        [x + span * 0.72, y],
        [x + span * 0.26, y - h * 0.33],
      ],
      '#65333d73',
    );
    c.restore();
  }

  function desert() {
    const seaside = japan && region === '31';
    const southwest = country === 'US' || country === 'MX';
    const andes = country === 'CL' || country === 'PE' || country === 'BO' || country === 'AR';
    const inlandAsia = ['MN', 'CN', 'KZ', 'UZ', 'TM'].includes(country);
    const red = country === 'AU' || country === 'NA';
    const frost = snowy && (seaside || inlandAsia);
    const sunlit = frost
      ? '#edf0ef'
      : seaside
        ? '#efd3a2'
        : red
          ? '#e78b4a'
          : southwest
            ? '#eaaf7a'
            : andes
              ? '#e3b69a'
              : '#ffd18a';
    const shade = frost
      ? '#92acbe'
      : seaside
        ? '#b58359'
        : red
          ? '#974337'
          : southwest
            ? '#ac5b43'
            : andes
              ? '#956559'
              : '#bd6841';
    if (seaside) {
      box(0, 115, 600, 63, grad(115, 168, '#5187a1', '#5dabbb', '#fdf7db'));
      scatter(115, 150, ['#fbfdff88', '#bad8dc68', '#21496339'], 113, 17);
      shape(
        jagged(
          [
            [394, 125],
            [501, 105],
            [552, 97],
            [600, 92],
            [600, 133],
          ],
          0.7,
        ),
        grad(97, 133, p.near, p.far),
      );
    } else if (southwest || country === 'JO') {
      rockTower(center, 145, between(50, 80), between(24, 51));
      rockTower(center + 72, 145, between(33, 62), between(8, 26));
      rockTower(112, 146, between(23, 42), 39);
    } else if (andes || inlandAsia) {
      b.peak(center, 148, 115, between(56, 83), winter || andes);
      box(0, 136, 600, 29, grad(136, 165, '#bd8c7f', '#fde7cf'));
      scatter(136, 166, ['#fffae499', '#9d757db5'], 104, 22);
    } else if (country === 'AU') {
      shape(
        jagged(
          [
            [center - 145, 148],
            [center - 107, 112],
            [center - 62, 105],
            [center + 45, 103],
            [center + 93, 110],
            [center + 121, 143],
          ],
          0.6,
        ),
        grad(103, 146, '#9a4842', '#cc7151'),
      );
      for (let i = 0; i < 44; i++) {
        const x = center + drift(85);
        stroke(x, 111 + drift(4), x + drift(5), 135, '#8d403774', between(0.5, 3.1));
      }
    }
    const level = andes ? 154 : seaside ? 143 : 136;
    bank(level, 0.004, 3, sunlit, shade);
    for (let i = 0; i < 3; i++) {
      const x =
        [anchor + (i % 2 ? -180 : 0), 158 + i * 122, 422 - i * 114, i === 1 ? 438 : 206][layout] + drift(29);
      const y = level + 10 + 22 * i,
        rise = (andes || southwest ? 0.46 : 1) * between(14, 30);
      const line: Point[] = [];
      for (let u = 0; u <= 600; u += 3) {
        const dx = (u - x) / (u < x ? 195 : 84);
        line.push([u, y - Math.exp(-dx * dx) * rise + Math.sin(u / 70 + i) * 2 + drift(0.29)]);
      }
      c.save();
      shape([...line, [600, 241], [0, 241]], grad(y - rise, y + 17, light, sunlit, shade));
      c.clip();
      const crest = y - rise + Math.sin(x / 70 + i) * 2;
      c.beginPath();
      c.moveTo(x, crest);
      c.bezierCurveTo(x + 16, crest + 11, x + 12, y - 3, x + 98, y + 15);
      c.lineTo(600, y + 20);
      c.lineTo(600, crest - 10);
      c.closePath();
      c.fillStyle = grad(crest, y + 18, shade, shade + '9d', sunlit + '6a');
      c.fill();
      scatter(crest, y + 35, [sunlit + '5c', light + '36', shade + '40'], 230, 7);
      c.restore();
      shape(line, '', snow + '9d', 0.76);
    }
    for (let i = 0; i < 290; i++) {
      const x = between(56, 544),
        y = between(188, 230),
        width = between(2, 28);
      stroke(
        x,
        y,
        x + width,
        y + width * (0.028 + 0.06 * Math.sin(x * 0.02)),
        pick([shade + '4a', light + '87']),
        between(0.4, 1.1),
      );
    }
    if (country === 'EG' && (!region || region === 'GZ') && layout !== 3) {
      for (const [x, y, w] of [
        [441, 146, 53],
        [338, 154, 85],
        [213, 163, 54],
      ]) {
        const top = y - w * 0.87;
        shape(
          [
            [x - w, y],
            [x, top],
            [x + w, y],
          ],
          '#dda255',
          '#a06a44',
          0.75,
        );
        shape(
          [
            [x - w, y],
            [x, top],
            [x - w * 0.18, y],
          ],
          '#ffe0a1',
        );
        shape(
          [
            [x + w * 0.4, y],
            [x, top],
            [x + w, y],
          ],
          '#9c5d36',
        );
        for (let i = 1; i < 20; i++) {
          const t = i / 20;
          stroke(x - w * t, top + (y - top) * t, x + w * t, top + (y - top) * t, '#764c3136', 0.75);
        }
        ellipse(x, y, w * 1.08, '#99613b63', 1.8);
      }
      layer(51);
      bank(181, 0.02, 6, sunlit, shade);
    } else if (['BH', 'QA', 'KW', 'AE', 'OM'].includes(country) && !region && layout % 2 === 0) {
      // Dunes continuing down to the Gulf.

      const shore: Point[] = [];
      for (let i = 0; i <= 60; i++) shore.push([i * 10, 166 + Math.sin(i * 0.12) * 11 + drift(0.8)]);
      shape([...shore, [600, 247], [0, 244]], grad(152, 222, '#75bbba', '#287886'));
      shape(shore, '', '#fff7e3', 2.1);
      for (let i = 0; i < 188; i++) {
        const u = between(42, 534),
          v = between(182, 215);
        stroke(u, v, u + between(2, 15), v, '#f3ffff88', 0.94);
      }
      b.sail(325, 194, 1.03);
    } else if (['MA', 'DZ', 'TN', 'SA', 'YE', 'IQ', 'IR', 'SY', 'LY'].includes(country) && layout !== 2) {
      // Earthen dwellings on a ridge, alternating sunlit and shadow walls.
      for (let i = 0; i < 11; i++) {
        const x = anchor + drift(41),
          y = 148 + i * 1.3,
          w = between(13, 21);
        const h = between(14, 31);
        box(x, y - h, w, h, '#c37b52');
        box(x + w * 0.66, y - h, w * 0.34, h, '#874f40');
        stroke(x - 1, y - h, x + w + 1, y - h, '#ffce90', 1.8);
        for (let k = 0; k < 3; k++) box(x + k * w * 0.4, y - h - 3, w * 0.19, 4, '#ae6346');
        box(x + 3, y - h + 5, 3, 4, warm);
      }
      for (let i = 0; i < 3; i++) palm(anchor - 45 + drift(13), 165, between(25, 49));
    } else if (southwest && (region === 'AZ' || region === 'SON') && layout !== 1) {
      for (const [x, h] of [
        [center, 52],
        [center - 37, 27],
        [173, 21],
      ]) {
        const y = 184 + drift(6);
        ellipse(x + 13, y, 18, '#702f313f', 2);
        stroke(x, y, x, y - h, '#406457', 0.11 * h);
        for (const side of [-1, 1]) {
          const v = y - h * (0.3 + drift(0.06));
          stroke(x, v, x + side * 0.16 * h, v - 3, '#405749', h * 0.082);
          stroke(
            x + side * 0.16 * h,
            v - 3,
            x + side * 0.16 * h,
            v - h * between(0.22, 0.42),
            '#405749',
            h * 0.082,
          );
        }
        stroke(x - h * 0.035, y, x - h * 0.035, y - h, '#adb374', h * 0.033);
      }
    } else if (seaside) {
      for (let i = 0; i < 30; i++) {
        const t = i / 29,
          x = center + (310 - center) * t + Math.sin(t * 5) * 24;
        ellipse(
          x + (i % 2 ? 1 : -1) * (1 + t * 3),
          163 + 54 * t,
          0.48 + t * 1.4,
          shade + 'ac',
          0.47 + t * 0.7,
        );
      }
    }
    for (let i = 0; i < (red || southwest ? 42 : 10); i++) {
      const x = between(83, 517),
        y = between(159, 210);
      if (andes || inlandAsia) ellipse(x, y, between(2, 9), shade, between(0.6, 2.8));
      else tuft(x, y, between(2, 9), seaside ? '#aea14b' : '#8e753d');
    }
  }

  function giraffe(x: number, y: number, s: number) {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    ellipse(2, 0, 18, shadow + '62', 1.2);
    shape(
      [
        [-10, -22],
        [-9, -27],
        [5, -30],
        [15, -57],
        [18, -57],
        [12, -25],
        [8, -20],
        [2, -19],
        [-8, -18],
      ],
      deep,
    );
    ellipse(19, -56, 5, deep, 2.3, 0.41);
    for (const side of [-1, 1]) {
      stroke(17 + side, -56, 17 + side * 1.8, -61, deep, 1);
      ellipse(17 + side * 1.8, -61, 0.78, deep);
      ellipse(15, -57, 3, deep, 1, 0.38);
      for (const root of [-7, 7]) {
        const foot = root + side * 4,
          knee = root + side * 2 + (root < 0 ? -2 : 1);
        stroke(root + side * 1.3, -21, knee, -11, deep, 2.3);
        stroke(knee, -11, foot, 0, deep, 1.45);
      }
    }
    stroke(-9, -24, -16, -12, deep, 1);
    ellipse(-16, -11, 1.3, deep, 2.9);
    c.restore();
  }

  function prairie() {
    const steppe = ['MN', 'KZ', 'CN', 'UZ', 'KG'].includes(country);
    const africa = ['KE', 'TZ', 'UG', 'BW', 'NA', 'ZA', 'ZW', 'ZM', 'NE', 'SS', 'RW'].includes(country);
    const acacia = africa || ['NG', 'BF', 'AO', 'SZ', 'ET', 'TD', 'SN', 'ER'].includes(country);
    const golden = harvest || winter || (acacia && phase !== 'wet');
    const earth = snowy ? snow : golden ? '#db9d49' : tropics ? '#a5ba50' : '#a1ae66';
    bank(137, drift(0.012), 3, snowy ? snow : straw, earth);
    bank(159, drift(0.015), 5, earth, snowy ? '#bfcedc' : golden ? '#a36536' : p.near);
    bank(188, drift(0.03), 7, snowy ? snow : straw, earth);
    if (layout === 1 || layout === 3) {
      const x = layout === 1 ? 350 : 211;
      ellipse(x, 178, 147, shadow + '92', 5);
      ellipse(x, 179, 145, grad(175, 185, p.water, edge), 4.5);
      for (let i = 0; i < 57; i++) ellipse(x + drift(97), 179 + drift(3), between(2, 12), snow + '8a', 0.4);
    }
    for (let i = 0; i < 70; i++) {
      const x = between(42, 565),
        y = between(152, 216);
      if ((layout === 1 || layout === 3) && y > 172 && y < 185) continue;
      tuft(x, y, between(1.2, 7.3), earth);
    }
    if (steppe) {
      if (country === 'MN' || (country === 'CN' && region === 'NM')) {
        for (let i = 0; i < 3; i++) {
          const x = center - 75 + i * 68 + drift(12),
            y = 152 + i * 9,
            s = 0.56 + i * 0.25;
          c.save();
          c.translate(x, y);
          c.scale(s, s);
          ellipse(6, 0, 37, shadow + '67', 3);
          shape(
            [
              [-28, 0],
              [-28, -17],
              [-8, -28],
              [8, -28],
              [28, -17],
              [28, 0],
            ],
            snow,
            '#806457',
          );
          box(7, -32, 2, 9, deep);
          stroke(-28, -16, 28, -16, '#845244', 1.8);
          box(-4, -13, 8, 13, '#964a33');
          for (let j = -2; j < 3; j++) stroke(j * 11, -17, j * 4, -27, '#a19e93');
          c.restore();
        }
      } else hedgeRow(349, 478, 153, 8);
    } else if (acacia) {
      for (let i = 0; i < 6; i++) tree(between(67, 498), 149 + drift(3), between(12, 29), true);
      tree(anchor, 167, between(65, 94), true);
      if (layout === 2) tree(141, 157, 54, true);
      if (africa && layout !== 1) {
        giraffe(216, 173, 0.96);
        giraffe(253, 174, 0.67);
      }
    } else {
      for (let i = 0; i < 4; i++) copse(center + drift(47), 163 + drift(4), between(23, 72));
      if (layout === 0 || layout === 2) house(203, 158, 0.76);
      if (layout === 0 || layout === 2) fence(100, 184, 401, 164);
    }
    for (let i = 0; i < 515; i++) {
      const x = between(53, 540),
        y = between(186, 224),
        h = (between(1, 14) * (y - 175)) / 50;
      stroke(x, y, x + drift(4) + 2, y - h, pick([shadow + '5c', light + 'b0', straw]), between(0.3, 1.3));
    }
  }

  function fence(x: number, y: number, u: number, v: number) {
    const amount = Math.ceil(Math.hypot(x - u, y - v) / 21);
    const at = (t: number): Point => [x + (u - x) * t, y + (v - y) * t];
    for (let i = 0; i <= amount; i++) {
      const t = i / amount,
        [a, b] = at(t),
        h = between(13, 18) * (1 - 0.59 * t);
      stroke(a, b, a + drift(0.8), b - h, deep, 2.3 - t);
      stroke(a - 0.5, b - 1, a - 0.5, b - h, light + 'b9', 0.64);
    }
    for (const h of [6, 12]) stroke(x, y - h, u, v - h * 0.4, deep, 0.9);
  }

  function windmill(x: number, y: number) {
    c.save();
    c.translate(x, y);
    ellipse(14, 1, 48, deep + '62', 3);
    shape(
      [
        [-18, 0],
        [-11, -59],
        [11, -59],
        [18, 0],
      ],
      '#e9ca9d',
      deep,
    );
    shape(
      [
        [9, 0],
        [5, -59],
        [11, -59],
        [18, 0],
      ],
      '#965b3a',
    );
    shape(
      [
        [-15, -56],
        [-10, -67],
        [0, -73],
        [10, -67],
        [15, -56],
      ],
      snowy ? snow : '#804831',
      deep,
    );
    for (let i = 1; i < 5; i++) stroke(-9, -12 * i, 10, -12 * i, '#78433890', 0.7);
    box(-4, -13, 8, 13, deep);
    for (const y of [-43, -29]) box(-3, y, 5, 7, warm);
    c.translate(0, -60);
    c.rotate(between(0.24, 1.26));
    for (let i = 0; i < 4; i++) {
      c.rotate(Math.PI / 2);
      box(12, -8, 37, 8, '#fff4dfda');
      stroke(12, -8, 49, -8, deep, 1);
      stroke(0, 0, 50, 0, deep, 2.35);
      for (let j = 12; j < 50; j += 4) stroke(j, -8, j, 0, deep, 0.65);
    }
    ellipse(0, 0, 4, deep);
    ellipse(0, 0, 2, '#c36b3a');
    c.restore();
  }

  function barn(x: number, y: number) {
    const roof = snowy ? snow : '#4e5760';
    ellipse(x + 7, y, 62, shadow + '62', 3.2);
    c.save();
    c.translate(x, y);
    box(-44, -36, 82, 36, '#a64532');
    box(-1, -36, 39, 36, '#792f25');
    shape(
      [
        [-44, -36],
        [-36, -49],
        [-23, -57],
        [-9, -48],
        [-1, -36],
      ],
      '#a64532',
    );
    shape(
      [
        [-23, -57],
        [18, -57],
        [31, -48],
        [41, -35],
        [0, -35],
        [-8, -48],
      ],
      roof,
      deep,
    );
    shape(
      [
        [-47, -35],
        [-37, -50],
        [-23, -58],
        [-8, -49],
        [1, -35],
      ],
      '',
      '#fff7d4',
      2,
    );
    for (let i = -41; i <= 37; i += 4) stroke(i, -33, i, 0, '#f8cf9b63', 0.6);
    box(-33, -22, 20, 22, '#763831');
    box(-28, -42, 10, 9, warm);
    for (const x of [-34, -13]) {
      stroke(x, 0, x, -22, '#fff5d6', 1.45);
      stroke(x, 0, -47 - x, -22, '#fff5d6', 1.45);
    }
    stroke(-34, -22, -13, -22, '#fff5d6', 1.55);
    for (let i = 0; i < 3; i++) box(6 + i * 11, -27, 6, 9, warm);
    c.restore();
  }

  function fields() {
    const hokkaido = japan && region === '01';
    const rice =
      !hokkaido && (eaves || ['VN', 'KH', 'IN', 'ID', 'PH', 'TH', 'BD', 'LK', 'MM', 'LA'].includes(country));
    const tulips = country === 'NL' && phase === 'spring' && month === 4;
    const furrows = hokkaido || tulips || layout === 2;
    const flooded = rice && !snowy && (phase === 'wet' || (phase === 'spring' && (!japan || month >= 4)));
    const blossoms = hokkaido && phase === 'summer' && month === 7;
    const bales =
      !rice && !tulips && !blossoms && !tropics && !snowy && (phase === 'summer' || harvest) && layout !== 2;
    const colors = snowy
      ? ['#f6f7ed', '#c0d6e2', '#fbfcf5', '#e4eced']
      : flooded
        ? ['#aac8b7', '#a0c5c9', '#cdd9bb', '#e6dcc1']
        : harvest
          ? ['#bd8036', '#e6bf51', '#c79959', '#edd493']
          : tulips
            ? ['#edc739', '#dc434d', '#88649f', '#f09a7b']
            : blossoms
              ? ['#7e729c', '#d8c653', '#839e43', '#a693cc']
              : winter
                ? ['#c8b792', '#a28b60', '#99a16a', '#ad9154']
                : ['#a6b84d', '#77993e', '#daca60', '#adc851'];
    const terraces = (japan && region === '15') || (rice && relief !== 'flat' && !japan);
    const rolling = terraces ? 9 : rice || country === 'NL' ? 2.8 : hokkaido ? 13 : 8;
    const vp = between(156, 448),
      slope = drift(0.026);
    const perspective = (x: number, t: number): Point => [
      vp + (x - vp) * (0.46 + 1.06 * t),
      136 +
        110 * t ** 1.48 +
        (x - 300) * slope +
        rolling * Math.sin(x / (terraces ? 83 : 108) + t * 3.8 + layout),
    ];
    box(0, 154, 600, 89, grad(154, 205, colors[0], colors[2]));
    const lines = [-1020, -715, -517, -290, -103, 7, 156, 287, 469, 582, 733, 921, 1222];
    for (let r = 0; r < 6; r++) {
      const t = r / 6,
        next = (r + 1) / 6;
      for (let j = 0; j < lines.length - 1; j++) {
        const x = lines[j],
          w = lines[j + 1] - x,
          field: Point[] = [];
        for (let k = 0; k <= 15; k++) field.push(perspective(x + (w * k) / 15, t));
        for (let k = 15; k >= 0; k--) field.push(perspective(x + (w * k) / 15, next));
        if (field.every(([u]) => u < 0) || field.every(([u]) => u > 600)) continue;
        const pigment = colors[(r + j * 3 + layout) % colors.length];
        c.save();
        shape(field, pigment, snowy ? '#809caf' : rice ? '#655f32' : '#80672a', 0.5 + r * 0.24);
        c.clip();
        if (furrows && !snowy) {
          const count = tulips ? 14 : blossoms ? 25 : 9;
          for (let i = 0; i < count; i++) {
            const u = x + (i * w) / count;
            const [a, d] = perspective(u, t),
              [v, z] = perspective(u, next);
            stroke(a, d, v, z, shadow + '54', between(0.47, 1.7) * (0.55 + r * 0.2));
          }
        }
        for (let i = 0; i < 86; i++) {
          const [a, d] = perspective(x + w * random(), between(t, next));
          const color = pick([deep + '2c', edge + '74', pigment, snow + '61']);
          if (flooded) {
            stroke(a, d, a + between(2, 15), d, color, 0.8);
            if (i % 4 === 0) stroke(a, d, a + 0.6, d - 2, '#446a3f', 0.7);
          } else ellipse(a, d, between(0.29, 3), color, between(0.21, 1.18));
        }
        c.restore();
        if (terraces) shape(field.slice(0, 16), '', snowy ? '#89a3b9' : '#635e39', 1 + r * 0.74);
        shape(field.slice(0, 16), '', snowy ? snow : '#ffe19b9c', 0.69 + r * 0.08);
      }
    }
    layer(35);
    for (let i = 0; i < 14; i++) {
      const x = between(38, 554);
      if (Math.abs(x - center) > 48) foliage(x, 137 + drift(3), between(7, 16), hedge, 0.77);
    }
    if (hokkaido) {
      const windbreak = layout === 3 ? 329 : 128;
      const count = [7, 1, 11, 6][layout];
      for (let i = 0; i < count; i++) {
        const x = windbreak + i * 13,
          y = 143 + Math.sin(i * 0.73) * 4;
        if (layout === 1) copse(281, 152, 68);
        else if (layout === 2) fir(x, y, between(39, 62), p.near);
        else {
          stroke(x, y, x, y - 34, deep, 1.6);
          foliage(x, y - 29, 7.3, hedge, between(2.4, 3.3));
        }
      }
      if (layout !== 1) {
        c.save();
        c.translate(layout === 3 ? 218 : anchor, 149);
        c.scale(0.68, 0.68);
        if (layout === 0 || layout === 3) {
          ellipse(36, -64, 16, snowy ? snow : '#833b2c', 10);
          box(20, -64, 32, 64, '#f3e7d2');
          box(42, -64, 10, 64, '#997665');
          for (let v = -62; v < 0; v += 7) stroke(20, v, 52, v, '#534d4b96', 0.74);
        }
        barn(0, 0);
        c.restore();
      }
    } else if (country === 'NL') {
      hedgeRow(161, 310, 148, 10);
      windmill(center, 158);
      if (layout === 1 || layout === 3) windmill(454, 146);
    } else if (['CA', 'US'].includes(country)) {
      barn(center, 159);
      if (layout !== 1 && !bales) fence(170, 185, 330, 165);
    } else {
      for (let i = 0; i < 4; i++) house(center - 61 + i * 36 + drift(8), 145 + drift(5), between(0.43, 0.86));
      for (let i = 0; i < 3; i++) {
        const x = center - 83 + i * 14 + drift(7);
        if (tropics) palm(x, 153, between(39, 61));
        else copse(x, 155, between(35, 61), biome === 'boreal');
      }
    }
    if (rice && japan) {
      // Farm road leading to a thin row of utility poles between the paddies.
      const side = center > 290 ? -1 : 1;
      const path: Point[] = [];
      for (let i = 0; i <= 47; i++) {
        const t = i / 47;
        path.push([center + side * (28 + 113 * t + Math.sin(t * 7) * 24), 147 + 92 * t]);
      }
      shape(
        [...path, ...path.map(([x, y], i): Point => [x + (2 + i * 0.34) * side, y]).reverse()],
        snowy ? '#a2bfd2' : '#ceba79',
        shadow,
        0.8,
      );
      let prev: Point | null = null;
      for (const i of [0, 6, 17, 34]) {
        const [x, y] = path[i],
          h = 17 + i * 1.34;
        stroke(x, y, x, y - h, deep, 0.77 + i * 0.047);
        stroke(x - h * 0.1, y - h + 3, x + h * 0.1, y - h + 3, deep, 1);
        const top: Point = [x, y - h + 3];
        if (prev) {
          c.beginPath();
          c.moveTo(prev[0], prev[1]);
          c.quadraticCurveTo((prev[0] + x) / 2, (prev[1] + top[1]) / 2 + 6, x, top[1]);
          c.lineWidth = 0.65;
          c.strokeStyle = deep;
          c.stroke();
        }
        prev = top;
      }
    } else if (bales) {
      for (const [x, y, r] of [
        [226, 172, 5],
        [300, 187, 10],
        [376, 180, 7],
        [420, 195, 12],
      ]) {
        ellipse(x + r * 0.24, y, r * 1.8, shadow + '58', r * 0.24);
        box(x - r * 0.8, y - r * 2, r * 1.2, r * 2, '#bd813c');
        ellipse(x - r * 0.8, y - r, r * 0.63, '#d8a34e', r);
        ellipse(x + r * 0.4, y - r, r * 0.65, '#9c662f', r);
        for (let i = 1; i < 6; i++)
          ellipse(
            x + r * 0.4,
            y - r,
            r * 0.6 * (1 - i / 6),
            i % 2 ? '#d19d52' : '#ba7d3d',
            r * 0.95 * (1 - i / 6),
          );
        stroke(x - r, y - r * 1.92, x + r * 0.41, y - r * 1.92, edge, 1.4);
      }
    }
  }

  function stoneWall(y: number) {
    box(0, y, 600, 14, grad(y, y + 14, '#a6a099', '#665e55'));
    for (let j = 0; j < 3; j++) {
      for (let x = -9; x < 600;) {
        const w = between(8, 16),
          v = y + j * 4.4;
        shape(
          [
            [x, v + 1],
            [x + w - 3, v],
            [x + w - 1, v + 4],
            [x + 1, v + 4],
          ],
          pick(['#9c9080', '#67655d', '#857869', '#a3937c']),
        );
        x += w;
      }
    }
    stroke(0, y, 600, y, snowy ? snow : '#d8cab1', 1.5);
  }

  function village() {
    const kyoto = japan && region === '26';
    const canal = japan && region === '33';
    const mediterranean = ['IT', 'GR', 'ES', 'PT', 'SM', 'HR', 'MT', 'CY'].includes(country);
    const clock = ['DE', 'AT', 'CH', 'BE', 'GB', 'LU', 'NL', 'FR', 'CZ', 'LI', 'SK'].includes(country);
    meadow();
    for (let i = 0; i < 14; i++) {
      const x = between(32, 558),
        h = between(12, 51);
      if (mediterranean) {
        stroke(x, 140, x, 140 - h, deep, 1.6);
        foliage(x, 138 - h * 0.6, 5, green, h / 9);
      } else copse(x, 146, h, biome === 'boreal');
    }
    // Keep the street plan independent of winter branches and flower density.
    layer(37);
    if (kyoto) {
      c.save();
      c.translate(center, 144);
      c.scale(0.78, 0.78);
      pavilion(0, 0);
      c.restore();
    } else if (clock && layout !== 2) {
      const y = between(82, 91);
      box(center - 10, y, 20, 158 - y, '#f0d398');
      box(center + 6, y, 5, 158 - y, '#aa7b56');
      shape(
        [
          [center - 14, y],
          [center, y - 31],
          [center + 14, y],
        ],
        snowy ? snow : '#535667',
        deep,
      );
      ellipse(center - 2, y + 10, 6.2, '#fff8d9');
      stroke(center - 2, y + 10, center - 2, y + 6, deep, 1.38);
      stroke(center - 2, y + 10, center + 1, y + 12, deep, 1.38);
    }
    const square = 316 + drift(37);
    if (!canal) trail(square, square + drift(74), 35, 65, false);
    for (let row = 0; row < 3; row++) {
      for (let i = 0; i < 10; i++) {
        const x = 60 + i * 52 + drift(10);
        if (Math.abs(x - square) < 14 + row * 17 && row > 0) continue;
        const y = 136 + row * 15 + drift(4) - (mediterranean ? 0.00039 * (x - 305) ** 2 : 0);
        const scale = 0.51 + row * 0.28 + drift(0.085);
        ellipse(x + 3, y, 32 * scale, shadow + '76', 3);
        if (canal || mediterranean || kyoto) {
          const w = 52 * scale,
            h = between(23, 42) * scale;
          const tile = snowy ? snow : mediterranean ? pick(['#ad5834', '#cc8358', '#804b38']) : '#49525a';
          box(x - w * 0.5, y - h, w, h, kyoto ? '#895434' : '#f9edd5');
          box(x + w * 0.23, y - h, w * 0.27, h, kyoto ? '#4c3828' : '#baa085');
          shape(
            [
              [x - w * 0.6, y - h + 3],
              [x - w * 0.33, y - h - 8],
              [x + w * 0.23, y - h - 8],
              [x + w * 0.6, y - h + 3],
            ],
            tile,
            deep,
            0.85,
          );
          stroke(x - w * 0.52, y - h + 4, x + w * 0.56, y - h + 4, deep, 1.4);
          for (let u = 0; u < 4; u++) box(x - w * 0.43 + u * w * 0.165, y - h + 6, w * 0.1, h * 0.25, warm);
          box(x - w * 0.17, y - h * 0.44, w * 0.16, h * 0.44, deep);
          if (kyoto && row === 2) {
            for (let j = -6; j < 6; j++) stroke(x + j * 3.4, y - h * 0.49, x + j * 3.4, y, '#402a1f', 1);
            ellipse(x - w * 0.4, y - 12, 2.6, '#f06d45', 4);
          }
        } else house(x, y, scale);
      }
    }
    if (canal) {
      stoneWall(169);
      b.water(183, '#659282');
      for (let i = 0; i < 3; i++) {
        const x = 111 + i * 167,
          y = 172 + drift(1);
        tree(x, y, between(51, 73));
        for (let j = 0; j < 45; j++) {
          const u = x + drift(32);
          stroke(u, 126 + drift(11), u + 5, 149 + drift(18), pick(hedge) + 'c3', 0.84);
        }
      }
    } else {
      hedgeRow(126, 236, 173, 8);
      hedgeRow(392, 521, 174, 9);
      if (layout === 0) fence(118, 196, 207, 177);
      if (layout === 2) fence(515, 202, 408, 176);
      for (const x of [114, 453]) {
        if (tropics) palm(x, 188, between(58, 92));
        else copse(x, 183, between(52, 86), biome === 'boreal');
      }
    }
  }

  function foothills() {
    // The shapes of the mountains themselves come from the distant relief pass.
    const conifers =
      biome === 'boreal' ||
      (!tropics &&
        biome !== 'arid' &&
        (relief === 'alpine' || ['AT', 'CH', 'CA', 'NO', 'NP'].includes(country)));
    const treeless =
      biome === 'polar' ||
      biome === 'arid' ||
      ['PE', 'BO', 'KG', 'IS', 'TJ', 'LS'].includes(country) ||
      (japan && region === '43') ||
      (country === 'CN' && region === 'XZ') ||
      (country === 'IN' && region === 'LA');
    const hotSprings = japan && ['10', '44'].includes(region);
    const hamlet =
      (japan && region === '21') || hotSprings || ['CH', 'AT', 'DE', 'SI', 'IT'].includes(country);
    const mist = snowy ? '#f2f5f4' : edge;
    if (treeless) {
      bank(137, 0.004, 4, straw, snowy ? snow : p.near);
      bank(161, -0.01, 7, snowy ? snow : p.far, soil);
      bank(195, 0.016, 4, snowy ? '#adc3da' : straw, snowy ? snow : p.near);
    } else {
      meadow();
      for (let i = 0; i < 32; i++) {
        const x = 30 + i * 17 + drift(8);
        const h = between(16, 36) * (1 + Math.abs(x - 300) / 800);
        if (conifers) fir(x, 145, h, p.near);
        else foliage(x, 142 - h * 0.32, h * 0.51, hedge, 0.98);
      }
      box(0, 99, 600, 52, grad(99, 151, mist + '00', mist + '1b', mist + '9c', mist + '00'));
    }
    layer(36);
    const pathStart = layout === 0 ? center - 66 : 297;
    const lake = layout === 3 || (japan && ['19', '09'].includes(region) && layout === 0);
    const stream = layout === 1 || (japan && region === '20' && layout === 0);
    const pathEnd = between(207, 380);
    const bends = between(42, 81);
    if (!lake && !stream) trail(pathStart, pathEnd, bends, 41, false);
    if (!treeless && (layout === 0 || hamlet || layout === 2)) {
      for (let i = 0; i < (hamlet ? 4 : 1); i++) {
        const x = hamlet ? (stream ? 135 + i * 43 : center - 67 + i * 47) : center + 54;
        const y = 145 + i * 4;
        if (japan && region === '21') {
          // The high pitched, broad thatched gables of the Hida valley.
          c.save();
          c.translate(x, y);
          c.scale(0.62 + i * 0.095, 0.62 + i * 0.095);
          box(-26, -19, 57, 19, '#613f2a');
          shape(
            [
              [-31, -14],
              [-8, -61],
              [16, -14],
            ],
            '#ba8f5e',
            deep,
          );
          shape(
            [
              [-8, -61],
              [15, -61],
              [38, -14],
              [15, -14],
            ],
            snowy ? snow : '#795236',
            deep,
          );
          stroke(-33, -13, -8, -61, snowy ? snow : edge, 4);
          stroke(-8, -61, 17, -15, snowy ? snow : '#ae8e66', 4);
          for (let i = -2; i < 4; i++) box(-8 + i * 7, -12, 5, 9, warm);
          for (const y of [-32, -23]) box(-12, y, 9, 6, warm);
          c.restore();
        } else {
          if (hotSprings) {
            for (let j = 0; j < 47; j++) {
              const t = j / 47,
                u = x + Math.sin(t * 7) * 5 + t * 15;
              ellipse(
                u + drift(5),
                y - 21 - t * 46,
                between(4, 11),
                t < 0.65 ? '#fff9e81d' : '#fff9e80d',
                between(4, 13),
              );
            }
          }
          house(x, y, 0.82 + i * 0.05);
        }
      }
    } else if (treeless && !['IS', 'LS', 'JP'].includes(country) && layout === 0)
      house(center + 34, 156, 0.68);
    if (lake) {
      b.water(162, snowy ? '#7996a9' : tropics ? '#50a296' : '#428c8f');
      bank(206, 0.016, 9, snowy ? snow : soil, snowy ? '#afc5d2' : p.near);
    } else if (stream) {
      layer(38);
      trail(pathStart, pathEnd, bends, 69, true, true);
    } else if (!treeless && !tropics) fence(132, 196, 239, 165);

    if (!treeless) {
      for (let i = 0; i < 6; i++) {
        layer(80 + i);
        const x = between(73, 145),
          u = between(439, 541);
        const y = lake ? 160 : 174 + i * 2;
        copse(x, y, between(36, 83), conifers);
        copse(u, y - 1, between(26, 69), conifers);
      }
      if (!lake) copse(layout === 2 ? 442 : 117, 198, between(92, 141), conifers || (japan && !tropics));
    }
    for (let i = 0; i < 79; i++) {
      const x = random() < 0.5 ? between(106, 194) : between(424, 506);
      const y = lake ? between(217, 230) : between(173, 221);
      if (treeless || i % 4 === 0) {
        const w = between(2, 11);
        ellipse(x, y, w, shadow + '97', w * 0.44);
        ellipse(x - 1, y - w * 0.24, w * 0.79, snowy ? snow : p.far, w * 0.26);
      } else tuft(x, y, between(2, 8), straw);
    }
  }

  function woodland() {
    const northern = biome === 'boreal' || ['FI', 'SE', 'NO', 'RU', 'CA', 'EE', 'LV'].includes(country);
    const cedar = japan && ['05', '29', '36'].includes(region);
    const birch = northern && !cedar && layout !== 1;
    const brook = layout === 1 || layout === 2;
    // Beech and cedar forests should not take on the pink of a spring orchard.
    const foliageColors = tropics || phase === 'spring' ? green : p.leaf;
    const bare = winter && !tropics && biome !== 'mild';
    const breakX = [248, 313, 353, 304][layout];

    bank(128, 0.016, 6, snowy ? snow : soil, snowy ? '#9cb7d1' : p.near);
    bank(166, 0.01, 13, snowy ? '#b6ccd7' : p.near, soil);
    for (let i = 0; i < 29; i++) {
      const x = between(28, 563),
        h = between(27, 83);
      if (northern || cedar) fir(x, 144, h, p.near);
      else {
        stroke(x, 145, x + drift(3), 145 - h, p.near, between(1, 4));
        foliage(x, 147 - h, h * 0.38, foliageColors);
      }
    }
    box(0, 62, 600, 105, grad(62, 167, edge + '00', edge + '37', edge + 'aa', edge + '00'));
    bank(192, -0.013, 6, snowy ? snow : soil, snowy ? '#c0d5e4' : shadow);
    trail(breakX, layout === 3 ? 220 : 329, layout === 2 ? 84 : 41, brook ? 62 : 46, brook);

    for (let i = 0; i < 14; i++) {
      layer(60 + i);
      const x = i % 2 ? between(80, breakX - 76) : between(breakX + 81, 536),
        y = 148 + i * 1.1;
      const h = between(44, 108);
      copse(x, y, h, cedar || (northern && random() < 0.64));
    }
    if (!night)
      for (let i = 0; i < 5; i++) {
        const x = sun + drift(42),
          dx = (breakX - sun) * 0.94,
          w = between(6, 23);
        shape(
          [
            [x, 34],
            [x + w, 34],
            [x + dx + w * 1.9, 202],
            [x + dx, 202],
          ],
          grad(34, 202, '#fffade00', '#fff4b82b', '#fff7cc00'),
        );
      }
    for (const side of [-1, 1]) {
      const x0 = side < 0 ? breakX - 93 : breakX + 96;
      for (let i = 0; i < 7; i++) {
        // Time of day and foliage must not change the trunks framing the trail.
        layer((side < 0 ? 41 : 51) + i);
        const x = x0 + side * (i * 21 + drift(12)),
          y = between(172, 204);
        const height = between(116, 170),
          lean = drift(17),
          w = between(3, 10);
        const fork = x + lean * 0.56;
        const top = y - height;
        const bark = birch ? '#e6e3ce' : pick([deep, '#554638', '#574038', '#71503c']);
        // Irregular trunk, a few broken boughs and roots splayed over the bank.
        ellipse(x + 13, y, w * 3.5, shadow + '69', 2.8);
        shape(
          jagged(
            [
              [x - w * 1.8, y],
              [x - w, y - 11],
              [fork - w * 0.55, y - height * 0.5],
              [x + lean - 1, top],
              [x + lean + 2, top],
              [fork + w * 0.63, y - height * 0.5],
              [x + w, y - 10],
              [x + w * 1.7, y],
            ],
            0.45,
          ),
          bark,
          deep,
          0.45,
        );
        stroke(x - w * 0.55, y - 5, x + lean - 0.8, top, edge + '89', w * 0.31);
        for (let k = 0; k < 16; k++) {
          const t = random() * 0.81;
          const a = x + lean * t + drift(w * 0.25),
            v = y - height * t;
          stroke(a, v, a + w * (1 - t), v + drift(1), deep + 'b2', between(0.52, 1.94));
        }
        if (cedar) {
          fir(x + lean, y - 57, height - 35, deep);
        } else {
          for (let j = 0; j < 6; j++) {
            const u = x + lean + drift(36),
              v = top + drift(19);
            const branch: Point[] = [
              [fork, y - height * 0.52],
              [x + lean + (u - x) * 0.56, v + height * 0.15],
              [u, v],
            ];
            shape(branch, '', deep, between(1, 2.4));
            if (bare) {
              for (let twig = 0; twig < 7; twig++) {
                const x1 = u + drift(17),
                  y1 = v - between(5, 21);
                stroke(u, v, x1, y1, deep, between(0.56, 1.25));
                stroke(x1, y1, x1 + drift(7), y1 - 6, deep, 0.58);
                if (snowy) stroke(u - 0.7, v, x1 - 0.8, y1, snow + 'd8', 1.27);
              }
            } else foliage(u, v, between(9, 25), foliageColors, tropics ? 0.74 : 1);
            if (tropics && random() < 0.38) {
              c.beginPath();
              c.moveTo(u, v);
              c.quadraticCurveTo(u - 8, v + 26, u + 4, v + between(39, 84));
              c.strokeStyle = '#273f2d9b';
              c.lineWidth = 1.1;
              c.stroke();
            }
          }
        }
        foliage(x, y - 1, between(7, 15), hedge, 0.63);
      }
    }
    if (japan && region === '29') {
      // A small sika on the verge of the clearing, well away from the brook.
      const x = breakX - 54,
        y = 171;
      c.save();
      c.translate(x, y);
      ellipse(3, 1, 23, shadow + '52', 1.8);
      const fur = winter ? '#785341' : '#a15e31';
      for (const root of [-10, 10]) {
        for (const side of [-1, 1]) {
          const foot = root + side * 5;
          stroke(root, -19, root + side * 2, -9, fur, 2.6);
          stroke(root + side * 2, -9, foot, 0, '#583826', 1.6);
        }
      }
      ellipse(0, -21, 15, fur, 7);
      ellipse(-12, -21, 2.9, '#feeac9', 4.4);
      shape(
        [
          [4, -20],
          [14, -37],
          [20, -36],
          [14, -18],
        ],
        fur,
      );
      ellipse(20, -37, 7, fur, 3.6, 0.31);
      ellipse(26, -35, 1.7, deep, 1.3);
      ellipse(21, -38, 1, deep, 1);
      ellipse(14, -42, 4.6, fur, 1.9, 0.91);
      ellipse(20, -43, 4.4, fur, 1.8, -1.25);
      if (!winter) for (let i = 0; i < 17; i++) ellipse(drift(9), -22 + drift(3), 0.71, '#ffdfaecf');
      c.restore();
    }
    for (let i = 0; i < 72; i++) {
      const x = between(108, 486),
        y = between(104, 194);
      if (night && (phase === 'summer' || tropics) && random() < 0.43) {
        glow(x, y, between(3, 8), '#fcfa84b2');
        ellipse(x, y, 0.92, '#fff9b3');
      } else if (!night) {
        ellipse(x, y, between(0.4, 3.5), snow + '5c', between(0.3, 1.2));
      }
    }
  }

  switch (scene) {
    case 'desert':
      return desert();
    case 'savanna':
      return prairie();
    case 'village':
      return village();
    case 'fields':
      return fields();
    case 'mountain':
      return foothills();
    case 'forest':
      return woodland();
  }
}
