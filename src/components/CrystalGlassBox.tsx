import type { ReactNode } from 'react';
import type { WeatherConditionIcon } from '../data/weatherData';

interface CrystalGlassBoxProps {
  children: ReactNode;
  icon?: WeatherConditionIcon;
  droplets?: boolean;
  className?: string;
  contentClassName?: string;
}

const DROPLET_POSITIONS = [
  { top: '8%', left: '12%', w: 12, h: 11, opacity: 0.72 },
  { top: '24%', left: '6%', w: 9, h: 8, opacity: 0.65 },
  { top: '62%', left: '7%', w: 8, h: 8, opacity: 0.58 },
  { top: '80%', left: '15%', w: 11, h: 10, opacity: 0.62 },
  { top: '12%', right: '11%', w: 10, h: 9, opacity: 0.74 },
  { top: '28%', right: '6%', w: 7, h: 6, opacity: 0.6 },
  { top: '56%', right: '6%', w: 14, h: 15, opacity: 0.8 },
  { top: '76%', right: '10%', w: 10, h: 9, opacity: 0.66 },
  { top: '6%', left: '72%', w: 7, h: 7, opacity: 0.56 },
];

/**
 * Thick beveled crystal-aqua squircle glass widget container with
 * specular edge reflections and optional 3D water droplets.
 */
export function CrystalGlassBox({
  children,
  icon = 'partly-cloudy',
  droplets = true,
  className = '',
  contentClassName = '',
}: CrystalGlassBoxProps) {
  const tintClass =
    icon === 'clear-night'
      ? 'crystal-glass-night'
      : icon === 'rainy'
      ? 'crystal-glass-rain'
      : icon === 'sunny'
      ? 'crystal-glass-sunny'
      : '';

  return (
    <div className={`crystal-glass-box ${tintClass} rounded-[44px] ${className}`}>
      {droplets &&
        DROPLET_POSITIONS.map((d, idx) => (
          <span
            key={idx}
            aria-hidden="true"
            className="glass-droplet"
            style={{
              top: d.top,
              left: d.left,
              right: d.right,
              width: `${d.w}px`,
              height: `${d.h}px`,
              opacity: d.opacity,
            }}
          />
        ))}
      <div className={`relative z-10 w-full h-full ${contentClassName}`}>{children}</div>
    </div>
  );
}
