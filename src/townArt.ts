import type { Brush, Point } from './brush';

// Reserve identifiable silhouettes for their own locality. The default for
// an unspecified region is a neighbourhood, without a borrowed monument.
function landmark(country: string, region: string) {
  switch (country + '-' + region) {
    case 'JP-13':
      return 'tokyo';
    case 'JP-23':
      return 'nagoya';
    case 'JP-27':
      return 'osaka';
    case 'JP-40':
      return 'fukuoka';
    case 'FR-75C':
    case 'FR-IDF':
      return 'paris';
    case 'CN-SH':
      return 'shanghai';
    case 'TW-TPE':
      return 'taipei';
    case 'MY-14':
      return 'twins';
    case 'GB-WSM':
    case 'GB-LND':
      return 'westminster';
    case 'US-NY':
      return 'manhattan';
    case 'US-DC':
    case 'IT-62':
      return 'rotunda';
    case 'DE-BE':
    case 'NZ-AUK':
    case 'KR-11':
      return 'needle';
    case 'TR-34':
      return 'istanbul';
    case 'AE-DU':
      return 'dubai';
    case 'AU-NSW':
      return 'harbour';
  }
  if (country === 'VA') return 'rotunda';
  if (country === 'SG') return 'gardens';
  return 'district';
}

// The same small passenger launch can be seen from the quay or the riverbank.
function launch(b: Brush, x: number, y: number, size: number) {
  const { c, stroke, shape, box, ellipse, deep, night, snow, drift } = b;
  c.save();
  c.translate(x, y);
  c.scale(size, size);
  ellipse(0, 2, 39, deep + '7f', 2.5);
  shape(
    [
      [-40, -7],
      [42, -7],
      [33, 0],
      [-32, 0],
    ],
    '#98553f',
    deep,
    1.3,
  );
  stroke(-38, -6, 41, -6, snow, 1.7);
  box(-23, -15, 47, 8, '#f3deaf');
  for (let i = -21; i < 24; i += 6) box(i, -14, 4, 5, night ? '#ffdd85' : deep);
  shape(
    [
      [-27, -18],
      [20, -18],
      [29, -15],
      [-27, -15],
    ],
    deep,
  );
  stroke(-11, -18, -11, -24, deep, 1.2);
  stroke(-11, -24, -4, -23, '#c0542d', 2.4);
  stroke(40, -1, 73, -3, snow + 'c8', 1.4);
  for (let i = 0; i < 16; i++) {
    const u = drift(27) + i * 0.7;
    stroke(u, i * 0.74 + 2, u + 12, i * 0.74 + 2, i % 3 ? snow + 'a3' : deep + '5d', 1.4);
  }
  c.restore();
}

