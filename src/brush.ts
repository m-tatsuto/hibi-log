import type { Scene, Phase, Light } from '../server/place.mjs';
export type Point = [number, number];
export type Paint = string | CanvasGradient;
export type Brush = {
  c: CanvasRenderingContext2D;
  p: {
    sky: string;
    haze: string;
    far: string;
    near: string;
    dark: string;
    grass: string;
    sun: string;
    water: string;
    leaf: string[];
  };
  scene: Scene;
  phase: Phase;
  light: Light;
  seed: number;
  country: string;
  region: string;
  biome: 'tropical' | 'mild' | 'temperate' | 'boreal' | 'arid' | 'polar';
  relief: 'flat' | 'hills' | 'alpine';
  anchor: number;
  sun: number;
  layout: number;
  month: number;
  night: boolean;
  sunset: boolean;
  dawn: boolean;
  snowy: boolean;
  evergreen: boolean;
  tropical: boolean;
  eaves: boolean;
  north: boolean;
  sand: boolean;
  edge: string;
  soil: string;
  deep: string;
  snow: string;
  warm: string;
  ink: string;
  green: string[];
  layer: (n: number) => void;
  random: () => number;
  between: (lo: number, hi: number) => number;
  drift: (n: number) => number;
  pick: (a: string[]) => string;
  grad: (a: number, b: number, ...colors: string[]) => CanvasGradient;
  ellipse: (x: number, y: number, rx: number, color: Paint, ry?: number, angle?: number) => void;
  box: (x: number, y: number, w: number, h: number, color: Paint) => void;
  stroke: (x: number, y: number, u: number, v: number, color: Paint, w?: number) => void;
  shape: (points: Point[], color: Paint, outline?: string, weight?: number) => void;
  jagged: (points: Point[], amount?: number) => Point[];
  glow: (x: number, y: number, r: number, color: string) => void;
  band: (
    points: Point[],
    hue: Paint,
    bottom: number,
    rough: number,
    accent?: string,
    shadow?: string,
  ) => Point[];
  ridge: (y: number, h: number, color: string, to?: number) => void;
  peak: (x: number, y: number, w: number, h: number, frozen: boolean) => void;
  foliage: (x: number, y: number, r: number, colors?: string[], flat?: number) => void;
  tree: (x: number, y: number, h: number, wide?: boolean) => void;
  fir: (x: number, y: number, h: number, hue?: string) => void;
  palm: (x: number, y: number, h: number) => void;
  house: (x: number, y: number, s: number) => void;
  water: (y: number, hue?: string) => void;
  sail: (x: number, y: number, s: number) => void;
  snowCone: (x: number, y: number) => void;
  pavilion: (x: number, y: number) => void;
};
