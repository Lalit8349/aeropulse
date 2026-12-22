import { useId } from 'react';
import type { WeatherConditionIcon } from '../data/weatherData';

interface WeatherIllustration3DProps {
  icon: WeatherConditionIcon;
  className?: string;
}

/**
 * Soft matte 3D-shaded weather illustration inspired by sculpted crystal weather widgets.
 * Uses pure inline SVG radial/linear lighting and soft drop shadows so it scales sharply at any DPR.
 */
export function WeatherIllustration3D({
  icon,
  className = 'w-32 h-24',
}: WeatherIllustration3DProps) {
  const uid = useId().replace(/:/g, '');
  const id = (name: string) => `${uid}-${name}`;

  return (
    <svg
      viewBox="0 0 180 128"
      className={`${className} select-none overflow-visible`}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={id('sunSphere')} cx="38%" cy="32%" r="68%">
          <stop offset="0%" stopColor="#FFE98A" />
          <stop offset="48%" stopColor="#FFB81C" />
          <stop offset="100%" stopColor="#EA580C" />
        </radialGradient>

        <radialGradient id={id('sunGlow')} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FACC15" stopOpacity="0.6" />
          <stop offset="100%" stopColor="#FACC15" stopOpacity="0" />
        </radialGradient>

        <radialGradient id={id('cloudBody')} cx="42%" cy="24%" r="78%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="56%" stopColor="#E6F2FC" />
          <stop offset="88%" stopColor="#BDD8F0" />
          <stop offset="100%" stopColor="#A9CAE8" />
        </radialGradient>

        <radialGradient id={id('cloudPuffLeft')} cx="36%" cy="26%" r="74%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="58%" stopColor="#EAF4FD" />
          <stop offset="100%" stopColor="#B8D5EE" />
        </radialGradient>

        <radialGradient id={id('cloudPuffRight')} cx="45%" cy="26%" r="74%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="55%" stopColor="#E0EFFB" />
          <stop offset="100%" stopColor="#AFCFE9" />
        </radialGradient>

        <radialGradient id={id('cloudDark')} cx="42%" cy="22%" r="78%">
          <stop offset="0%" stopColor="#E7F0F9" />
          <stop offset="55%" stopColor="#B5C9DF" />
          <stop offset="100%" stopColor="#7C98B8" />
        </radialGradient>

        <linearGradient id={id('rainDropGrad')} x1="30%" y1="0%" x2="70%" y2="100%">
          <stop offset="0%" stopColor="#E3F7FF" />
          <stop offset="50%" stopColor="#7CD2FF" />
          <stop offset="100%" stopColor="#2F8ED9" />
        </linearGradient>

        <radialGradient id={id('moonGrad')} cx="35%" cy="28%" r="72%">
          <stop offset="0%" stopColor="#FFFDF0" />
          <stop offset="55%" stopColor="#EFE4C0" />
          <stop offset="100%" stopColor="#C8B98E" />
        </radialGradient>

        <filter id={id('soft3dShadow')} x="-25%" y="-25%" width="150%" height="165%">
          <feDropShadow dx="0" dy="10" stdDeviation="7" floodColor="#0F3559" floodOpacity="0.34" />
        </filter>

        <filter id={id('sunSoftShadow')} x="-30%" y="-30%" width="160%" height="160%">
          <feDropShadow dx="0" dy="6" stdDeviation="6" floodColor="#D48414" floodOpacity="0.32" />
        </filter>
      </defs>

      {icon === 'sunny' && (
        <g>
          <circle cx="90" cy="64" r="56" fill={`url(#${id('sunGlow')})`} />
          <circle cx="90" cy="64" r="36" fill={`url(#${id('sunSphere')})`} filter={`url(#${id('sunSoftShadow')})`} />
          <ellipse cx="77" cy="49" rx="14" ry="8" fill="#FFFFFF" opacity="0.34" transform="rotate(-24 77 49)" />
        </g>
      )}

      {icon === 'partly-cloudy' && (
        <g>
          <circle cx="116" cy="44" r="42" fill={`url(#${id('sunGlow')})`} />
          <circle cx="116" cy="45" r="29" fill={`url(#${id('sunSphere')})`} filter={`url(#${id('sunSoftShadow')})`} />
          <ellipse cx="106" cy="33" rx="10" ry="5.5" fill="#FFFFFF" opacity="0.34" transform="rotate(-24 106 33)" />
          <g filter={`url(#${id('soft3dShadow')})`}>
            <circle cx="77" cy="59" r="28" fill={`url(#${id('cloudBody')})`} />
            <circle cx="51" cy="75" r="21" fill={`url(#${id('cloudPuffLeft')})`} />
            <circle cx="111" cy="76" r="20" fill={`url(#${id('cloudPuffRight')})`} />
            <rect x="30" y="65" width="101" height="31" rx="15.5" fill={`url(#${id('cloudBody')})`} />
            <ellipse cx="69" cy="41" rx="11" ry="4.5" fill="#FFFFFF" opacity="0.65" transform="rotate(-14 69 41)" />
            <ellipse cx="45" cy="61" rx="7" ry="3" fill="#FFFFFF" opacity="0.45" transform="rotate(-18 45 61)" />
          </g>
        </g>
      )}

      {icon === 'cloudy' && (
        <g filter={`url(#${id('soft3dShadow')})`}>
          <g opacity="0.88" transform="translate(30 -10) scale(0.84)">
            <circle cx="78" cy="56" r="25" fill={`url(#${id('cloudDark')})`} />
            <circle cx="55" cy="70" r="19" fill={`url(#${id('cloudDark')})`} />
            <circle cx="106" cy="71" r="18" fill={`url(#${id('cloudDark')})`} />
            <rect x="36" y="61" width="88" height="28" rx="14" fill={`url(#${id('cloudDark')})`} />
          </g>
          <g transform="translate(-4 8)">
            <circle cx="77" cy="59" r="28" fill={`url(#${id('cloudBody')})`} />
            <circle cx="51" cy="75" r="21" fill={`url(#${id('cloudPuffLeft')})`} />
            <circle cx="111" cy="76" r="20" fill={`url(#${id('cloudPuffRight')})`} />
            <rect x="30" y="65" width="101" height="31" rx="15.5" fill={`url(#${id('cloudBody')})`} />
            <ellipse cx="69" cy="41" rx="11" ry="4.5" fill="#FFFFFF" opacity="0.6" transform="rotate(-14 69 41)" />
          </g>
        </g>
      )}

      {icon === 'rainy' && (
        <g>
          <g filter={`url(#${id('soft3dShadow')})`} transform="translate(8 -6)">
            <circle cx="77" cy="54" r="27" fill={`url(#${id('cloudDark')})`} />
            <circle cx="51" cy="70" r="20" fill={`url(#${id('cloudDark')})`} />
            <circle cx="111" cy="71" r="19" fill={`url(#${id('cloudDark')})`} />
            <rect x="31" y="60" width="99" height="30" rx="15" fill={`url(#${id('cloudDark')})`} />
            <ellipse cx="69" cy="37" rx="10" ry="4" fill="#FFFFFF" opacity="0.45" transform="rotate(-14 69 37)" />
          </g>
          {[
            { cx: 58, cy: 96 },
            { cx: 88, cy: 103 },
            { cx: 118, cy: 95 },
          ].map((drop) => (
            <path
              key={drop.cx}
              d={`M ${drop.cx} ${drop.cy - 9} C ${drop.cx + 7} ${drop.cy + 1}, ${drop.cx + 6} ${drop.cy + 9}, ${drop.cx} ${drop.cy + 9} C ${drop.cx - 6} ${drop.cy + 9}, ${drop.cx - 7} ${drop.cy + 1}, ${drop.cx} ${drop.cy - 9} Z`}
              fill={`url(#${id('rainDropGrad')})`}
              filter={`url(#${id('soft3dShadow')})`}
            />
          ))}
        </g>
      )}

      {icon === 'clear-night' && (
        <g>
          <circle cx="88" cy="64" r="46" fill="#B6CEFF" opacity="0.16" />
          <g filter={`url(#${id('soft3dShadow')})`}>
            <path d="M 103 28 A 34 34 0 1 0 124 88 A 27 27 0 1 1 103 28 Z" fill={`url(#${id('moonGrad')})`} />
          </g>
          <path d="M 126 36 L 128 42 L 134 44 L 128 46 L 126 52 L 124 46 L 118 44 L 124 42 Z" fill="#FFF7D6" opacity="0.92" />
          <circle cx="136" cy="62" r="2.6" fill="#FFF7D6" opacity="0.82" />
          <circle cx="48" cy="36" r="2.2" fill="#E3ECFF" opacity="0.72" />
        </g>
      )}
    </svg>
  );
}