function paintCentre(b: Brush, x: number, y: number, kind: ReturnType<typeof landmark>, scale: number) {
  const { c, deep, night, sunset, edge, ink, grad, shape, box, stroke, ellipse, glow, snowy } = b;
  c.save();
  c.translate(x, y);
  c.scale(scale, scale);
  const pearl = '#fff3d8',
    shadow = '#46566a',
    ochre = '#bd7a44',
    gold = '#ffca62';
  const light = night || sunset ? gold : pearl;
  const glint = night ? '#ffdb73' : '#f8ffef';
  const litRoof = snowy ? '#e5e8e6' : '#33736e';

  // Split the curtain wall into a lit and shaded face with alternating bays.
  function shaft(cx: number, foot: number, w: number, h: number, facade: string, step = 6) {
    const l = cx - w / 2,
      top = foot - h;
    box(l, top, w, h, grad(top, foot, facade, shadow));
    box(l + w * 0.66, top, w * 0.34, h, deep + '9b');
    stroke(l, foot, l, top, pearl, 0.95);
    stroke(l, top, l + w, top, glint, 1.1);
    for (let j = top + 3; j < foot; j += step) {
      stroke(l, j, l + w - 1, j, ink + '78', 1);
      if (night || step >= 5)
        for (let u = l + 2; u < l + w - 2; u += 4)
          if (b.random() < 0.58) box(u, j - 1, 2, Math.min(2, step * 0.4), glint + 'cb');
    }
  }

  function antenna(u: number, base: number, h: number) {
    stroke(u, base, u, base - h, shadow, 1.3);
    ellipse(u, base - h, 1.25, '#f55a46');
    if (night) glow(u, base - h, 4, '#fc532ea7');
  }
  switch (kind) {
    case 'tokyo':
    case 'paris': {
      const red = kind === 'tokyo';
      const iron = red ? '#b13e2a' : '#59473f';
      // The two lattice legs narrow continuously to meet at the upper deck.
      for (const d of [-1, 1]) {
        for (let j = 0; j < 12; j++) {
          const leg = (k: number) => d * (2 + 25 * (1 - k / 12) ** 2);
          const u = leg(j),
            v = leg(j + 1),
            z = -j * 8;
          const color = red && (j === 7 || j === 10) ? pearl : iron;
          stroke(u, z, v, z - 8, color, 2.35);
          stroke(u * 0.66, z, v * 0.66, z - 8, color, 1.3);
          stroke(u, z, v * 0.66, z - 8, color, 1.1);
          stroke(u * 0.66, z, v, z - 8, color, 0.85);
          stroke(u, z, u * 0.66, z, color);
          if (j > 4) stroke(u, z, -v, z - 8, color, 1);
          if (night) ellipse(u, z, 0.94, gold);
        }
      }
      for (const [v, w] of red
        ? [
            [47, 12],
            [77, 6],
          ]
        : [
            [22, 21],
            [44, 13],
            [90, 5],
          ]) {
        box(-w, -v - 3, w * 2, 5, iron);
        stroke(-w, -v - 2, w, -v - 2, light, 1.7);
      }
      if (!red) {
        c.beginPath();
        c.moveTo(-19, -4);
        c.quadraticCurveTo(0, -34, 19, -4);
        c.strokeStyle = iron;
        c.lineWidth = 2.75;
        c.stroke();
      }
      stroke(0, -93, 0, -117, iron, 2);
      if (red) for (let j = 0; j < 3; j++) box(-1.3, -113 + j * 6, 2.6, 3, pearl);
      ellipse(0, -117, 1.4, '#ff6e59');
      break;
    }
    case 'osaka':
    case 'nagoya': {
      // Sloping stone plinth, shrinking white storeys, green-grey tile eaves.
      shape(
        [
          [-52, 0],
          [-44, -19],
          [42, -19],
          [52, 0],
        ],
        '#827868',
        ink,
      );
      for (let j = 0; j < 4; j++)
        for (let u = -41 - j; u < 41; u += 10)
          stroke(u, -16 + j * 4, u + 7, -16 + j * 4, j % 2 ? ink + '88' : pearl + '96', 1.3);
      const roof = kind === 'nagoya' ? litRoof : snowy ? '#cadcdb' : '#364c52';
      if (kind === 'nagoya') {
        box(-62, -14, 37, 14, '#827868');
        for (let j = 0; j < 2; j++) {
          const y = -14 - j * 10,
            w = 17 - j * 4;
          box(-47 - w, y - 11, 2 * w, 11, pearl);
          for (let u = -w + 3; u < w - 2; u += 6) box(-47 + u, y - 9, 3, 6, night ? gold : shadow);
          shape(
            [
              [-50 - w, y - 10],
              [-47 - w * 0.5, y - 19],
              [-47 + w * 0.5, y - 19],
              [-44 + w, y - 10],
            ],
            roof,
            ink,
          );
        }
      }
      for (let j = 0; j < 5; j++) {
        const y = -18 - j * 13,
          w = 37 - j * 5;
        box(-w, y - 14, w * 2, 14, pearl);
        box(w * 0.48, y - 14, w * 0.52, 14, '#ceb890');
        const gilded = kind === 'osaka' && j === 4;
        if (gilded) box(-w, y - 12, w * 2, 12, ink);
        for (let u = -w + 3; u < w - 3; u += 6) box(u, y - 10, 3, 7, night || gilded ? gold : deep);
        const k = y - 11;
        shape(
          [
            [-w - 7, k - 3],
            [-w * 0.72, k - 4],
            [-w * 0.47, k - 13],
            [w * 0.47, k - 13],
            [w * 0.72, k - 4],
            [w + 7, k - 3],
            [w + 2, k],
            [-w - 2, k],
          ],
          roof,
          ink,
        );
        stroke(-w - 2, k, w + 1, k, light, 1);
        if (j === 0 || j === 2) {
          shape(
            [
              [-w * 0.6, k],
              [0, k - 14],
              [w * 0.6, k],
            ],
            pearl,
            roof,
            2.6,
          );
          box(-2, k - 8, 4, 5, ink);
        }
      }
      for (const d of [-1, 1])
        shape(
          [
            [d * 7, -94],
            [d * 13, -99],
            [d * 11, -93],
          ],
          gold,
          ochre,
          1,
        );
      break;
    }
    case 'fukuoka': {
      shape(
        [
          [-10, 0],
          [-12, -96],
          [0, -101],
          [13, -96],
          [10, 0],
        ],
        grad(-101, 0, '#6d99b3', '#dbeada', '#65909d'),
        shadow,
      );
      for (let j = -9; j < 12; j += 3) stroke(j, -95, j * 0.84, 0, pearl + 'a2', 0.88);
      shape(
        [
          [1, -99],
          [12, -95],
          [10, 0],
          [1, 0],
        ],
        shadow + 'a5',
      );
      for (let y = -92; y < 0; y += 5) stroke(-10, y, 10, y + 1, glint + '95', 0.85);
      box(-12, -78, 24, 5, shadow);
      stroke(-12, -76, 12, -76, glint, 2);
      antenna(0, -100, 12);
      break;
    }
    case 'rotunda':
    case 'istanbul': {
      const dome = kind === 'istanbul' ? '#599093' : '#9facac';
      const stone = kind === 'istanbul' ? '#ebd6ad' : pearl;
      if (kind === 'istanbul')
        for (const u of [-58, -42, 42, 58]) {
          box(u - 2, -81, 4, 81, stone);
          stroke(u + 2, -81, u + 2, 0, deep, 0.9);
          for (let j = 0; j < 3; j++) box(u - 4, -76 + j * 13, 8, 2, ochre);
          shape(
            [
              [u - 3, -81],
              [u, -99],
              [u + 3, -81],
            ],
            dome,
            shadow,
          );
        }
      box(-54, -30, 108, 30, stone);
      box(-52, -31, 104, 4, ochre);
      ellipse(0, -54, 29, grad(-82, -53, pearl, dome, shadow), 28);
      for (let i = -3; i <= 3; i++) {
        c.beginPath();
        c.moveTo(0, -82);
        c.quadraticCurveTo(i * 9.3, -75, i * 9.3, -54);
        c.strokeStyle = shadow;
        c.lineWidth = 0.82;
        c.stroke();
      }
      box(-28, -55, 56, 29, stone);
      box(-31, -55, 62, 3, ochre);
      for (let i = -24; i < 28; i += 6) box(i, -49, 3, 14, night ? gold : shadow);
      box(-4, -87, 8, 6, dome);
      ellipse(0, -87, 4, ochre, 3);
      stroke(0, -88, 0, -96, ochre, 1.6);
      for (let u = -48; u <= 48; u += 8) box(u - 2, -23, 4, 23, night ? light : shadow);
      shape(
        [
          [-32, -25],
          [0, -40],
          [32, -25],
        ],
        stone,
        ochre,
        1.75,
      );
      break;
    }
    case 'westminster': {
      box(-65, -37, 93, 37, '#d9ad73');
      for (let u = -63; u < 28; u += 5) {
        box(u, -30, 2.8, 28, night ? gold : shadow);
        stroke(u, -34, u, -41, ochre, 1.5);
      }
      box(-13, -85, 26, 85, '#e2be8b');
      box(7, -85, 6, 85, ochre);
      for (let u = -10; u <= 10; u += 4) stroke(u, -56, u, -5, '#976d4b', 1.6);
      for (let y = -88; y < -45; y += 28) box(-15, y, 30, 4, ochre);
      ellipse(0, -72, 11, ink);
      ellipse(0, -72, 9, light);
      stroke(0, -72, -4, -77, ink, 1.7);
      stroke(0, -72, 6, -74, ink, 1.5);
      shape(
        [
          [-14, -88],
          [-5, -99],
          [0, -117],
          [5, -99],
          [14, -88],
        ],
        shadow,
        ink,
      );
      for (const u of [-12, 12]) stroke(u, -88, u, -97, ochre, 2);
      break;
    }
    case 'manhattan':
    case 'dubai': {
      const gulf = kind === 'dubai';
      for (let i = 0; i < 5; i++) {
        const bottom = i === 0 ? 0 : -26 - i * 14;
        shaft(0, bottom, (gulf ? 34 : 44) - i * 6, i === 0 ? 40 : 14, gulf ? '#90b6be' : '#d5b388', 4);
      }
      antenna(0, -96, 22);
      break;
    }
    case 'twins': {
      for (const u of [-17, 17]) {
        shaft(u, 0, 26, 74, '#99b0bf', 4);
        for (let i = 0; i < 4; i++) shaft(u, -74 - i * 6, 24 - 5 * i, 6, '#9cbdc3', 4);
        antenna(u, -98, 15);
      }
      box(-8, -49, 16, 4, shadow);
      stroke(-9, -49, 9, -49, glint, 1);
      break;
    }
    case 'taipei': {
      shaft(0, 0, 25, 28, '#549698');
      for (let j = 0; j < 8; j++) {
        const y = -28 - j * 8.5;
        shape(
          [
            [-11, y],
            [-15, y - 9],
            [15, y - 9],
            [11, y],
          ],
          '#538b90',
          shadow,
        );
        stroke(-14, y - 8, 14, y - 8, glint, 1.6);
        box(-8, y - 6, 2, 4, pearl + 'a3');
      }
      shaft(0, -96, 12, 6, shadow);
      antenna(0, -102, 14);
      break;
    }
    case 'needle':
    case 'shanghai': {
      const pearlTower = kind === 'shanghai';
      for (const d of [-1, 1]) stroke(13 * d, 0, 2 * d, -89, '#e5dbc6', 4);
      stroke(0, 0, 0, -95, shadow, 4);
      antenna(0, -94, 22);
      if (pearlTower)
        for (const [y, r] of [
          [-36, 18],
          [-80, 12],
        ]) {
          ellipse(0, y, r, grad(y - r, y + r, '#f8d8bc', '#d66066', '#6d4264'));
          stroke(-r, y, r, y, light, 1.8);
        }
      else {
        ellipse(0, -79, 12, shadow, 9);
        stroke(-12, -79, 12, -79, light, 2.8);
        ellipse(0, -69, 13, '#dbbb96', 2);
      }
      break;
    }
    case 'gardens': {
      for (const u of [-38, 0, 38]) {
        shaft(u, 0, 25, 69, '#92adba', 4);
        shape(
          [
            [u - 11, -69],
            [u - 19, 0],
            [u - 10, 0],
          ],
          pearl,
          shadow,
        );
      }
      shape(
        [
          [-65, -76],
          [65, -76],
          [58, -68],
          [-54, -68],
        ],
        '#efc69b',
        deep,
      );
      stroke(-58, -76, 58, -76, '#436655', 3.8);
      break;
    }
    case 'harbour': {
      for (let i = 0; i < 5; i++) {
        const u = -62 + i * 23,
          top = -48 + Math.abs(2 - i) * 9;
        c.fillStyle = grad(top, 0, pearl, '#e7d9be');
        c.strokeStyle = shadow;
        c.lineWidth = 0.85;
        c.beginPath();
        c.moveTo(u, 0);
        c.quadraticCurveTo(u + 5, top * 0.6, u - 16, top);
        c.quadraticCurveTo(u + 23, top, u + 35, 0);
        c.fill();
        c.stroke();
        stroke(u - 15, top, u + 7, -2, edge, 1.3);
      }
      box(-66, -6, 136, 6, ochre);
      break;
    }
    case 'district':
      break;
  }
  c.restore();
}

