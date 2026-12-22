import { useEffect, useMemo, useState } from 'react';
import { CloudRain, Flame, Sun, Wind } from 'lucide-react';
import type { CityWeatherData, TempUnit, WindUnit } from '../data/weatherData';
import { getEffectiveHourlyDetails, getNaqiHexColor } from '../utils/smartGuidance';
import { formatTempNumber, formatWind } from '../utils/weatherFormat';

type ChartMetric = 'naqi' | 'temp' | 'uv' | 'rain';

interface HourlyInsightChartsProps {
  city: CityWeatherData;
  tempUnit: TempUnit;
  windUnit?: WindUnit;
}

const TABS: { id: ChartMetric; label: string; Icon: typeof Wind }[] = [
  { id: 'naqi', label: 'NAQI & PM', Icon: Wind },
  { id: 'temp', label: 'Temp', Icon: Flame },
  { id: 'uv', label: 'UV Index', Icon: Sun },
  { id: 'rain', label: 'Rain %', Icon: CloudRain },
];

export function HourlyInsightCharts({
  city,
  tempUnit,
  windUnit = 'kmh',
}: HourlyInsightChartsProps) {
  const [metric, setMetric] = useState<ChartMetric>('naqi');
  const [selectedIdx, setSelectedIdx] = useState(0);

  useEffect(() => {
    setSelectedIdx(0);
  }, [city.id]);

  const series = useMemo(() => getEffectiveHourlyDetails(city).slice(0, 12), [city]);
  const safeIdx = Math.min(selectedIdx, Math.max(0, series.length - 1));
  const activePoint = series[safeIdx];

  const values = useMemo(() => {
    return series.map((s) => {
      if (metric === 'naqi') return s.naqi;
      if (metric === 'temp') return formatTempNumber(s.tempC, tempUnit);
      if (metric === 'uv') return s.uvIndex;
      return s.rainChance;
    });
  }, [metric, series, tempUnit]);

  const minVal = useMemo(() => {
    if (metric === 'rain' || metric === 'uv') return 0;
    const rawMin = Math.min(...values);
    if (metric === 'temp') {
      // Allow negative temperatures without clipping off the bottom of the SVG
      return Math.floor(rawMin - Math.max(2, Math.abs(rawMin) * 0.12));
    }
    return Math.max(0, Math.floor(rawMin * 0.85));
  }, [metric, values]);

  const maxVal = useMemo(() => {
    const rawMax = Math.max(...values);
    if (metric === 'rain') return Math.max(100, rawMax);
    if (metric === 'uv') return Math.max(10, Math.ceil(rawMax + 1));
    if (metric === 'naqi') return Math.max(80, Math.ceil(rawMax * 1.15));
    return Math.ceil(rawMax + 3);
  }, [metric, values]);

  const width = 640;
  const height = 180;
  const padX = 36;
  const padTop = 26;
  const padBottom = 34;
  const plotW = width - padX * 2;
  const plotH = height - padTop - padBottom;

  const points = series.map((s, i) => {
    const x = series.length === 1 ? width / 2 : padX + (i / (series.length - 1)) * plotW;
    const range = Math.max(1, maxVal - minVal);
    const y = padTop + (1 - (values[i] - minVal) / range) * plotH;
    return { x, y, val: values[i], slot: s };
  });

  const linePath = points
    .map((p, i) => {
      if (i === 0) return `M ${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
      const prev = points[i - 1];
      const cx = ((prev.x + p.x) / 2).toFixed(1);
      return `C ${cx} ${prev.y.toFixed(1)}, ${cx} ${p.y.toFixed(1)}, ${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
    })
    .join(' ');

  const areaPath =
    points.length > 0
      ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(height - padBottom).toFixed(
          1
        )} L ${points[0].x.toFixed(1)} ${(height - padBottom).toFixed(1)} Z`
      : '';

  const accentHex =
    metric === 'naqi'
      ? activePoint
        ? getNaqiHexColor(activePoint.naqi)
        : '#FCE57A'
      : metric === 'temp'
      ? '#FCE57A'
      : metric === 'uv'
      ? '#FB923C'
      : '#60A5FA';

  const gradId = `aero-chart-grad-${metric}`;

  return (
    <div className="rounded-[30px] crystal-glass-tile p-5 sm:p-6 flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <h3 className="font-display text-[18px] font-medium text-white">
            Hourly insights (next 12 hrs)
          </h3>
          {activePoint && (
            <span className="font-mono text-[12px] text-[#CBD5E1] tabular-nums">
              {activePoint.time} ·{' '}
              {metric === 'naqi' && (
                <>
                  <strong style={{ color: accentHex }}>NAQI {activePoint.naqi}</strong> · PM2.5{' '}
                  {activePoint.pm25} · PM10 {activePoint.pm10} µg/m³
                </>
              )}
              {metric === 'temp' && (
                <>
                  <strong className="text-butter">
                    {formatTempNumber(activePoint.tempC, tempUnit)}°{tempUnit}
                  </strong>{' '}
                  · {activePoint.condition}
                </>
              )}
              {metric === 'uv' && (
                <>
                  <strong className="text-[#FB923C]">UV {activePoint.uvIndex}</strong> ·{' '}
                  {activePoint.uvIndex >= 8
                    ? 'Very High'
                    : activePoint.uvIndex >= 6
                    ? 'High'
                    : activePoint.uvIndex >= 3
                    ? 'Moderate'
                    : 'Low'}
                </>
              )}
              {metric === 'rain' && (
                <>
                  <strong className="text-sky-300">{activePoint.rainChance}% chance</strong> · Wind{' '}
                  {formatWind(activePoint.windKmh, windUnit)}
                </>
              )}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 rounded-full fluid-glass-inset">
          {TABS.map(({ id, label, Icon }) => {
            const isActive = metric === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setMetric(id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-medium transition-all cursor-pointer whitespace-nowrap ${
                  isActive ? 'fluid-glass-pearl' : 'text-white/75 hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Responsive interactive SVG chart */}
      <div className="w-full overflow-x-auto pb-1">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full min-w-[460px] h-[180px] select-none"
          role="img"
          aria-label={`Hourly ${metric} forecast chart for ${city.name}`}
        >
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={accentHex} stopOpacity="0.38" />
              <stop offset="100%" stopColor={accentHex} stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {/* Subtle horizontal reference lines */}
          {[0, 0.5, 1].map((t) => {
            const y = padTop + t * plotH;
            return (
              <line
                key={t}
                x1={padX}
                y1={y}
                x2={width - padX}
                y2={y}
                stroke="rgba(255,255,255,0.08)"
                strokeDasharray="4 6"
              />
            );
          })}

          {metric === 'rain' || metric === 'uv' ? (
            points.map((p, i) => {
              const barW = Math.max(14, plotW / points.length - 16);
              const barH = Math.max(4, height - padBottom - p.y);
              const isSelected = i === safeIdx;
              const barColor =
                metric === 'uv'
                  ? p.val >= 8
                    ? '#F87171'
                    : p.val >= 6
                    ? '#FB923C'
                    : p.val >= 3
                    ? '#FCE57A'
                    : '#4ADE80'
                  : '#60A5FA';
              return (
                <g
                  key={`${p.slot.time}-${i}`}
                  onClick={() => setSelectedIdx(i)}
                  onMouseEnter={() => setSelectedIdx(i)}
                  className="cursor-pointer"
                >
                  {/* Full-height invisible touch target */}
                  <rect
                    x={p.x - Math.max(20, barW / 2 + 4)}
                    y={padTop}
                    width={Math.max(40, barW + 8)}
                    height={plotH + 28}
                    fill="transparent"
                  />
                  <rect
                    x={p.x - barW / 2}
                    y={height - padBottom - barH}
                    width={barW}
                    height={barH}
                    rx={8}
                    fill={barColor}
                    fillOpacity={isSelected ? 0.95 : 0.48}
                  />
                  {isSelected && (
                    <text
                      x={p.x}
                      y={height - padBottom - barH - 8}
                      textAnchor="middle"
                      fill="#FFFFFF"
                      fontSize="12"
                      fontFamily="'Spline Sans Mono', monospace"
                    >
                      {metric === 'rain' ? `${p.val}%` : p.val}
                    </text>
                  )}
                  <text
                    x={p.x}
                    y={height - 10}
                    textAnchor="middle"
                    fill={isSelected ? '#FFFFFF' : 'rgba(255,255,255,0.58)'}
                    fontSize="11"
                    fontFamily="'Spline Sans Mono', monospace"
                  >
                    {p.slot.time}
                  </text>
                </g>
              );
            })
          ) : (
            <>
              <path d={areaPath} fill={`url(#${gradId})`} />
              <path
                d={linePath}
                fill="none"
                stroke={accentHex}
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {points.map((p, i) => {
                const isSelected = i === safeIdx;
                const dotColor =
                  metric === 'naqi' ? getNaqiHexColor(p.slot.naqi) : '#FCE57A';
                return (
                  <g
                    key={`${p.slot.time}-${i}`}
                    onClick={() => setSelectedIdx(i)}
                    onMouseEnter={() => setSelectedIdx(i)}
                    className="cursor-pointer"
                  >
                    {/* Wide invisible touch target */}
                    <rect
                      x={p.x - 20}
                      y={padTop}
                      width={40}
                      height={plotH + 28}
                      fill="transparent"
                    />
                    {isSelected && (
                      <line
                        x1={p.x}
                        y1={p.y}
                        x2={p.x}
                        y2={height - padBottom}
                        stroke="rgba(255,255,255,0.22)"
                        strokeDasharray="3 4"
                      />
                    )}
                    <circle
                      cx={p.x}
                      cy={p.y}
                      r={isSelected ? 6 : 3.5}
                      fill={isSelected ? dotColor : '#0B0F17'}
                      stroke={dotColor}
                      strokeWidth={isSelected ? 2.5 : 2}
                    />
                    {(isSelected || i === 0 || i === points.length - 1 || i % 3 === 0) && (
                      <text
                        x={p.x}
                        y={p.y - 11}
                        textAnchor="middle"
                        fill={isSelected ? '#FFFFFF' : 'rgba(255,255,255,0.68)'}
                        fontSize={isSelected ? '12' : '11'}
                        fontWeight={isSelected ? '600' : '400'}
                        fontFamily="'Spline Sans Mono', monospace"
                      >
                        {metric === 'temp' ? `${p.val}°` : p.val}
                      </text>
                    )}
                    <text
                      x={p.x}
                      y={height - 10}
                      textAnchor="middle"
                      fill={isSelected ? '#FFFFFF' : 'rgba(255,255,255,0.55)'}
                      fontSize="11"
                      fontFamily="'Spline Sans Mono', monospace"
                    >
                      {p.slot.time}
                    </text>
                  </g>
                );
              })}
            </>
          )}
        </svg>
      </div>
    </div>
  );
}
