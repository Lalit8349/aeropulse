import type { AqiCategory, TempUnit, WindUnit } from '../data/weatherData';
import { getNaqiCategory } from './naqi';

export function formatTemp(tempC: number, unit: TempUnit, includeUnit = false): string {
  const value = unit === 'F' ? Math.round((tempC * 9) / 5 + 32) : Math.round(tempC);
  return includeUnit ? `${value}°${unit}` : `${value}°`;
}

export function formatTempNumber(tempC: number, unit: TempUnit): number {
  return unit === 'F' ? Math.round((tempC * 9) / 5 + 32) : Math.round(tempC);
}

export function formatWind(windKmh: number, unit: WindUnit): string {
  if (unit === 'mph') {
    return `${Math.round(windKmh * 0.621371)} mph`;
  }
  return `${Math.round(windKmh)} km/h`;
}

export function getAqiCategory(aqi: number): AqiCategory {
  return getNaqiCategory(aqi);
}

export function getAqiTextClass(category: AqiCategory): string {
  switch (category) {
    case 'Good':
      return 'text-[#34D399]';
    case 'Satisfactory':
      return 'text-[#A3E635]';
    case 'Moderate':
      return 'text-[#FACC15]';
    case 'Poor':
      return 'text-[#FB923C]';
    case 'Very Poor':
      return 'text-[#F87171]';
    case 'Severe':
      return 'text-[#C084FC]';
  }
}

export function getAqiBarBgClass(category: AqiCategory): string {
  switch (category) {
    case 'Good':
      return 'bg-[#34D399]';
    case 'Satisfactory':
      return 'bg-[#A3E635]';
    case 'Moderate':
      return 'bg-[#FACC15]';
    case 'Poor':
      return 'bg-[#FB923C]';
    case 'Very Poor':
      return 'bg-[#F87171]';
    case 'Severe':
      return 'bg-[#C084FC]';
  }
}

export function getAqiBadgeClasses(category: AqiCategory): string {
  switch (category) {
    case 'Good':
      return 'naqi-badge-good';
    case 'Satisfactory':
      return 'naqi-badge-satisfactory';
    case 'Moderate':
      return 'naqi-badge-moderate';
    case 'Poor':
      return 'naqi-badge-poor';
    case 'Very Poor':
      return 'naqi-badge-very-poor';
    case 'Severe':
      return 'naqi-badge-severe';
  }
}

export function getAqiStrokeDashoffset(aqi: number, circumference = 251): number {
  const ratio = Math.max(0.06, Math.min(1, aqi / 500));
  return Math.round(circumference * (1 - ratio));
}