// One facade viewed just off-centre, with a sunlit reveal, shaded return,
// interrupted rows of lit windows, and an occasional dormer or parapet.
function facade(
  b: Brush,
  x: number,
  foot: number,
  w: number,
  h: number,
  style: 'gable' | 'flat' | 'glass',
  tint: string,
) {
  const { p, night, deep, snowy, snow, ink, edge, box, stroke, shape, grad, pick, random } = b;
  const left = x - w / 2,
    right = x + w / 2,
    top = foot - h;
  const glass = style === 'glass';
  const step = glass ? 4 : 7;
  const shade = glass ? '#385366' : '#674c44';
  const crown = glass ? p.far : snowy ? snow : pick(['#ae5634', '#6b5a53', '#465d66', '#aa6a4a']);
  box(left, top, w, h, grad(top, foot, tint, night ? p.near : tint));
  box(x + w * 0.19, top, w * 0.31, h, shade + '85');
  stroke(left, foot, left, top, edge + 'd6', 1);
  stroke(right, foot, right, top, deep + '9b');
  if (style === 'gable') {
    shape(
      [
        [left - 1, top],
        [x - w * 0.12, top - w * 0.45],
        [right - w * 0.19, top - w * 0.45],
        [right + 1, top],
      ],
      crown,
      deep,
    );
    shape(
      [
        [left, top],
        [x - w * 0.12, top - w * 0.45],
        [x + w * 0.17, top],
      ],
      tint,
    );
    stroke(left - 1, top, x - w * 0.12, top - w * 0.45, crown, 1.65);
    stroke(x - w * 0.12, top - w * 0.45, x + w * 0.18, top, crown, 1.65);
    box(x - w * 0.19, top - w * 0.2, w * 0.11, w * 0.14, deep);
  } else {
    if (glass && random() > 0.55) {
      box(left + 2, top - 3, w * 0.65, 3, tint);
      stroke(x, top - 3, x, top - 6, deep, 0.88);
    }
    stroke(left, top, right, top, crown, 2.3);
    stroke(left, top + 1, right, top + 1, edge, 0.77);
  }
  for (let v = top + 2; v < foot - step + 1; v += step) {
    if (glass) stroke(left + 1, v, right - 1, v, shade + '5a', 1.4);
    for (let u = left + 2; u < right - 2; u += glass ? 3.5 : 5.2) {
      // Light changes pigment, never the silhouette or adjacent buildings.
      const glint = random();
      const lit = night && glint > 0.5;
      box(
        u,
        v,
        glass ? 1.7 : 2.7,
        step * 0.59,
        lit ? (glint > 0.8 ? '#ffe7a9' : '#ffbb58') : glass && glint > 0.44 ? edge + '99' : ink + 'ad',
      );
      if (!glass) stroke(u - 0.3, v + step * 0.62, u + 3, v + step * 0.62, '#f7e9cfaa', 0.75);
    }
  }
  if (!glass) {
    box(x - 4, foot - 7, 4, 7, deep);
    if (random() > 0.68) {
      box(left + 1, foot - 8, w * 0.66, 3, pick(['#aa4d33', '#305754', '#b37a38']));
      stroke(left + 1, foot - 5, x + w * 0.16, foot - 5, '#f8dec8');
    }
  }
}

