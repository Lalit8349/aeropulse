import { useEffect, useRef, useState } from 'react';
import {
  Columns2,
  Droplets,
  Eye,
  HeartPulse,
  Moon,
  RefreshCw,
  Share2,
  ShieldCheck,
  Sparkles,
  Sunrise,
  Wind,
} from 'lucide-react';
import type { AqiCategory, CityWeatherData, TempUnit, WindUnit } from '../data/weatherData';
import {
  findBestOutdoorWindows,
  getHealthGuidance,
} from '../utils/smartGuidance';
import {
  formatTemp,
  formatTempNumber,
  formatWind,
  getAqiBadgeClasses,
  getAqiBarBgClass,
  getAqiCategory,
  getAqiStrokeDashoffset,
  getAqiTextClass,
} from '../utils/weatherFormat';
import { HourlyInsightCharts } from './HourlyInsightCharts';
import { LiquidGlass3DCard } from './LiquidGlass3DCard';
import { WeatherIcon } from './WeatherIcon';
import { WeatherScene3D } from './WeatherScene3D';

interface WeatherViewProps {
  city: CityWeatherData;
  tempUnit: TempUnit;
  windUnit: WindUnit;
  onRefreshLive?: () => void;
  isRefreshing?: boolean;
  onOpenCompare?: () => void;
  onOpenShare?: () => void;
}

const NAQI_SCALE: { category: AqiCategory; range: string }[] = [
  { category: 'Good', range: '0–50' },
  { category: 'Satisfactory', range: '51–100' },
  { category: 'Moderate', range: '101–200' },
  { category: 'Poor', range: '201–300' },
  { category: 'Very Poor', range: '301–400' },
  { category: 'Severe', range: '401–500' },
];

