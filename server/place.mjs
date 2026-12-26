import { countries, regions, profile, terrainFor } from './atlas.mjs';
export { countries, regions };
export const scenes = {
  coast: '海岸',
  island: '島',
  mountain: '山',
  forest: '森',
  city: '都市',
  village: '町並み',
  desert: '砂漠',
  savanna: '草原',
  river: '川',
  polar: '氷原',
  fields: '田園',
  lake: '湖',
};
export const climates = {
  north: '北半球の四季',
  south: '南半球の四季',
  'monsoon-north': '雨季が5〜10月',
  'monsoon-south': '雨季が11〜4月',
  equatorial: '一年を通して緑',
};
export const phases = { spring: '春', summer: '夏', autumn: '秋', winter: '冬', wet: '雨季', dry: '乾季' };
export const lights = { morning: '朝', day: '昼', sunset: '夕暮れ', night: '夜' };
export const weatherNames = {
  auto: 'おまかせ',
  clear: '晴れ',
  cloudy: '曇り',
  rain: '雨',
  snow: '雪',
  fog: '霧',
  storm: '雷雨',
};
export function cleanWeather(value = 'auto') {
  if (typeof value !== 'string' || !Object.hasOwn(weatherNames, value))
    throw new Error('天気を選び直してください。');
  return value;
}
const countryMap = new Map(countries.map((c) => [c.code, c.name]));

export function cleanPlace(value) {
  if (value == null) return null;
  const {
    country,
    region = '',
    locality = '',
    scene = 'auto',
    climate = 'auto',
    light = 'day',
    variant = 0,
  } = value;
  if (
    !countryMap.has(country) ||
    typeof region !== 'string' ||
    (region && !regions(country).some((r) => r.code === region)) ||
    typeof locality !== 'string' ||
    locality.length > 60 ||
    /[\p{Cc}\p{Cf}]/u.test(locality) ||
    typeof scene !== 'string' ||
    (scene !== 'auto' && !Object.hasOwn(scenes, scene)) ||
    typeof climate !== 'string' ||
    (climate !== 'auto' && !Object.hasOwn(climates, climate)) ||
    typeof light !== 'string' ||
    !Object.hasOwn(lights, light) ||
    !Number.isSafeInteger(variant) ||
    variant < 0 ||
    variant > 9999
  )
    throw new Error('場所と風景の設定を確認してください。');
  return { country, region, locality: locality.trim(), scene, climate, light, variant };
}

export function placeLabel(place) {
  const { country, region, locality } = place;
  const area = region && regions(country).find((r) => r.code === region)?.name;
  return [countryMap.get(country), area, locality].filter(Boolean).join('・');
}

// Month lists for automatic mode only. A manually selected rainy season keeps
// the exact months shown on its control, even if the local default differs.
const wetMonths = {
  'JP-47': [5, 6, 8, 9],
  'US-HI': [11, 12, 1, 2, 3, 4],
  'AU-NT': [10, 11, 12, 1, 2, 3, 4],
  'IN-TN': [10, 11, 12],
  'IN-PY': [10, 11, 12],
  IN: [6, 7, 8, 9],
  KE: [3, 4, 5, 10, 11, 12],
  SO: [4, 5, 6, 10, 11, 12],
  TW: [5, 6, 7, 8, 9],
  'CN-TW': [5, 6, 7, 8, 9],
};

// Near the equator foliage may remain green all year. The calendar used in the
// yearbook still follows the hemisphere, independent of the greenery.
const southernEvergreen = new Set(
  `BI CD CG EC GA IO RW TK BR-AM BR-PA CO-AMA GQ-AN ID-BB ID-JA ID-KB ID-KS ID-KT ID-PA ID-PB ID-PD
   ID-PP ID-SS PE-AMA PE-LOR PE-MDD PE-SAM PE-UCA UG-101 UG-105 UG-110 UG-118 UG-122 UG-124 UG-402
   UG-404 UG-408 UG-411 UG-412 UG-414 UG-417 UG-425`.split(/\s+/),
);
const northernExceptions = new Set(
  'CD-BU CD-EQ CD-HU CD-IT CD-MO CD-NU CD-SU CG-7 CG-13 EC-C EC-E EC-I GA-1 GA-6 GA-9'.split(' '),
);

// A few location-specific drawings need a more precise label than the
// category name that appears in the override menu.
export function motifName({ country, region, scene }) {
  if (scene === 'desert' && country === 'JP' && region === '31') return '海辺の砂丘';
  if (scene === 'savanna' && ['MN', 'KZ'].includes(country)) return 'ステップ草原';
  return scenes[scene];
}

export function sceneFor(place, date, weather = 'auto') {
  cleanWeather(weather);
  const { country, region, locality, variant } = place;
  const defaults = profile(country, region);
  const climate = place.climate === 'auto' ? defaults.climate : place.climate;
  const scene = place.scene === 'auto' ? defaults.scene : place.scene;
  const month = Number(date.slice(5, 7));
  const code = country + '-' + region;
  const south =
    climate === 'south' ||
    climate === 'monsoon-south' ||
    (climate === 'equatorial' &&
      (southernEvergreen.has(code) || (southernEvergreen.has(country) && !northernExceptions.has(code))));
  const season = ['winter', 'spring', 'summer', 'autumn'][Math.floor(((month + (south ? 6 : 0)) % 12) / 3)];
  const metadata = terrainFor(country, region, scene, season, month);
  let phase = season;
  if (climate === 'equatorial') phase = 'wet';
  if (climate.startsWith('monsoon-')) {
    const months = place.climate === 'auto' ? (wetMonths[code] ?? wetMonths[country]) : undefined;
    const rainy = months ? months.includes(month) : (month >= 5 && month <= 10) !== south;
    phase = rainy ? 'wet' : 'dry';
  }

  // Landforms, buildings and framing stay put when the reader changes months.
  const key = [country, region, locality, variant].join('|');
  let seed = 2166136261;
  for (let i = 0; i < key.length; i++) seed = Math.imul(seed ^ key.charCodeAt(i), 16777619);
  return {
    country,
    region,
    month,
    layout: variant % 4,
    biome: metadata.biome,
    relief: metadata.relief,
    weather,
    // Snow on the ground may remain even under clear skies.
    snow: weather === 'snow' || (metadata.snow && !['wet', 'dry'].includes(phase)),
    rain:
      weather === 'auto'
        ? phase === 'wet' && climate !== 'equatorial'
        : weather === 'rain' || weather === 'storm',
    scene,
    phase,
    season,
    climate,
    light: place.light,
    seed: seed >>> 0,
  };
}