function city(b: Brush) {
  const {
    c,
    p,
    country,
    region,
    layout,
    anchor,
    night,
    snowy,
    deep,
    edge,
    biome,
    soil,
    grad,
    stroke,
    ellipse,
    box,
    between,
    random,
    drift,
    pick,
    shape,
    tree,
    palm,
    layer,
  } = b;
  const key = country + '-' + region;
  const kind = landmark(country, region);
  const old = [
    'GB',
    'FR',
    'NL',
    'BE',
    'IT',
    'ES',
    'PT',
    'DK',
    'DE',
    'NO',
    'SE',
    'FI',
    'AT',
    'VA',
    'CH',
    'CZ',
    'PL',
    'UA',
    'LV',
    'EE',
    'LT',
    'IE',
    'HU',
    'SK',
    'HR',
    'GR',
    'RU',
    'LU',
    'BG',
    'RO',
    'MT',
    'SI',
    'IS',
    'BA',
    'RS',
  ].includes(country);
  const towers = [
    'HK',
    'MO',
    'SG',
    'US',
    'CA',
    'CN',
    'JP',
    'AE',
    'KR',
    'MY',
    'TW',
    'AU',
    'BR',
    'TH',
    'PA',
  ].includes(country);
  const castle = kind === 'osaka' || kind === 'nagoya';
  const desert = biome === 'arid';
  // Cold inland basins can be dry without supporting avenues of palms.
  const palms =
    biome === 'tropical' ||
    (desert && !['AF', 'IR', 'KZ', 'KG', 'TJ', 'UZ', 'TM', 'SY', 'JO', 'YE'].includes(country));
  const district = kind === 'district' && region !== '';
  const aside = district ? ((b.seed >>> 8) % 3) - 1 : 0;
  const foothills =
    district &&
    [
      'AF-KAB',
      'BO-L',
      'IR-23',
      'KG-GB',
      'KG-GO',
      'TJ-DU',
      'UZ-TK',
      'UZ-SA',
      'AM-ER',
      'AZ-GA',
      'GE-TB',
      'KR-27',
      'KZ-75',
      'TW-HSZ',
      'CR-SJ',
    ].includes(key);
  const harbour =
    ['fukuoka', 'harbour', 'gardens', 'istanbul', 'shanghai', 'westminster', 'manhattan'].includes(kind) ||
    ['HK', 'MO', 'SG'].includes(country) ||
    [
      'AE-AZ',
      'AE-SH',
      'AO-LUA',
      'AZ-BA',
      'BH-13',
      'CI-AB',
      'CV-PR',
      'EE-784',
      'GB-DND',
      'GB-SND',
      'GB-STH',
      'GH-AA',
      'GM-B',
      'GN-C',
      'GW-BS',
      'IL-TA',
      'JM-01',
      'KW-KU',
      'LT-20',
      'LY-BA',
      'LY-TB',
      'MT-60',
      'MU-PL',
      'MZ-MPM',
      'OM-MA',
      'PG-NCD',
      'QA-DA',
      'SN-DK',
      'TL-DI',
      'UY-MO',
      'VN-HP',
      'DK-101',
      'DK-84',
      'NO-03',
      'SE-AB',
      'FI-18',
      'PT-11',
      'CN-HK',
      'CN-MO',
      'NZ-AUK',
      'NZ-WGN',
      'AU-VIC',
      'PH-00',
      'TZ-02',
      'TR-34',
      'DE-HH',
      'CA-BC',
      'ID-JK',
      'US-IL',
      'GB-EDH',
    ].includes(key);
  const canal =
    ['paris', 'tokyo', 'osaka', 'dubai'].includes(kind) ||
    [
      'BD-13',
      'BE-VAN',
      'BY-HM',
      'CF-BGF',
      'CZ-10',
      'GB-NET',
      'GE-TB',
      'HU-SD',
      'IQ-BG',
      'KH-12',
      'KP-01',
      'LA-VT',
      'LT-15',
      'LT-57',
      'LV-RIX',
      'ML-BKO',
      'SI-061',
      'SI-070',
      'SK-BL',
      'SR-PM',
      'RU-SPE',
      'TH-10',
      'EG-C',
      'VN-SG',
      'VN-HN',
      'DE-BE',
      'KR-11',
      'CN-TJ',
      'CH-BS',
      'UA-30',
      'AT-9',
      'AR-C',
    ].includes(key);
  const quay = harbour ? layout !== 3 : canal && layout % 2 === 0;
  const boulevard = !quay && !castle && (district ? (layout + (b.seed >>> 14)) % 2 : layout % 2) === 1;
  const horizon = quay ? 153 : 150;
  const centre = (layout === 1 ? 308 : layout === 3 ? anchor - 15 : anchor - 51) + aside * 48;
  const pastel = ['#edcda2', '#f5e5bd', '#d47b58', '#babda7', '#e6b35f', '#f1ddbf'];
  const glass = ['#618798', '#95abb4', '#688692', '#e9c29c', '#6b899f', '#a7beb9'];
  const faces = old ? pastel : desert ? ['#f7ddaf', '#bc8761', '#ecd4a3', '#d4a16e'] : glass;

  if (foothills) {
    layer(30);
    for (let i = 0; i < 4; i++) {
      b.peak(64 + i * 156 + drift(21), 149, 139, between(65, 100), snowy || b.phase === 'winter');
    }
  }

  // Group buildings in clusters with breathing room around the focal point.
  // Keep a quieter, hazier second shoreline behind the closer rooftops.
  layer(31);
  for (let depth = 0; depth < 2; depth++) {
    const distant = depth === 0;
    c.save();
    c.globalAlpha = distant ? 0.59 : 1;
    for (let left = -10; left < 600;) {
      const w = between(10, distant ? 19 : 29),
        x = left + w / 2;
      const gap = kind === 'district' ? 1 : Math.min(1, Math.abs(centre - x) / 90);
      const group = 0.54 + 0.46 * Math.cos((x - 80) / 41);
      const rise = (old ? 19 : towers ? 63 : 34) * (distant ? 1 : 0.74);
      const h = 15 + gap * rise * (0.36 + 0.64 * group) * between(0.34, 1.28);
      if (distant) {
        box(left, horizon - h, w, h, grad(horizon - h, horizon, p.far, edge));
        stroke(left, horizon - h, left + w, horizon - h, edge, 0.7);
      } else {
        const style =
          old && !['IT', 'ES', 'GR', 'PT', 'VA'].includes(country)
            ? 'gable'
            : (towers && h > 28) || h > 44
              ? 'glass'
              : 'flat';
        facade(b, x, horizon, w, h, style, pick(faces));
      }
      left += w - between(0, 2);
    }
    c.restore();
  }
  if (kind === 'district') {
    // A recognisable district needn't have a named landmark. Bring one
    // group of roof lines forward, rather than adding an unrelated tower.
    for (let i = -2; i <= 2; i++) {
      const w = old ? 32 : 24;
      const scale = !district ? 1 : towers ? 1.1 : foothills ? 0.55 : 0.68 + (b.seed % 8) / 24;
      const h = (old ? 62 : 84) * scale - Math.abs(i) * (district ? 11 : 14) + drift(6);
      facade(b, centre + i * (w - 1), horizon, w, h, old ? 'gable' : desert ? 'flat' : 'glass', pick(faces));
    }
  } else {
    paintCentre(b, centre, horizon, kind, [0.93, 1.02, 0.82, 0.98][layout]);
  }
  layer(32);
  // A low avenue softens the bases of the buildings but leaves the
  // central silhouette readable on a small journal page.
  for (let x = 16; x < 596; x += between(11, 29)) {
    const h = Math.abs(x - centre) < 67 ? between(5, 11) : between(12, 29);
    if (palms && h > 19) palm(x, horizon, h);
    else tree(x, horizon, h);
  }
  stroke(0, horizon, 600, horizon, deep, 5);
  stroke(0, horizon - 2, 600, horizon - 2, edge, 1);
  layer(33);
  if (quay) {
    b.water(horizon + 3);
    if (night || b.sunset) {
      for (let i = 0; i < 23; i++) {
        const x = between(46, 554);
        const l = pick(['#ffe071', '#ffa145', '#fee4b1']);
        for (let row = 0; row < 14; row++) {
          const u = x + drift(1 + row * 0.73),
            v = horizon + 4 + row * between(1, 3);
          stroke(u, v, u + between(1, 6), v, l + (row < 5 ? 'e7' : '82'), between(0.65, 1.85));
        }
      }
    }
    layer(34);
    if (layout === 2 && harbour) b.sail(221, 190, 1.08);
    else launch(b, layout === 0 ? 214 : 296, 186, 0.82);
    // A mooring at the edge, out of the main line of sight.
    for (const x of [456, 516, 576]) {
      box(x - 3, 191, 6, 29, deep);
      ellipse(x, 191, 3.6, '#e3c39a', 1.25);
      if (x < 576) {
        c.beginPath();
        c.moveTo(x, 195);
        c.quadraticCurveTo(x + 30, 210, x + 60, 195);
        c.strokeStyle = deep;
        c.lineWidth = 1.6;
        c.stroke();
      }
    }
    shape(
      [
        [416, 217],
        [600, 203],
        [600, 241],
        [376, 241],
      ],
      '#695250',
      deep,
    );
    for (let j = 0; j < 7; j++) stroke(416 - j * 6, 217 + j * 3.4, 600, 203 + j * 3.4, '#f0be8796', 1.7);
  } else {
    // A street or park path, with converging paving seams and a pair of
    // lamps. The distance between trees grows toward the viewer.
    const vanishing = (layout === 3 ? 232 : 312) - aside * 53;
    const street = boulevard ? { left: 65, right: 550 } : { left: 143, right: 418 };
    const paving = snowy ? '#d6d8d5' : boulevard ? '#947d71' : '#d9af7c';
    box(0, horizon, 600, 95, grad(horizon, 240, soil, boulevard ? '#95796b' : deep));
    shape(
      [
        [vanishing - 9, horizon],
        [vanishing + 9, horizon],
        [street.right, 240],
        [street.left, 240],
      ],
      grad(horizon, 240, edge, paving),
      deep + '74',
    );
    for (let i = 0; i < 170; i++) {
      const v = between(154, 235),
        x = between(10, 590);
      stroke(x, v, x + between(2, 26), v + drift(0.9), i % 2 ? edge + '6b' : deep + '38', between(0.5, 2));
    }
    for (const sign of [-1, 1]) {
      const end = sign < 0 ? street.left : street.right;
      const line = (y: number) =>
        vanishing + sign * 9 + ((end - vanishing - sign * 9) * (y - horizon)) / (240 - horizon);
      if (boulevard) {
        stroke(vanishing + sign * 9, horizon, end, 240, edge, 2.5);
        stroke(vanishing + sign * 3, horizon, (end + vanishing) / 2, 240, deep + 'aa', 1.3);
      }
      for (let i = 0; i < 5; i++) {
        const y = 155 + 2.35 * i * i,
          x = line(y) + sign * (17 + i * 7);
        const height = (boulevard ? 24 : 20) + i * i * 4.6;
        ellipse(x + 11, y, 12 + i * 5, deep + '4f', 2.3);
        if (palms) palm(x, y, height);
        else tree(x, y, height);
      }
      const y = 181,
        x = line(y) + sign * 12;
      stroke(x, y, x, y - 49, deep, 2);
      stroke(x - 3, y, x + 3, y, deep, 2.8);
      box(x - 3, y - 52, 6, 8, deep);
      box(x - 2, y - 51, 4, 6, night ? '#ffdf84' : '#fff3d8');
      if (night) b.glow(x, y - 48, 11, '#ffe17bb0');
    }
  }
}

