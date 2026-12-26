import type { Brush, Point } from './brush';

// Depth in these vignettes is measured from the waterline. Ground, buildings,
// boats and the broken reflections all use the same point of contact.
export function paintShore(b: Brush, beacon: (x: number, y: number) => void) {
  const {
    c,
    p,
    phase,
    scene,
    layout,
    anchor,
    country,
    region,
    relief,
    biome,
    night,
    snowy,
    deep,
    edge,
    soil,
    green,
    ink,
    snow,
    layer,
    random,
    between,
    drift,
    pick,
    stroke,
    ellipse,
    shape,
    box,
    band,
    jagged,
    grad,
    tree,
    foliage,
    water,
    sail,
    fir,
    palm,
    house,
    peak,
    snowCone,
    ridge,
  } = b;
  const jp = country === 'JP' ? region : '';
  const horizon = [138, 127, 144, 132][layout];
  const x = anchor;
  const warm = biome === 'tropical';
  const mediterranean = ['GR', 'IT', 'ES', 'ME', 'HR', 'CY', 'MT', 'PT', 'MC'].includes(country);
  const flat = relief === 'flat';
  const rim = night ? '#a9c4db' : '#fffbe9';
  const pine = ['#173b39', '#254c45', '#35614f', '#6d884e', '#a1b667'];
  const reflection = (u: number, v: number, w: number, d: number, hue: string) => {
    for (let j = 0; j < d; j += 1.5) {
      const a = u + drift(w * 0.28 + j * 0.14),
        r = between(0.17, 0.95) * w * (1 - j / (d * 1.8));
      stroke(
        a - r,
        v + j,
        a + r,
        v + j + drift(0.42),
        hue + (j < d * 0.36 ? '6a' : '36'),
        between(0.48, 1.8),
      );
    }
  };
  function glint(x: number, y: number, w: number) {
    for (let k = 0; k < 52; k++) {
      const u = x + drift(w),
        v = y + drift(2.7);
      stroke(u, v, u + between(2, 14), v + drift(0.52), rim + 'b3', between(0.35, 1.36));
    }
  }
  function blackPine(x: number, y: number, h: number) {
    const t = drift(0.18) * h;
    shape(
      [
        [x - h * 0.056, y],
        [x + t * 0.4, y - h * 0.47],
        [x + t, y - h * 0.84],
        [x + t * 0.57, y - h * 0.5],
        [x + h * 0.06, y],
      ],
      '#493d35',
    );
    for (let i = 0; i < 5; i++) {
      const a = i % 2 === 0 ? -1 : 1,
        dx = (0.35 - i * 0.056) * h * a,
        u = x + t * (0.48 + i * 0.12) + dx,
        v = y - h * (0.48 + i * 0.098) + drift(0.04 * h);
      stroke(x + t * (0.32 + i * 0.12), v + h * 0.13, u, v, '#453829', h * 0.048);
      foliage(u, v, h * (i === 4 ? 0.3 : 0.26), pine, 0.43);
    }
  }
  function rocks(x: number, y: number, w: number, h: number, forest = false) {
    reflection(x, y + 1, w, h * 0.4 + 4, deep);
    const top: Point[] = [
      [x - w, y],
      [x - w * 0.7, y - h * 0.34],
      [x - w * 0.6, y - h * 0.87],
      [x - w * 0.12, y - h],
      [x + w * 0.35, y - h * 0.96],
      [x + w * 0.68, y - h * 0.66],
      [x + w, y],
    ];
    const line = band(top, grad(y - h, y, '#998979', '#c4b591', deep), y, 1.2);
    for (const [u, v] of line) {
      stroke(u, v, u - drift(3), y, random() > 0.6 ? '#ffedb882' : deep + '73', between(0.4, 2));
      if (forest && u > x - w * 0.58 && u < x + w * 0.58 && random() < 0.46) {
        if (warm) foliage(u, v, between(6, 16), green, 0.88);
        else blackPine(u, v + 1, h * between(0.38, 1.2));
      }
    }
    stroke(x - w, y, x + w, y, deep, 1.1);
    glint(x, y + 2, w);
  }
  function islets(waterY: number) {
    for (let i = 0; i < 10; i++) {
      const u = between(5, 590),
        w = between(37, 108),
        v = waterY + between(0, 10);
      const h = between(7, 26);
      const line: Point[] = [];
      for (let j = -8; j <= 8; j++) line.push([u + (w * j) / 8, v - h * (1 - (j / 8) ** 2) + drift(2)]);
      band(line, grad(v - h, v, p.near, deep), v, 0.57);
      stroke(u - w, v, u + w, v, rim + '9e');
    }
  }
  function cutter(x: number, y: number, s: number) {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    reflection(0, 1, 30, 13, deep);
    shape(
      [
        [-28, -7],
        [-19, 0],
        [20, 0],
        [33, -10],
        [6, -7],
      ],
      '#243d4b',
      ink,
    );
    stroke(-28, -7, 33, -10, '#e2884e', 1.6);
    box(-11, -20, 22, 12, '#fff6d5');
    for (let j = 0; j < 3; j++) box(-9 + j * 6, -18, 4, 6, night ? '#f6be55' : '#3c5661');
    stroke(-14, -21, 12, -21, '#9d3c25', 2.1);
    stroke(-5, -21, -5, -37, deep, 1.3);
    stroke(-6, -36, 21, -9, deep, 0.6);
    shape(
      [
        [-5, -36],
        [7, -33],
        [-5, -31],
      ],
      '#db5138',
    );
    glint(0, 2, 29);
    c.restore();
  }
  function jetty(x: number, y: number, side: number) {
    const end = x + side * 128;
    for (let i = 0; i < 9; i++) {
      const u = x + i * side * 15,
        v = y - i * 2;
      stroke(u, v - 5, u, v + 11, deep, 2.3);
      stroke(u + 0.56, v, u + 0.56, v + 9, '#f4dac4', 0.7);
      stroke(u, v + 12, u + drift(2), v + 18, deep + '7f', 1.3);
    }
    shape(
      [
        [x - 6, y - 1],
        [x + 17, y + 1],
        [end + 9, y - 15],
        [end, y - 17],
      ],
      '#bc8b5c',
      deep,
    );
    stroke(x, y + 2, end, y - 15, deep, 1.8);
  }
  function torii(x: number, y: number) {
    const red = '#c74624';
    c.save();
    c.translate(x, y);
    for (const u of [-26, 26]) {
      reflection(u, 1, 6, 40, red);
      for (const j of [-1, 1]) {
        stroke(u + j * 10, -1, u + j * 9, -29, red, 5);
        stroke(u + j * 11, -3, u + j * 10, -12, '#723d30', 4);
      }
      stroke(u, -1, u * 0.91, -68, '#893c2b', 10);
      stroke(u - 1, -3, u * 0.91 - 1, -68, red, 7);
      stroke(u - 3, -4, u * 0.91 - 3, -67, '#ffbe65', 1.3);
      stroke(u - 14, -25, u + 12, -27, red, 3);
      glint(u, 2, 14);
    }
    box(-43, -51, 86, 5, red);
    box(-5, -64, 10, 15, '#a86d35');
    box(-4, -63, 8, 13, deep);
    shape(
      [
        [-59, -79],
        [-35, -74],
        [35, -74],
        [59, -79],
        [50, -65],
        [24, -62],
        [-24, -62],
        [-51, -66],
      ],
      red,
    );
    shape(
      [
        [-62, -81],
        [-35, -76],
        [35, -76],
        [62, -81],
        [57, -74],
        [25, -70],
        [-25, -70],
        [-57, -74],
      ],
      '#324542',
    );
    stroke(-50, -67, 48, -67, '#f6b473', 1.6);
    c.restore();
  }
  function beach(rocky: boolean) {
    const sand = rocky ? '#c3b098' : warm ? '#ffe5ad' : '#e8cb91';
    const coast: Point[] = [
      [0, 147],
      [84, 160],
      [152, 181],
      [250, 200],
      [357, 213],
      [475, 215],
      [600, 202],
    ];
    for (const [d, hue] of [
      [-5, rim + '5e'],
      [-2, rim],
      [2, rocky ? '#756c5f' : '#c79563'],
      [9, sand],
    ] as const) {
      const line = band(
        coast.map(([u, v]) => [u, v + d]),
        hue,
        244,
        0.7,
      );
      if (d === -2)
        for (const [u, v] of line) ellipse(u, v - drift(3), between(0.5, 4), rim + 'bd', between(0.25, 0.9));
    }
  }
  function lake() {
    if (relief === 'alpine') {
      peak(x - 76, horizon, 183, 98, !warm);
      peak(x + 78, horizon, 157, 78, !warm);
    } else if (!flat) ridge(97, 21, p.far, horizon + 1);
    ridge(horizon - 12, flat ? 3 : 13, p.near, horizon + 2);
    const frozen = snowy && biome === 'boreal' && phase === 'winter';
    water(horizon, frozen ? '#aeccd2' : p.water);
    if (frozen) {
      for (let i = 0; i < 24; i++) {
        const u = between(20, 560),
          v = between(horizon + 3, 225);
        ellipse(u, v, between(23, 92), '#f6feff8a', between(0.7, 4));
      }
    }
    const point = layout === 2 ? 70 : 0;
    const y = 155 + point * 0.16;
    const edgeLine: Point[] = [
      [x - 42 + point, y],
      [x + 6 + point, y - 14],
      [x + 89, y - 17],
      [566, y - 27],
      [600, y - 32],
    ];
    const line = band(edgeLine, grad(y - 23, y, soil, deep), y + 4, 0.91);
    reflection(x + 88, y + 4, 121, 29, p.near);
    for (const [u, v] of line)
      if (random() < 0.4 && u > x + 50) {
        const h = between(17, 54);
        if (biome === 'boreal' || relief === 'alpine') fir(u, v + 3, h);
        else if (jp) blackPine(u, v + 2, h * 0.64);
        else tree(u, v + 3, h);
      }
    glint(x + 89, y + 4, 118);
    layer(38);
    if (jp === '25' && layout !== 3) {
      // A small lake pavilion, its floor carried by a row of wooden piles.
      const u = x - 55;
      jetty(u, 166, 1);
      for (let i = -3; i <= 3; i++) {
        stroke(u + i * 10, 160, u + i * 10, 177, deep, 2);
        reflection(u + i * 10, 177, 3, 19, deep);
      }
      reflection(u, 185, 36, 21, '#654237');
      box(u - 34, 159, 68, 3, '#57352c');
      box(u - 25, 138, 50, 21, '#fde9bd');
      for (let i = -3; i <= 3; i++) {
        box(u + i * 7 - 2, 140, 5, 18, night ? '#ffcd78' : '#795238');
        stroke(u + i * 7 - 2, 139, u + i * 7 - 2, 158, '#52382c', 1.2);
      }
      stroke(u - 36, 153, u + 36, 153, '#a84c2e', 2);
      shape(
        [
          [u - 44, 132],
          [u - 28, 131],
          [u - 6, 117],
          [u, 111],
          [u + 6, 117],
          [u + 28, 131],
          [u + 44, 132],
          [u + 31, 139],
          [u - 31, 139],
        ],
        '#38474c',
        ink,
      );
      stroke(u, 111, u, 104, deep, 1.5);
      ellipse(u, 106, 2, '#c89a5a');
      for (let j = -8; j <= 8; j++) stroke(u + j * 1.3, 120, u + j * 4, 134, '#b9b7a486', 0.88);
      glint(u, 178, 38);
    } else if (!warm && layout !== 2) {
      house(x + 25, y - 6, 1.04);
      jetty(x - 53, y + 26, 1);
    } else {
      for (let i = 0; i < 6; i++) tree(x + 75 + i * 10, y - 6, between(30, 61));
    }
    if (!frozen && layout !== 1) {
      if (warm || layout === 3) cutter(186, 180, 0.77);
      else sail(197, 178, 0.9);
    }
    if (layout === 1 || warm) {
      for (let i = 0; i < 76; i++) {
        const u = between(99, 280),
          v = between(187, 231);
        ellipse(u, v, between(2, 7), pick(green) + 'b9', between(0.8, 2));
        if (i % 6 === 0) ellipse(u, v - 1, 2.6, '#fce8cb', 1.5);
      }
    }
  }
  function berg(x: number, y: number, w: number, h: number, tabular: boolean) {
    const left = x - w * 0.49,
      right = x + w * 0.51;
    reflection(x, y, w * 0.49, h * 0.6, '#93dbe5');
    const face: Point[] = tabular
      ? [
          [left, y],
          [left + w * 0.06, y - h * 0.86],
          [x + w * 0.14, y - h],
          [right - w * 0.06, y - h * 0.82],
          [right, y],
        ]
      : [
          [left, y],
          [x - w * 0.33, y - h * 0.45],
          [x - w * 0.17, y - h * 0.56],
          [x + 0.03 * w, y - h],
          [x + w * 0.15, y - h * 0.74],
          [x + w * 0.34, y - h * 0.62],
          [right, y],
        ];
    const line = band(face, grad(y - h, y, snow, '#c1e2ec', '#57a9c7'), y, 0.76, '#cce8ef', '#3c7192');
    c.save();
    shape([...line, [left, y]], '');
    c.clip();
    shape(
      [
        [x + w * 0.09, y - h - 8],
        [x + w * 0.03, y - h * 0.62],
        [x - w * 0.07, y],
        [right, y + 2],
        [right, y - h],
      ],
      '#416b9a8f',
    );
    for (let i = 0; i < 48; i++) {
      const u = x + drift(w * 0.48),
        v = y - random() * h;
      if (tabular && i % 4 === 0) stroke(left, v, right, v - h * 0.02, '#ddfaff73', 0.8);
      else
        stroke(
          u,
          v,
          u - 3,
          v + random() * h * 0.6,
          random() < 0.56 ? '#ffffffe3' : '#3b719b94',
          between(0.4, 1.57),
        );
    }
    shape(line, '', snow, tabular ? 6 : 3);
    c.restore();
    glint(x, y, w * 0.5);
  }
  function polar() {
    for (let i = 0; i < 4; i++) peak(84 + i * 144, horizon + 1, 133, between(31, 81), true);
    water(horizon, '#30638b');
    for (let i = 0; i < 36; i++) {
      const y = between(horizon + 3, 214),
        w = between(3, 12) + (y - horizon) * 0.5,
        u = between(20, 585);
      ellipse(u, y, w, '#c4d7e8', w * 0.13);
      ellipse(u, y - 1, w * 0.89, snow, w * 0.1);
    }
    layer(22);
    const shelf = country === 'AQ' || country === 'TF' || country === 'HM';
    if (layout === 0 || layout === 3) berg(x - 9, 170, layout === 0 ? 196 : 134, shelf ? 51 : 83, shelf);
    if (layout === 1 || layout === 2) {
      berg(337, 154, 260, 44, true);
      berg(168, 181, 115, 63, false);
    } else berg(158, 153, 89, 29, false);
    band(
      [
        [0, 179],
        [118, 195],
        [230, 221],
        [390, 223],
        [540, 179],
        [600, 182],
      ],
      '#87b3cd',
      247,
      0.95,
    );
    band(
      [
        [0, 191],
        [119, 201],
        [220, 226],
        [375, 229],
        [528, 189],
        [600, 193],
      ],
      grad(188, 232, '#e5f8ff', '#a4c7df'),
      246,
      0.88,
    );
  }
  function channelBridge(y: number) {
    const h = layout === 1 ? 42 : 63;
    const a = 164,
      b = 395;
    for (const u of [a, b]) {
      reflection(u, y, 6, 26, deep);
      box(u - 5, y - 7, 11, 7, deep);
      box(u - 4, y - h, 7, h - 6, '#dad8c8');
      box(u, y - h, 3, h - 6, p.near);
      stroke(u + 3, y - h, u + 3, y - 4, deep);
    }
    for (let i = -1; i <= 1; i++) {
      const u = a + i * (b - a);
      const line: Point[] = [];
      for (let j = 0; j <= 44; j++) {
        const t = j / 44,
          v = i === 0 ? 4 * t * (1 - t) : i === 1 ? t * (2 - t) : 1 - t * t;
        const dx = u + t * (b - a),
          dy = y - h + v * (h - 24);
        if (j % 2 === 0) stroke(dx, dy, dx, y - 20, '#eeeae1', 0.77);
        line.push([dx, dy]);
      }
      shape(line, '', deep, 1.8);
      shape(line, '', '#f1f5e6', 0.93);
    }
    stroke(0, y - 18, 600, y - 18, deep, 4);
    stroke(0, y - 20, 600, y - 20, rim, 1.4);
  }
  function island() {
    const atoll = ['MV', 'MH', 'KI', 'TV', 'TK', 'CC', 'IO', 'BS', 'TC', 'KY', 'BQ', 'BM'].includes(country);
    const low = flat || atoll;
    if (!low) {
      if (mediterranean || warm) ridge(114, 17, p.far, horizon + 1);
      if (relief === 'alpine' || ['PF', 'RE', 'ID', 'PH', 'NZ', 'IS', 'DM'].includes(country))
        peak(x, horizon + 1, 167, between(56, 84), biome === 'polar');
    }
    const waterHue = warm || atoll ? '#169a9a' : mediterranean ? '#287d9d' : p.water;
    water(horizon, waterHue);
    if (warm || atoll) {
      for (let i = 0; i < 210; i++) {
        const v = between(horizon + 6, 208),
          u = between(41, 573);
        ellipse(
          u,
          v,
          between(7, 32),
          pick(['#c8fff454', '#2365734a', '#52daba6a']),
          between(0.43, 2.12),
          drift(0.07),
        );
      }
      glint(287, horizon + 5, 230);
    }
    const y = horizon + 15;
    if (jp === '47') {
      // Pale limestone, a green crown, and the bright edge of the reef.
      rocks(x + 64, y + 3, 95, 26, true);
      rocks(x - 38, y + 13, 42, 38, false);
      for (let j = 0; j < 7; j++) foliage(x - 42 + drift(14), y - 24 + drift(3), 10, green, 0.58);
      glint(x - 39, y + 15, 60);
    } else if (['PW', 'PH', 'TH', 'VN', 'SC'].includes(country) && !low) {
      // Overhanging green headlands and separate reef-fringed islets.
      for (let i = 0; i < 5; i++) {
        const u = 238 + i * 61 + drift(7),
          v = y + drift(6),
          h = between(19, 56);
        rocks(u, v, 40, h);
        for (let j = 0; j < 12; j++) foliage(u + drift(21), v - h + drift(4), between(6, 15), green);
      }
    } else if (atoll) {
      ellipse(x, y, 124, rim, 3);
      for (let i = 0; i < 28; i++) foliage(x + drift(92), y - 4, between(5, 10), green, 0.56);
      for (let j = 0; j < 5; j++) palm(x + drift(50), y - 3, between(12, 31));
      if ((country === 'MV' || country === 'PF') && layout !== 2) {
        jetty(x - 116, y + 16, 1);
        for (let i = 0; i < 4; i++) house(x - 108 + i * 24, y + 13 - i * 3, 0.41);
      }
    } else {
      const hill = low ? 10 : layout === 3 ? 28 : between(29, 58);
      const line = band(
        [
          [x - 126, y],
          [x - 75, y - hill * 0.55],
          [x - 31, y - hill * 0.6],
          [x + 36, y - hill],
          [x + 102, y - hill * 0.4],
          [x + 146, y],
        ],
        grad(y - hill, y, p.near, deep),
        y,
        1.2,
      );
      for (const [u, v] of line)
        if (random() < 0.33) {
          if (mediterranean) {
            const h = between(7, 20);
            box(u, v - h, 13, h, '#fff9db');
            box(u + 9, v - h, 4, h, '#b3c4c7');
            box(u + 4, v - 6, 3, 6, '#28619b');
          } else if (warm) foliage(u, v, between(3, 8), green);
          else if (biome === 'boreal') fir(u, v, between(9, 24));
          else foliage(u, v, between(2, 7), pine);
        }
      if (
        [
          'CU',
          'PR',
          'GP',
          'MQ',
          'CW',
          'VG',
          'VI',
          'JM',
          'DM',
          'LC',
          'VC',
          'GD',
          'HT',
          'DO',
          'BB',
          'BL',
          'MF',
        ].includes(country) &&
        layout !== 2
      ) {
        for (let i = 0; i < 13; i++) {
          const u = x - 65 + i * 11,
            v = y - 3 - (i % 3) * 3,
            h = between(7, 16);
          box(u, v - h, 14, h, pick(['#ffd995', '#c47763', '#f0f1d7', '#68ada5']));
          shape(
            [
              [u - 1, v - h],
              [u + 7, v - h - 5],
              [u + 15, v - h],
            ],
            '#994537',
            deep,
            0.45,
          );
          for (let j = 0; j < 2; j++) box(u + 2 + 6 * j, v - h + 2, 3, 5, night ? '#ffd782' : deep);
        }
      }
      reflection(x, y + 2, 105, 21, p.near);
      glint(x, y, 119);
    }
    beach(!warm && !atoll);
    layer(31);
    if (warm || atoll) {
      if (jp === '47') {
        for (let j = 0; j < 7; j++) foliage(88 + drift(47), 184 + drift(8), between(10, 24), green);
        if (layout % 2 === 0) {
          box(87, 152, 58, 27, '#e2bb7c');
          box(96, 158, 34, 21, deep);
          shape(
            [
              [76, 153],
              [97, 136],
              [131, 136],
              [157, 153],
            ],
            '#c96042',
            deep,
          );
          for (let i = 0; i < 14; i++) stroke(81 + i * 5, 152, 98 + 2.5 * i, 136, '#ffbe85', 1);
          stroke(96, 135, 133, 135, '#86402d', 2.5);
        }
      } else if (layout !== 2) {
        palm(103, 182, 97);
        palm(145, 192, 74);
      }
      for (let i = 0; i < 8; i++) foliage(92 + drift(64), 191, between(7, 14), green);
    } else {
      rocks(88, 177, 80, 19, false);
      blackPine(97, 166, 71);
    }
    if (
      ['FJ', 'CK', 'WS', 'NC', 'PF', 'TO', 'VU', 'NU', 'GU', 'MH', 'KI', 'TV'].includes(country) &&
      layout !== 1
    ) {
      const u = 263;
      shape(
        [
          [u - 39, 174],
          [u - 28, 182],
          [u + 21, 182],
          [u + 38, 171],
          [u + 27, 176],
          [u - 25, 177],
        ],
        '#a25038',
        ink,
        1.2,
      );
      stroke(u - 5, 176, u, 136, deep, 1.5);
      shape(
        [
          [u + 1, 138],
          [u + 26, 166],
          [u, 173],
        ],
        '#ffedad',
        ink,
      );
      stroke(u - 20, 179, u - 14, 186, ink);
      stroke(u + 11, 179, u + 15, 186, ink);
      stroke(u - 24, 186, u + 26, 186, '#774537', 1.9);
      reflection(u, 187, 31, 13, deep);
    } else if (layout % 2 === 0) sail(225, 175, 0.7);
    else cutter(258, 180, 0.72);
  }
  function coast() {
    const fuji = jp === '22',
      volcano = jp === '46',
      bay = ['04', '14', '24', '28', '34', '35', '37', '38', '42'].includes(jp);
    const fjord = ['NO', 'FO', 'IS', 'GL'].includes(country) || relief === 'alpine';
    const arch = jp === '30';
    const rocksOnly = ['17', '18', '32'].includes(jp);
    const y = horizon + 21;
    if (fuji) snowCone(324, horizon + 1);
    else if (volcano) {
      band(
        [
          [89, horizon],
          [182, horizon - 16],
          [268, horizon - 50],
          [294, horizon - 79],
          [320, horizon - 76],
          [350, horizon - 55],
          [371, horizon - 61],
          [410, horizon - 32],
          [513, horizon],
        ],
        grad(horizon - 82, horizon, '#665767', '#766c76', p.far),
        horizon + 1,
        1,
      );
      for (let i = 0; i < 64; i++) {
        const u = drift(1);
        stroke(
          306 + u * 27,
          horizon - 71 + Math.abs(u) * 24,
          322 + u * 124,
          horizon - 8,
          deep + '4e',
          between(0.7, 3.6),
        );
      }
      for (let i = 0; i < 79; i++)
        ellipse(
          306 - i * 0.76 + drift(7),
          horizon - 84 - i * 0.43 + drift(6),
          between(2, 12),
          '#f9efe15a',
          between(2, 8),
        );
    } else if (fjord) {
      peak(118, horizon, 155, 74, true);
      peak(419, horizon, 186, 97, true);
      band(
        [
          [0, 55],
          [130, 83],
          [237, horizon],
        ],
        p.near,
        horizon + 1,
        1,
      );
      band(
        [
          [337, horizon],
          [485, 81],
          [504, 76],
          [600, 63],
        ],
        p.near,
        horizon + 1,
        1,
      );
    } else if (bay || mediterranean) ridge(122, 13, p.far, horizon + 1);
    water(horizon, mediterranean ? '#267a9c' : warm ? '#208791' : p.water);
    layer(27);
    if (bay) islets(horizon);
    if (jp === '35') {
      // Low, long causeway, seen from the near bluff.
      const span = (t: number): Point => [
        386 - t * 198 + Math.sin(t * 5) * 32,
        horizon - 1 + t * t * 65 - 6 * Math.exp(-((t - 0.48) ** 2) / 0.014),
      ];
      const left: Point[] = [],
        right: Point[] = [];
      for (let j = 0; j <= 60; j++) {
        const t = j / 60,
          [u, v] = span(t),
          w = 3 + t * t * 33;
        left.push([u - w, v]);
        right.push([u + w, v]);
        if (j % 7 === 0) {
          stroke(u - w, v, u - w, v + 7 + 6 * t, deep, 1 + t * 5);
          stroke(u + w, v, u + w, v + 7 + 6 * t, deep, 1 + t * 5);
        }
      }
      shape([...left, ...right.slice().reverse()], '#938d7a', deep);
      for (const line of [left, right]) shape(line, '', rim, 2);
      band(
        [
          [0, 159],
          [148, 176],
          [239, 202],
          [323, 225],
          [600, 245],
        ],
        grad(164, 226, p.near, deep),
        251,
        0.8,
      );
      for (let i = 0; i < 32; i++) foliage(122 + drift(70), 198 + drift(9), between(6, 21), green);
      cutter(438, 177, 0.55);
    } else if (jp === '34') {
      rocks(97, 205, 76, 16);
      torii(x - 46, y + 19);
      cutter(183, y + 15, 0.51);
      for (let j = 0; j < 6; j++) blackPine(76 + j * 9, 197, between(42, 71));
    } else if (jp === '04' || jp === '24') {
      for (let i = 0; i < 7; i++)
        rocks(86 + i * 69 + drift(16), horizon + 9 + drift(4), between(16, 48), between(6, 11), true);
      rocks(x - 19, y + 12, 69, 26, true);
      rocks(114, y + 29, 48, 23, true);
      if (jp === '24') {
        for (let i = 0; i < 5; i++) {
          const u = 164 + i * 25,
            v = y + 11 + i * 4;
          for (let j = 0; j < 5; j++) stroke(u + j * 3, v - j, u + j * 3 + 51, v - j, deep, 0.93);
          for (let j = 0; j < 6; j++) ellipse(u + j * 9, v, 2.3, rim, 1.2);
        }
      } else cutter(224, y + 22, 0.8);
    } else if (fuji || volcano) {
      beach(true);
      if (fuji) {
        for (let i = 0; i < 8; i++) blackPine(68 + i * 17, 164 + i * 4, between(30, 64));
        blackPine(121, 194, 105);
      } else {
        rocks(101, 180, 54, 21, false);
        for (let i = 0; i < 3; i++) palm(88 + i * 19, 174, between(42, 79));
      }
      cutter(375, 170, 0.8);
    } else if (arch) {
      // Keep the opening transparent to the sea and the evening sky.
      const u = x - 72,
        v = y + 4;
      const silhouette: Point[] = [
        [-113, 0],
        [-78, -20],
        [-68, -42],
        [-39, -47],
        [-14, -41],
        [8, -38],
        [63, -62],
        [79, -52],
        [92, -19],
        [117, 0],
        [23, 0],
      ];
      for (let j = 0; j <= 24; j++)
        silhouette.push([Math.cos((j * Math.PI) / 24) * 21, -Math.sin((j * Math.PI) / 24) * 29]);
      const line = jagged(
        silhouette.map(([dx, dy]) => [u + dx, v + dy]),
        0.85,
      );
      shape(line, grad(v - 62, v, p.near, '#907660', deep), deep);
      c.save();
      c.clip();
      for (let i = 0; i < 90; i++) {
        const dx = drift(104);
        stroke(u + dx, v, u + dx + 15, v - between(19, 63), rim + '49', between(0.3, 1.9));
      }
      c.restore();
      reflection(u - 45, v, 53, 21, deep);
      reflection(u + 54, v, 53, 21, deep);
      glint(u, v, 101);
      rocks(113, y + 32, 56, 19);
    } else if (['14', '28', '37', '38', '42'].includes(jp)) {
      if (['37', '38'].includes(jp)) {
        channelBridge(y + 4);
        if (jp === '37') {
          stroke(0, y - 7, 600, y - 7, deep, 3);
          for (let u = 0; u < 600; u += 12) {
            stroke(u, y - 14, u + 6, y - 7, deep, 1);
            stroke(u + 6, y - 7, u + 12, y - 14, deep, 1);
          }
          for (let j = 0; j < 3; j++) {
            box(213 + j * 24, y - 23, 23, 6, snow);
            box(214 + j * 24, y - 21, 21, 2, '#244f66');
          }
        }
      } else {
        const land = band(
          [
            [x - 117, y],
            [x - 94, y - 23],
            [x - 38, y - 28],
            [x + 23, y - 35],
            [x + 78, y - 14],
            [x + 128, y],
          ],
          p.near,
          y,
          0.93,
        );
        for (const [u, v] of land) if (random() < 0.58) foliage(u, v, between(3, 8), pine);
        if (jp === '14') {
          box(x - 2, y - 88, 5, 59, '#d5dfe4');
          box(x - 10, y - 87, 20, 9, rim);
          stroke(x, y - 99, x, y - 85, deep);
          for (let i = 0; i < 9; i++) stroke(x - 6, y - 78 + i * 6, x + 6, y - 83 + i * 6, '#e8d8b9', 1.4);
          stroke(24, y + 13, x - 68, y - 1, deep, 3);
          for (let i = 0; i < 14; i++)
            stroke(40 + i * 19, y + 12 - i * 0.91, 40 + i * 19, y + 20 - i * 1.12, deep, 1.8);
        } else {
          for (let i = 0; i < 34; i++) house(x - 94 + i * 6, y - 4 - (i % 3) * 6, 0.34);
          if (jp === '28') {
            const red = '#c84231';
            for (let i = -9; i <= 9; i++) {
              stroke(x + i * 1.9, y, x - i * 1.28, y - 87, red, 1);
              stroke(x + i * 1.9, y, x + i * 1.3, y - 87, red, 0.65);
            }
            box(x - 14, y - 95, 28, 15, red);
            box(x - 14, y - 90, 28, 5, rim);
            stroke(x - 18, y, x + 18, y, red, 3);
          }
        }
        glint(x, y, 118);
      }
      cutter(207, y + 18, jp === '42' ? 1.18 : 0.68);
      rocks(96, y + 39, 66, 18, true);
    } else if (jp === '45' || jp === '39') {
      // Layered surf, and a pine-covered headland or a low rock shelf.
      beach(jp === '39');
      rocks(452, y, 126, jp === '39' ? 27 : 9, jp === '39');
      if (jp === '45') {
        for (let i = 0; i < 24; i++) {
          const a = 202 + i * 11,
            v = 195 - 7 * Math.sin(i * 0.16);
          stroke(a, v + 15, a + 63, v - 18, '#796553', 5);
          stroke(a, v + 13, a + 62, v - 19, rim, 1.5);
        }
        palm(104, 186, 101);
        palm(137, 190, 75);
      } else {
        blackPine(108, 175, 99);
        blackPine(174, 194, 67);
        for (let i = 0; i < 3; i++) glint(310, 176 + i * 7, 119);
      }
    } else if (rocksOnly || (country === 'AU' && region === 'VIC') || layout === 2) {
      const basalt = jp === '18';
      for (let i = 0; i < 5; i++) {
        const u = 168 + 77 * i + drift(12),
          h = between(13, 43),
          v = y + drift(6);
        rocks(u, v, between(17, 38), h, false);
        if (basalt)
          for (let j = -2; j < 3; j++) {
            const t = h * (0.94 + drift(0.21)),
              a = u + j * 6;
            box(a, v - t, 5.7, t, j % 2 ? '#605f5b' : '#79736f');
            stroke(a, v - t, a + 5, v - t, rim, 1.1);
          }
      }
      if (jp === '17') {
        rocks(x - 85, y + 21, 82, 53);
        rocks(x + 28, y + 25, 42, 29);
        for (let i = 0; i < 4; i++) glint(x - 42, y + 18 + i * 4, 110);
      }
      if (jp === '32') {
        band(
          [
            [0, y - 40],
            [106, y - 37],
            [138, y - 26],
            [154, y + 9],
            [180, y + 35],
          ],
          p.near,
          y + 42,
          1,
        );
        beacon(117, y - 30);
      } else {
        rocks(115, 191, 75, 17);
        if (jp) blackPine(111, 179, 78);
      }
    } else if (
      ['IE', 'GB', 'IM', 'JE', 'GG', 'PT', 'AU', 'ZA', 'US', 'CL'].includes(country) &&
      !fjord &&
      !warm &&
      layout !== 3
    ) {
      const red = ['PT', 'AU', 'US'].includes(country),
        cap = red ? '#b86d43' : '#546747';
      const cliff = band(
        [
          [x - 109, y],
          [x - 91, y - 12],
          [x - 85, y - 52],
          [x - 41, y - 49],
          [x - 24, y - 54],
          [x + 22, y - 50],
          [x + 75, y - 63],
          [600, y - 71],
        ],
        grad(y - 70, y, red ? '#eba366' : '#998a75', red ? '#d58855' : '#8c8375', '#4f555a'),
        y + 2,
        1,
      );
      c.save();
      shape([...cliff, [600, y + 1], [x - 109, y + 1]], '');
      c.clip();
      for (const [u, v] of cliff) {
        const h = y - v;
        if (h < 8) continue;
        const len = between(0.19, 0.96) * h;
        const base = v + between(0.01, 0.33) * h;
        const w = between(3, 16);
        shape(
          jagged(
            [
              [u, base],
              [u - w * 0.44, base + len * 0.4],
              [u - w * 0.11, base + len],
              [u + w * 0.72, base + len * 0.32],
            ],
            0.74,
          ),
          random() > 0.49 ? (red ? '#863c2d48' : deep + '51') : rim + '48',
        );
        for (let j = 1; j < 6; j++) {
          const t = v + h * j * 0.16 + drift(3);
          stroke(
            u - w,
            t,
            u + 3,
            t + drift(1.5),
            random() < 0.32 ? rim + '56' : deep + '35',
            between(0.4, 1.3),
          );
        }
        ellipse(u, v, between(3, 12), cap, between(2, 7));
      }
      c.restore();
      for (let j = 0; j < 37; j++) {
        const u = between(x - 96, 546);
        rocks(u, y + drift(3), between(4, 16), between(2, 10));
      }
      if (!red) house(x + 14, y - 52, 0.59);
      glint(x + 48, y + 4, 160);
      rocks(221, y + 18, 34, 27);
      beach(false);
      for (let i = 0; i < 5; i++) glint(290 + i * 34, y + 12 + i * 7, 110);
      if (layout === 0) sail(139, y + 3, 0.6);
    } else if (warm || mediterranean || layout === 1 || fjord) {
      const line = band(
        [
          [x - 72, y],
          [x - 25, y - 20],
          [x + 61, y - 29],
          [600, y - 42],
        ],
        soil,
        y + 1,
        0.9,
      );
      for (const [u, v] of line)
        if (random() < 0.27 && u > x - 27) {
          if (warm) palm(u, v, between(16, 41));
          else if (mediterranean) house(u, v, between(0.4, 0.75));
          else if (fjord) fir(u, v, between(15, 31));
          else tree(u, v, between(14, 30));
        }
      if (!warm && !mediterranean) house(x + 8, y - 13, 0.74);
      glint(x + 55, y + 2, 119);
      beach(!warm);
      if (warm) palm(120, 189, 89);
      sail(265, y + 18, 0.85);
    } else {
      // Lamp, keeper's cottage and rocks form one headland.
      const head: Point[] = [
        [x - 88, y + 16],
        [x - 58, y - 9],
        [x - 27, y - 22],
        [x + 62, y - 23],
        [x + 103, y - 16],
        [600, y - 40],
      ];
      band(head, grad(y - 30, y + 16, soil, deep), y + 16, 1.14);
      for (let i = 0; i < 46; i++) {
        const u = between(x - 65, 562),
          v = y + 12 + drift(4);
        ellipse(u, v, between(3, 11), pick([p.near, deep, '#796e5e']), between(3, 6));
      }
      beacon(x, y - 21);
      house(x + 39, y - 21, 0.66);
      glint(x + 38, y + 18, 118);
      if (layout === 3) cutter(173, y + 17, 0.88);
      else sail(209, y + 12, 0.85);
    }
  }
  if (scene === 'lake') lake();
  else if (scene === 'polar') polar();
  else if (scene === 'island') island();
  else coast();
}