export function WeatherView({
  city,
  tempUnit,
  windUnit,
  onRefreshLive,
  isRefreshing = false,
  onOpenCompare,
  onOpenShare,
}: WeatherViewProps) {
  const heroTiltRef = useRef({ x: 0, y: 0 });
  const [selectedDayIdx, setSelectedDayIdx] = useState(0);
  const [selectedBarIdx, setSelectedBarIdx] = useState(Math.max(0, city.aqiTrend.length - 1));

  useEffect(() => {
    setSelectedDayIdx(0);
    setSelectedBarIdx(Math.max(0, city.aqiTrend.length - 1));
  }, [city.id, city.aqiTrend.length]);

  const aqiCategory = city.naqiCategory ?? getAqiCategory(city.aqi);
  const aqiTextClass = getAqiTextClass(aqiCategory);
  const dashOffset = getAqiStrokeDashoffset(city.aqi, 251);
  const maxTrend = Math.max(...city.aqiTrend.map((p) => p.value), 60);
  const activeBar = city.aqiTrend[Math.min(selectedBarIdx, city.aqiTrend.length - 1)] ?? city.aqiTrend[0];
  const selectedDay = city.daily[selectedDayIdx] ?? city.daily[0];
  const outdoorPlan = findBestOutdoorWindows(city);
  const healthItems = getHealthGuidance(city);

  return (
    <section
      id="panel-weather"
      role="tabpanel"
      aria-labelledby="dock-tab-weather"
      className="flex flex-col gap-5 sm:gap-6 animate-view-enter"
    >
      {/* Action strip */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-col">
          <h2 className="font-display text-[24px] sm:text-[28px] leading-tight text-white">
            {city.name} forecast &amp; air health
          </h2>
          <span className="text-[12px] text-[#CBD5E1]">{city.aqiUpdatedAt}</span>
        </div>
        <div className="flex items-center gap-2">
          {onOpenCompare && (
            <button
              type="button"
              onClick={onOpenCompare}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full fluid-glass-pill text-[12px] font-medium text-white hover:text-butter cursor-pointer"
            >
              <Columns2 className="w-3.5 h-3.5 text-butter" aria-hidden="true" />
              <span>Compare</span>
            </button>
          )}
          {onOpenShare && (
            <button
              type="button"
              onClick={onOpenShare}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full fluid-glass-butter text-[12px] font-semibold cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Share card</span>
            </button>
          )}
        </div>
      </div>
      {/* Top Row: Crystal Glass Weather Box & CPCB NAQI Glass Box */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <LiquidGlass3DCard
          icon={city.icon}
          droplets
          tiltRef={heroTiltRef}
          className="lg:col-span-7 flex"
          contentClassName="p-6 sm:p-7 flex flex-col justify-between gap-6"
        >
          <div className="flex items-center justify-between gap-4">
            <div className="flex flex-col gap-1 min-w-0">
              <span className="text-[13px] text-sky-100/85 truncate">
                {city.locationPinLabel}
                {city.subtitle ? ` · ${city.subtitle}` : ` · ${city.countryCode}`}
              </span>
              <div className="flex items-baseline gap-2.5 flex-wrap">
                <span className="font-display text-[60px] sm:text-[72px] leading-none font-normal text-white drop-shadow-[0_3px_14px_rgba(12,42,74,0.45)] tabular-nums">
                  {formatTempNumber(city.tempC, tempUnit)}°
                </span>
                <span className="font-display text-[20px] sm:text-[22px] text-white/90">
                  {tempUnit} · {city.condition}
                </span>
              </div>
              <span className="text-[14px] text-sky-100/90 tabular-nums">
                Real feel {formatTemp(city.feelsLikeC, tempUnit, true)} · High{' '}
                {formatTemp(city.highC, tempUnit)} · Low {formatTemp(city.lowC, tempUnit)}
              </span>
            </div>
            <WeatherScene3D
              icon={city.icon}
              tiltRef={heroTiltRef}
              className="w-36 h-28 sm:w-44 sm:h-36 shrink-0"
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-white/20">
            <div className="flex flex-col gap-1">
              <span className="inline-flex items-center gap-1.5 text-[12px] text-sky-100/80">
                <Wind className="w-3.5 h-3.5" aria-hidden="true" />
                Wind
              </span>
              <span className="text-[15px] font-medium text-white tabular-nums">
                {formatWind(city.windKmh, windUnit)} {city.windDir}
              </span>
            </div>
            <div className="flex flex-col gap-1">
              <span className="inline-flex items-center gap-1.5 text-[12px] text-sky-100/80">
                <Droplets className="w-3.5 h-3.5" aria-hidden="true" />
                Humidity
              </span>
              <span className="text-[15px] font-medium text-white tabular-nums">
                {city.humidity}%
              </span>
            </div>
            <div className="flex flex-col gap-1">
              <span className="inline-flex items-center gap-1.5 text-[12px] text-sky-100/80">
                <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                Visibility
              </span>
              <span className="text-[15px] font-medium text-white tabular-nums">
                {windUnit === 'mph'
                  ? `${Math.round(city.visibilityKm * 0.621371)} mi`
                  : `${city.visibilityKm} km`}
              </span>
            </div>
            <div className="flex flex-col gap-1">
              <span className="inline-flex items-center gap-1.5 text-[12px] text-sky-100/80">
                <Sunrise className="w-3.5 h-3.5 text-butter" aria-hidden="true" />
                Sunrise
              </span>
              <span className="text-[14px] font-medium text-white tabular-nums whitespace-nowrap">
                {city.sunrise}
              </span>
            </div>
          </div>
        </LiquidGlass3DCard>

        {/* CPCB NAQI Gauge Glass Card */}
        <div className="lg:col-span-5 rounded-[36px] crystal-glass-tile p-6 sm:p-7 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[15px] font-medium text-white">National Air Quality (NAQI)</span>
            <div className="flex items-center gap-2">
              {onRefreshLive && (
                <button
                  type="button"
                  onClick={onRefreshLive}
                  disabled={isRefreshing}
                  aria-label="Refresh NAQI"
                  className="w-8 h-8 rounded-full flex items-center justify-center fluid-glass-pill text-white hover:text-butter cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} aria-hidden="true" />
                </button>
              )}
              <span
                className={`px-3 py-1 rounded-full text-[12px] font-medium whitespace-nowrap ${getAqiBadgeClasses(
                  aqiCategory
                )}`}
              >
                {aqiCategory}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-5">
            <div className="relative w-24 h-24 flex items-center justify-center shrink-0">
              <svg className="w-24 h-24 -rotate-90" viewBox="0 0 100 100" aria-hidden="true">
                <circle
                  cx="50"
                  cy="50"
                  r="40"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="8"
                  className="text-white/10"
                />
                <circle
                  cx="50"
                  cy="50"
                  r="40"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="8"
                  strokeDasharray="251"
                  strokeDashoffset={dashOffset}
                  strokeLinecap="round"
                  className={`transition-[stroke-dashoffset] duration-300 ${aqiTextClass}`}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-display text-[26px] leading-none text-white tabular-nums">
                  {city.aqi}
                </span>
                <span className="text-[11px] text-[#CBD5E1]">NAQI</span>
              </div>
            </div>

            <div className="flex flex-col gap-1 min-w-0">
              <p className="text-[14px] font-medium text-white leading-snug">{city.aqiMessage}</p>
              <p className="text-[12px] text-[#CBD5E1] leading-snug">{city.aqiDescription}</p>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#94A3B8]">
                {city.dominantPollutant && (
                  <span>
                    Dominant:{' '}
                    <strong className="text-white font-mono">{city.dominantPollutant}</strong>
                  </span>
                )}
                <span aria-hidden="true">·</span>
                <span className="font-mono text-[11px]">{city.aqiUpdatedAt}</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-3 border-t border-white/[0.1] text-[12px]">
            <div className="flex flex-col gap-0.5">
              <span className="text-[#94A3B8]">Exercise</span>
              <span className="text-white font-medium truncate">{city.outdoorExercise}</span>
            </div>
            <div className="flex flex-col gap-0.5">
              <span className="text-[#94A3B8]">Ventilation</span>
              <span className="text-white font-medium truncate">{city.ventilation}</span>
            </div>
            <div className="flex flex-col gap-0.5">
              <span className="text-[#94A3B8]">Mask</span>
              <span className="text-white font-medium truncate">{city.maskAdvisory}</span>
            </div>
          </div>
        </div>
      </div>

      {/* 6-tier CPCB NAQI Reference Legend */}
      <div className="rounded-[26px] crystal-glass-tile px-4 py-3.5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        {NAQI_SCALE.map((tier) => {
          const isActive = tier.category === aqiCategory;
          return (
            <div
              key={tier.category}
              className={`rounded-xl px-3 py-2 flex flex-col gap-1 transition-all ${
                isActive
                  ? 'fluid-glass-pill border-white/45'
                  : 'fluid-glass-inset opacity-75'
              }`}
            >
              <div className="flex items-center gap-1.5">
                <span
                  className={`w-2 h-2 rounded-full shrink-0 ${getAqiBarBgClass(tier.category)}`}
                  aria-hidden="true"
                />
                <span className="text-[12px] font-medium text-white truncate">
                  {tier.category}
                </span>
              </div>
              <span className="font-mono text-[11px] text-[#94A3B8] tabular-nums">
                {tier.range}
              </span>
            </div>
          );
        })}
      </div>

      {/* Hourly Forecast Row */}
      {city.hourly.length > 0 && (
        <div className="rounded-[30px] crystal-glass-tile p-5 sm:p-6 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-[18px] font-medium text-white">Hourly forecast</h3>
            <span className="inline-flex items-center gap-1.5 text-[12px] text-[#CBD5E1]">
              <Moon className="w-3.5 h-3.5 text-butter" aria-hidden="true" />
              Sunset {city.sunset}
            </span>
          </div>
          <div className="grid grid-flow-col auto-cols-[minmax(68px,1fr)] sm:grid-flow-row sm:grid-cols-5 gap-2.5 overflow-x-auto no-scrollbar pb-0.5">
            {city.hourly.map((slot, idx) => (
              <div
                key={slot.time}
                className={`rounded-2xl p-3 sm:p-4 flex flex-col items-center gap-2 transition-colors ${
                  idx === 0 ? 'fluid-glass-pearl' : 'fluid-glass-inset text-white'
                }`}
              >
                <span
                  className={`font-mono text-[12px] tabular-nums whitespace-nowrap ${
                    idx === 0 ? 'text-[#0F172A]/75 font-medium' : 'text-[#CBD5E1]'
                  }`}
                >
                  {slot.time}
                </span>
                <WeatherIcon icon={slot.icon} onLight={idx === 0} className="w-5 h-5" />
                <span className="font-display text-[20px] leading-none tabular-nums">
                  {formatTemp(slot.tempC, tempUnit)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Best Time to Go Outside + Personalized Health & Protection Tips */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-5 rounded-[30px] crystal-glass-tile p-5 sm:p-6 flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <h3 className="font-display text-[18px] font-medium text-white inline-flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#4ADE80]" aria-hidden="true" />
              <span>Best time to go outside</span>
            </h3>
            <p className="text-[13px] text-[#CBD5E1] leading-snug">{outdoorPlan.headline}</p>
          </div>
          <div className="flex flex-col gap-2.5">
            {outdoorPlan.topWindows.map((win, idx) => (
              <div
                key={`${win.time}-${idx}`}
                className={`p-3.5 rounded-2xl flex items-center justify-between gap-3 ${
                  idx === 0 ? 'fluid-glass-pill border-[#4ADE80]/40' : 'fluid-glass-inset'
                }`}
              >
                <div className="flex flex-col min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-display text-[16px] text-white font-medium">
                      {win.time}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                        win.label === 'Optimal'
                          ? 'bg-[#4ADE80]/20 text-[#4ADE80]'
                          : win.label === 'Great'
                          ? 'bg-[#A3E635]/20 text-[#A3E635]'
                          : win.label === 'Fair'
                          ? 'bg-butter/20 text-butter'
                          : 'bg-[#F87171]/20 text-[#FCA5A5]'
                      }`}
                    >
                      {win.label}
                    </span>
                  </div>
                  <span className="text-[11px] text-[#94A3B8] truncate">
                    {win.reason} · {formatTemp(win.tempC, tempUnit, true)} · NAQI {win.naqi}
                  </span>
                </div>
                <div className="flex flex-col items-end shrink-0 tabular-nums">
                  <span className="font-display text-[22px] leading-none text-white">
                    {win.score}
                  </span>
                  <span className="text-[9px] text-[#94A3B8]">score</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-7 rounded-[30px] crystal-glass-tile p-5 sm:p-6 flex flex-col gap-4">
          <h3 className="font-display text-[18px] font-medium text-white inline-flex items-center gap-2">
            <HeartPulse className="w-4 h-4 text-butter" aria-hidden="true" />
            <span>Health &amp; protection tips</span>
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {healthItems.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl fluid-glass-inset p-4 flex flex-col gap-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[12px] text-[#CBD5E1]">
                    <ShieldCheck
                      className={`w-3.5 h-3.5 shrink-0 ${
                        item.tone === 'good'
                          ? 'text-[#4ADE80]'
                          : item.tone === 'moderate'
                          ? 'text-butter'
                          : 'text-[#F87171]'
                      }`}
                      aria-hidden="true"
                    />
                    {item.title}
                  </span>
                </div>
                <span className="text-[14px] font-semibold text-white">{item.status}</span>
                <p className="text-[12px] text-[#CBD5E1] leading-snug">{item.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Interactive Hourly Charts (NAQI & PM, Temp, UV, Rain %) */}
      <HourlyInsightCharts city={city} tempUnit={tempUnit} windUnit={windUnit} />

      {/* Pollutants + 24h NAQI Trend */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-6 grid grid-cols-2 sm:grid-cols-3 gap-3">
          {city.pollutants.map((item) => (
            <div
              key={item.name}
              title={item.guideline}
              className="rounded-2xl crystal-glass-tile p-4 flex flex-col justify-between gap-2"
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-[12px] text-[#CBD5E1]">{item.name}</span>
                <span className="text-[10px] font-mono text-[#94A3B8]">{item.unit}</span>
              </div>
              <span className="font-display text-[28px] leading-none text-white tabular-nums">
                {item.value}
              </span>
              <div className="flex flex-col gap-0.5">
                <span className={`font-mono text-[11px] font-medium ${getAqiTextClass(item.category)}`}>
                  {item.level}
                </span>
                <span className="font-mono text-[10px] text-[#94A3B8] truncate">
                  {item.guideline}
                </span>
              </div>
            </div>
          ))}
        </div>

        <div className="lg:col-span-6 rounded-[30px] crystal-glass-tile p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-[18px] font-medium text-white">24-hour NAQI trend</h3>
            {activeBar && (
              <span className="font-mono text-[12px] text-butter tabular-nums">
                {activeBar.time} · {activeBar.value} NAQI
              </span>
            )}
          </div>

          <div className="grid grid-cols-6 gap-2.5 items-end h-36 pt-2">
            {city.aqiTrend.map((point, idx) => {
              const isSelected = idx === Math.min(selectedBarIdx, city.aqiTrend.length - 1);
              const pct = Math.max(22, Math.round((point.value / maxTrend) * 100));
              return (
                <button
                  key={`${point.time}-${idx}`}
                  type="button"
                  onClick={() => setSelectedBarIdx(idx)}
                  onMouseEnter={() => setSelectedBarIdx(idx)}
                  className="flex flex-col items-center gap-1.5 h-full justify-end cursor-pointer group"
                >
                  <span
                    className={`font-mono text-[12px] tabular-nums ${
                      isSelected ? 'text-white font-medium' : 'text-[#94A3B8]'
                    }`}
                  >
                    {point.value}
                  </span>
                  <div className="w-full flex-1 flex items-end justify-center max-h-24">
                    <div
                      className={`w-full max-w-10 rounded-full transition-all duration-200 ${
                        isSelected
                          ? 'bg-butter'
                          : `${getAqiBarBgClass(getAqiCategory(point.value))} opacity-40 group-hover:opacity-75`
                      }`}
                      style={{ height: `${pct}%` }}
                    />
                  </div>
                  <span className="font-mono text-[11px] text-[#94A3B8] tabular-nums whitespace-nowrap">
                    {point.time}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 7-Day Extended Outlook */}
      {city.daily.length > 0 && selectedDay && (
        <div className="rounded-[30px] crystal-glass-tile p-5 sm:p-6 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-[18px] font-medium text-white">7-day outlook</h3>
            <span className="text-[12px] text-[#CBD5E1] tabular-nums">
              {selectedDay.day}: {selectedDay.condition} · Rain {selectedDay.rainChance}% · Wind{' '}
              {formatWind(selectedDay.windKmh, windUnit)}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-7 gap-2">
            {city.daily.map((day, idx) => {
              const isSelected = idx === selectedDayIdx;
              return (
                <button
                  key={`${day.day}-${idx}`}
                  type="button"
                  onClick={() => setSelectedDayIdx(idx)}
                  className={`p-3.5 rounded-2xl flex md:flex-col items-center justify-between gap-2 transition-all cursor-pointer ${
                    isSelected
                      ? 'fluid-glass-pearl'
                      : 'fluid-glass-pill text-white'
                  }`}
                >
                  <span className="text-[13px] font-medium">{day.day}</span>
                  <WeatherIcon icon={day.icon} onLight={isSelected} className="w-5 h-5" />
                  <span className="font-mono text-[12px] tabular-nums whitespace-nowrap">
                    {formatTemp(day.highC, tempUnit)} / {formatTemp(day.lowC, tempUnit)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