// The deck, abutments, piers and their reflections all meet the same waterline.
// Do not extrapolate the last arch past the bank.
function crossing(
  b: Brush,
  left: number,
  right: number,
  waterline: number,
  style: 'stone' | 'wood' | 'vermilion',
) {
  const { deep, night, edge, stroke, ellipse, shape, grad, box, glow } = b;
  const width = right - left;
  const count = style === 'vermilion' ? 2 : style === 'stone' ? 3 : 6;
  const span = width / count;
  const arch = style === 'stone';
  const red = style === 'vermilion';
  const height = arch ? 28 : red ? 22 : 16;
  const hue = arch ? '#ae8562' : red ? '#be4427' : '#855c3d';
  const arc = (x: number) =>
    waterline - height + (red ? 14 : arch ? 3 : 0) * ((x - (left + right) * 0.5) / (width * 0.5)) ** 2;
  for (let i = 0; i < count; i++) {
    const x = left + i * span,
      u = x + span;
    if (arch) {
      const stones: Point[] = [
        [x, arc(x)],
        [u, arc(u)],
        [u, waterline],
      ];
      const mid = x + span * 0.5;
      for (let j = 0; j <= 26; j++) {
        const angle = (Math.PI * j) / 26;
        stones.push([mid + Math.cos(angle) * (span * 0.5 - 5), waterline - Math.sin(angle) * (height - 9)]);
      }
      stones.push([x, waterline]);
      shape(stones, grad(waterline - height, waterline, '#dfbd8e', hue, '#775952'), deep, 1.12);
      for (let j = 3; j <= 29; j += 2) {
        const [a, v] = stones[j];
        stroke(a, v, a + (a - mid) * 0.12, v - 3, edge + 'cc', 1.2);
      }
      stroke(x + 2, arc(x) + 4, x + 2, waterline, '#54362b88', 4);
    } else {
      for (const [a, dir] of [
        [x, 1],
        [u, -1],
      ]) {
        const y = arc(a);
        stroke(a, y, a, waterline, deep, 3);
        stroke(a + 1, y, a + 1, waterline, hue, 1.3);
        stroke(a, y + (waterline - y) * 0.72, a + dir * 11, arc(a + dir * 11) + 1.2, deep, 1.6);
      }
    }
    if (i > 0) {
      ellipse(x, waterline + 1, arch ? 9 : 5, deep + '8c', 1.4);
      for (let j = 1; j < 8; j++) {
        const a = x + b.drift(3);
        stroke(
          a - 3,
          waterline + j * 1.35,
          a + 3,
          waterline + j * 1.35,
          j % 3 ? deep + '56' : edge + 'c4',
          1.35,
        );
      }
    }
  }

  const rail = red ? '#bd371d' : arch ? '#665445' : '#64472e';
  const n = count * (red ? 12 : 6);
  for (let j = 0; j < n; j++) {
    const x = left + (j * width) / n,
      u = x + width / n;
    stroke(x, arc(x), u, arc(u), deep, 4);
    stroke(x, arc(x) - 1.1, u, arc(u) - 1.1, hue, 2.2);
    stroke(x, arc(x) - 7, u, arc(u) - 7, rail, 1.65);
    if (red) stroke(x, arc(x) - 4, u, arc(u) - 4, rail, 1.15);
    stroke(x, arc(x) - 8, x, arc(x), rail, 1.2);
  }
  for (const x of [left, right]) {
    const y = arc(x);
    const side = x === left ? -1 : 1;
    const end = x + side * (arch ? 49 : 31);
    shape(
      [
        [x, y - 1],
        [end, waterline - 2],
        [x, waterline + 1],
      ],
      grad(y, waterline, hue, b.soil),
      deep + '9f',
    );
    stroke(x, y - 1, end, waterline - 2, b.snowy ? b.snow : '#dfbf94', 3.6);
    stroke(x, y, end, waterline - 1, deep, 0.85);
    box(x - 4, y - 1, 8, waterline - y + 2, deep);
    stroke(x, y - 15, x, y, deep, 2);
    ellipse(x, y - 15, 2.5, night ? '#ffdc7c' : '#fff6da', 3);
    if (night) glow(x, y - 15, 10, '#ffcd68ba');
  }
}

