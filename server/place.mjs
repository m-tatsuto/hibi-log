import { countries, regions, profile } from './atlas.mjs';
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

export function sceneFor(place, date) {
  const defaults = profile(place.country, place.region);
  const climate = place.climate === 'auto' ? defaults.climate : place.climate;
  const scene = place.scene === 'auto' ? defaults.scene : place.scene;
  const month = Number(date.slice(5, 7));
  const rainy = month >= 5 && month <= 10;
  const shift = climate === 'south' || climate === 'monsoon-south' ? 6 : 0;
  const season = ['winter', 'spring', 'summer', 'autumn'][Math.floor(((month + shift) % 12) / 3)];
  const phase =
    climate === 'equatorial'
      ? 'wet'
      : climate.startsWith('monsoon-')
        ? rainy === (climate === 'monsoon-north')
          ? 'wet'
          : 'dry'
        : season;
  const key = [place.country, place.region, place.locality, month, place.variant].join('|');
  let seed = 2166136261;
  for (let i = 0; i < key.length; i++) seed = Math.imul(seed ^ key.charCodeAt(i), 16777619);
  return {
    country: place.country,
    region: place.region,
    scene,
    phase,
    season,
    climate,
    light: place.light,
    seed: seed >>> 0,
  };
}
