import type { Season } from '../src/season';
export type Scene =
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
export type Climate = 'north' | 'south' | 'monsoon-north' | 'monsoon-south' | 'equatorial';
export type Phase = Season | 'wet' | 'dry';
export type Biome = 'tropical' | 'mild' | 'temperate' | 'boreal' | 'arid' | 'polar';
export type Relief = 'flat' | 'hills' | 'alpine';
export type Weather = 'auto' | 'clear' | 'cloudy' | 'rain' | 'snow' | 'fog' | 'storm';
export const weatherNames: Record<Weather, string>;
export function cleanWeather(value?: unknown): Weather;
export type Light = 'morning' | 'day' | 'sunset' | 'night';
export type Place = {
  country: string;
  region: string;
  locality: string;
  scene: Scene | 'auto';
  climate: Climate | 'auto';
  light: Light;
  variant: number;
};
export const countries: { code: string; name: string; english: string }[];
export function regions(country: string): { code: string; name: string }[];
export const scenes: Record<Scene, string>;
export const climates: Record<Climate, string>;
export const phases: Record<Phase, string>;
export const lights: Record<Light, string>;
export function placeLabel(place: Place): string;
export function cleanPlace(place: Partial<Place>): Place;
export function motifName(view: { country: string; region: string; scene: Scene }): string;
export function sceneFor(
  place: Place,
  date: string,
  weather?: Weather,
): {
  weather: Weather;
  country: string;
  region: string;
  scene: Scene;
  phase: Phase;
  season: Season;
  climate: Climate;
  light: Light;
  seed: number;
  month: number;
  layout: number;
  biome: Biome;
  relief: Relief;
  snow: boolean;
  rain: boolean;
};