function river(b: Brush) {
  const {
    p,
    country,
    layout,
    phase,
    biome,
    relief,
    soil,
    deep,
    snowy,
    night,
    edge,
    layer,
    grad,
    shape,
    box,
    between,
    random,
    drift,
    pick,
    ellipse,
    stroke,
    tree,
    palm,
    fir,
    house,
  } = b;
  const horizon = 124;
  const dry = biome === 'arid';
  const lush = biome === 'tropical';
  const wide =
    relief === 'flat' ||
    ['BD', 'CG', 'CD', 'BR', 'TH', 'KH', 'LA', 'MM', 'VN', 'EG', 'IN', 'MZ'].includes(country);
  const gallery = [
    'FR',
    'DE',
    'AT',
    'BE',
    'GB',
    'IT',
    'IE',
    'CH',
    'PL',
    'CZ',
    'ES',
    'PT',
    'HU',
    'RS',
    'RO',
  ].includes(country);
  const east = ['JP', 'CN', 'TW', 'KR'].includes(country);
  const wet = phase === 'wet';
  const span = wide ? 1.2 : relief === 'alpine' ? 0.8 : 1;
  const curve = [36, -52, 47, -29][layout] * (wide ? 0.78 : 1);
  const channel = (y: number) => {
    const t = (y - horizon) / (240 - horizon);
    // Meanders foreshorten towards the vanishing point. Downstream widths
    // never go negative, including very shallow headwaters.
    const centre = 302 + curve * (0.72 + 0.42 * t) * Math.sin(8 * Math.sqrt(Math.max(0, t)) - 0.95);
    const half = (10 + 149 * t + 31 * t * t) * span * (wet ? 1.13 : 1);
    return { centre, half };
  };
  const bank = (y: number, side: number) => {
    const { centre, half } = channel(y);
    return centre + side * half;
  };
  const shores: [Point[], Point[]] = [[], []];
  layer(41);
  box(0, horizon, 600, 240 - horizon, grad(horizon, 237, p.far, soil, soil));
  for (let y = horizon; y <= 240; y += 2) {
    const left = bank(y, -1),
      right = bank(y, 1);
    shores[0].push([left + drift(1.4), y]);
    shores[1].push([right + drift(1.4), y]);
    for (let i = 0; i < 6; i++) {
      const x = random() < 0.5 ? between(0, left) : between(right, 600);
      stroke(
        x,
        y,
        x + between(3, 34),
        y + drift(2.6),
        pick([deep + '37', edge + '78', p.near + '57']),
        between(0.45, 3.4),
      );
    }
  }
  // A broad, shallow wash under the water defines both eroded banks.
  for (const bank of shores) shape(bank, '', snowy ? '#b6bdc3' : dry ? '#d5a768' : '#a99367', 9);
  const water = wide && (wet || dry) ? '#779c90' : p.water;
  shape(
    [...shores[0], ...[...shores[1]].reverse()],
    grad(horizon, 230, edge, water, night ? '#61778c' : '#a2c7bd'),
    deep + 'a5',
  );
  layer(42);
  for (let i = 0; i < 670; i++) {
    const y = between(horizon + 1, 227);
    const { centre, half } = channel(y);
    const x = centre + drift(half);
    const reflected = Math.abs(x - centre) > 0.73 * half;
    const length = Math.min(centre + half - x, (between(2, 14) * (y - horizon + 12)) / 58);
    const pigment = reflected ? deep + '6a' : pick([edge + 'd7', water + '8e', deep + '3f', '#fff4d7ae']);
    stroke(x, y, x + length, y + drift(0.4), pigment, between(0.2, 1.22));
  }

  const bridgeY = layout === 1 ? 160 : layout === 2 ? 168 : 164;
  const crossed = layout !== 3 && !(wide && (dry || lush) && layout !== 1);
  function growth(x: number, y: number, h: number) {
    if ((dry && country !== 'UZ') || (lush && random() < 0.32)) palm(x, y, h);
    else if (biome === 'boreal' || relief === 'alpine') fir(x, y, h);
    else tree(x, y, h);
  }
  layer(43);
  for (let x = 12; x < 590; x += between(8, 15)) {
    const h = between(8, lush ? 31 : 22);
    if (Math.abs(x - channel(horizon).centre) < 24 || (dry && random() < 0.4)) continue;
    growth(x, horizon + drift(2), h);
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 16; i++) {
      const y = 128 + i * 1.54;
      const x = bank(y, side) + side * between(16, 163);
      if (i === 4 || i === 11) {
        if (!lush || layout % 2 === 0) house(x, y, between(0.4, 0.65));
      } else if (!dry || i % 3 === 0) growth(x, y, between(13, 37));
    }
  }
  if (crossed) {
    const kind = east && layout !== 1 ? 'vermilion' : gallery && layout !== 2 ? 'stone' : 'wood';
    crossing(b, bank(bridgeY, -1) - 11, bank(bridgeY, 1) + 11, bridgeY, kind);
  }
  // A distant speck and a moored launch lead the eye back upstream.
  layer(44);
  if (!crossed) {
    const x = channel(152).centre;
    if (dry || country === 'EG') b.sail(x, 152, 0.56);
    else launch(b, x, 152, 0.31);
  }
  if (wide || layout === 2) {
    const x = channel(194).centre;
    if (country === 'EG') b.sail(x, 195, 0.86);
    else launch(b, x, 194, wide ? 0.64 : 0.46);
  }
  for (const side of [-1, 1]) {
    for (let y = 157; y < 219; y += 1.8) {
      const x = bank(y, side) + side * between(3, 21);
      const scale = (y - 134) / 45;
      if (dry || relief === 'alpine') {
        ellipse(x, y, between(2, 6) * scale, deep + 'a6', between(1, 3) * scale);
        stroke(x - 2, y - scale, x + 1, y - scale, edge, 1);
      } else {
        for (let i = 0; i < 6; i++) {
          const u = x + drift(3);
          stroke(
            u,
            y,
            u + drift(3),
            y - between(2, 8) * scale,
            pick([soil, p.near, deep, edge]),
            between(0.68, 1.4),
          );
        }
      }
    }
    for (let i = 0; i < 4; i++) {
      const y = 174 + i * 7;
      const x = bank(y, side) + side * (between(76, 112) - i * 4);
      if (x > 40 && x < 560 && (i !== 2 || !dry)) growth(x, y, between(43, 69) + i * 6);
    }
  }
}

export function paintTown(b: Brush) {
  if (b.scene === 'city') city(b);
  else river(b);
}
