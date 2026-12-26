import { Cloud, CloudFog, CloudLightning, CloudRain, CloudSnow, Leaf, Sun } from 'lucide-react';
import { weatherNames, type Weather } from '../server/place.mjs';
import './weather.css';

const icons = {
  auto: Leaf,
  clear: Sun,
  cloudy: Cloud,
  rain: CloudRain,
  snow: CloudSnow,
  fog: CloudFog,
  storm: CloudLightning,
};

export function weatherLabel(value?: Weather) {
  return value && value !== 'auto' ? weatherNames[value] : '';
}

export function WeatherChoice({ value, choose }: { value: Weather; choose: (value: Weather) => void }) {
  return (
    <div className="sky-choices" role="group" aria-label="天気">
      {(Object.keys(icons) as Weather[]).map((code) => {
        const Icon = icons[code];
        return (
          <button
            type="button"
            key={code}
            aria-pressed={value === code}
            title={code === 'auto' ? '季節に合わせた絵に戻す' : weatherNames[code]}
            onClick={() => choose(code)}
          >
            <Icon aria-hidden="true" size={18} strokeWidth={1.65} />
            {weatherNames[code]}
          </button>
        );
      })}
    </div>
  );
}
