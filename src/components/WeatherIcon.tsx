import { Cloud, CloudRain, CloudSun, Moon, Sun } from 'lucide-react';
import type { WeatherConditionIcon } from '../data/weatherData';

interface WeatherIconProps {
  icon: WeatherConditionIcon;
  className?: string;
  onLight?: boolean;
}

export function WeatherIcon({ icon, className = 'w-5 h-5', onLight = false }: WeatherIconProps) {
  switch (icon) {
    case 'sunny':
      return (
        <Sun
          className={`${className} ${onLight ? 'text-amber-600 fill-amber-400/35' : 'text-butter fill-butter/20'}`}
          aria-hidden="true"
        />
      );
    case 'partly-cloudy':
      return (
        <CloudSun
          className={`${className} ${onLight ? 'text-slate-700' : 'text-sky-100'}`}
          aria-hidden="true"
        />
      );
    case 'cloudy':
      return (
        <Cloud
          className={`${className} ${onLight ? 'text-slate-600' : 'text-slate-300'}`}
          aria-hidden="true"
        />
      );
    case 'rainy':
      return (
        <CloudRain
          className={`${className} ${onLight ? 'text-sky-600' : 'text-sky-300'}`}
          aria-hidden="true"
        />
      );
    case 'clear-night':
      return (
        <Moon
          className={`${className} ${onLight ? 'text-indigo-600 fill-indigo-400/20' : 'text-indigo-200'}`}
          aria-hidden="true"
        />
      );
  }
}
