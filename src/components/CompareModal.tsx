import { useEffect, useMemo, useState } from 'react';
import { Award, Loader2, Plus, Trash2, X } from 'lucide-react';
import type { CityWeatherData, TempUnit, WindUnit } from '../data/weatherData';
import { fetchLiveCityReport, type GeocodedPlace } from '../services/locationWeatherApi';
import {
  formatTemp,
  formatWind,
  getAqiBadgeClasses,
  getAqiBarBgClass,
  getAqiCategory,
  getAqiTextClass,
} from '../utils/weatherFormat';
import { LocationSearchBar } from './LocationSearchBar';

interface CompareModalProps {
  activeCity: CityWeatherData;
  cities: CityWeatherData[];
  tempUnit: TempUnit;
  windUnit: WindUnit;
  onClose: () => void;
  onOpenCity?: (city: CityWeatherData) => void;
}

export function CompareModal({
  activeCity,
  cities,
  tempUnit,
  windUnit,
  onClose,
}: CompareModalProps) {
  const [compared, setCompared] = useState<CityWeatherData[]>(() => {
    const second = cities.find((c) => c.id !== activeCity.id);
    return second ? [activeCity, second] : [activeCity];
  });
  const [isAdding, setIsAdding] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    function handleEsc(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [onClose]);

  const stats = useMemo(() => {
    if (compared.length < 2) {
      return { minAqi: null, maxAqi: null, minTemp: null, maxTemp: null, maxWind: null, minWind: null };
    }
    const aqis = compared.map((c) => c.aqi);
    const temps = compared.map((c) => c.tempC);
    const winds = compared.map((c) => c.windKmh);
    return {
      minAqi: Math.min(...aqis),
      maxAqi: Math.max(...aqis),
      minTemp: Math.min(...temps),
      maxTemp: Math.max(...temps),
      maxWind: Math.max(...winds),
      minWind: Math.min(...winds),
    };
  }, [compared]);

  async function handleAddPlace(place: GeocodedPlace) {
    if (compared.some((c) => c.id === place.id) || compared.length >= 4) return;
    setIsAdding(true);
    setErrorMsg(null);
    try {
      const existing = cities.find((c) => c.id === place.id);
      const live = await fetchLiveCityReport(place, existing);
      setCompared((prev) => [...prev.filter((c) => c.id !== live.id), live].slice(0, 4));
    } catch {
      const existing = cities.find((c) => c.id === place.id);
      if (existing) {
        setCompared((prev) => [...prev.filter((c) => c.id !== existing.id), existing].slice(0, 4));
        setErrorMsg(`Showing cached reading for ${existing.name} (live sync unavailable).`);
      } else {
        setErrorMsg(`Could not load live data for ${place.name}. Please try again.`);
      }
    } finally {
      setIsAdding(false);
    }
  }

  function handleQuickAdd(city: CityWeatherData) {
    if (compared.some((c) => c.id === city.id) || compared.length >= 4) return;
    setCompared((prev) => [...prev, city].slice(0, 4));
  }

  function handleRemove(id: string) {
    if (compared.length <= 1) return;
    setCompared((prev) => prev.filter((c) => c.id !== id));
  }

  const quickSuggestions = cities.filter((c) => !compared.some((x) => x.id === c.id)).slice(0, 4);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/70 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label="Compare locations"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-[32px] fluid-glass-menu p-5 sm:p-7 flex flex-col gap-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-col gap-0.5">
            <h2 className="font-display text-[24px] sm:text-[28px] leading-tight text-white">
              Compare locations
            </h2>
            <p className="text-[13px] text-[#94A3B8]">
              Compare up to 4 colonies, sectors, or cities side-by-side for weather and CPCB NAQI.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close comparison"
            className="w-9 h-9 rounded-full fluid-glass-pill flex items-center justify-center text-white hover:text-butter cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Add Location Search */}
        {compared.length < 4 && (
          <div className="flex flex-col gap-2.5">
            <div className="flex items-center gap-2">
              <div className="flex-1 min-w-0">
                <LocationSearchBar
                  onSelectPlace={(p) => void handleAddPlace(p)}
                  isLoadingLocation={isAdding}
                  biasLat={activeCity.lat}
                  biasLon={activeCity.lon}
                  placeholder="Add colony, sector, or city to compare (e.g., Indrapuri, Arera Colony)…"
                />
              </div>
              {isAdding && <Loader2 className="w-5 h-5 text-butter animate-spin shrink-0" />}
            </div>

            {quickSuggestions.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] text-[#94A3B8] mr-1">Quick add:</span>
                {quickSuggestions.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleQuickAdd(item)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full fluid-glass-pill text-[11px] text-white/90 hover:text-butter cursor-pointer"
                  >
                    <Plus className="w-3 h-3" aria-hidden="true" />
                    <span className="truncate max-w-[140px]">{item.name}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {errorMsg && (
          <p className="text-[12px] text-[#FB923C] bg-[#7C2D12]/40 border border-[#FB923C]/40 rounded-xl px-3.5 py-2">
            {errorMsg}
          </p>
        )}

        {/* Comparison Grid */}
        <div
          className={`grid gap-3 ${
            compared.length === 1
              ? 'grid-cols-1'
              : compared.length === 2
              ? 'grid-cols-1 sm:grid-cols-2'
              : compared.length === 3
              ? 'grid-cols-1 sm:grid-cols-3'
              : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
          }`}
        >
          {compared.map((item) => {
            const cat = item.naqiCategory ?? getAqiCategory(item.aqi);
            const pm25 = item.pollutants.find((p) => p.symbol === 'PM2.5')?.value ?? '—';
            const pm10 = item.pollutants.find((p) => p.symbol === 'PM10')?.value ?? '—';
            const isCleanest =
              stats.minAqi !== null && stats.maxAqi !== null && stats.minAqi < stats.maxAqi && item.aqi === stats.minAqi;
            const isCoolest =
              stats.minTemp !== null && stats.maxTemp !== null && stats.minTemp < stats.maxTemp && item.tempC === stats.minTemp;
            const isBreeziest =
              stats.maxWind !== null && stats.minWind !== null && stats.maxWind > stats.minWind && item.windKmh === stats.maxWind;
            const isTempTied =
              stats.minTemp !== null && stats.maxTemp !== null && stats.minTemp === stats.maxTemp && compared.length >= 2;
            const aqiPct = Math.min(100, Math.max(5, Math.round((item.aqi / 500) * 100)));

            return (
              <div
                key={item.id}
                className="rounded-[24px] fluid-glass-panel p-4 flex flex-col gap-3.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-col min-w-0">
                    <span className="font-display text-[19px] leading-tight text-white truncate">
                      {item.name}
                    </span>
                    <span className="text-[11px] text-[#94A3B8] truncate">
                      {item.subtitle || item.countryCode}
                    </span>
                  </div>
                  {compared.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemove(item.id)}
                      aria-label={`Remove ${item.name}`}
                      className="w-7 h-7 rounded-full flex items-center justify-center text-[#94A3B8] hover:text-aqi-unhealthy hover:bg-white/[0.08] cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>

                {/* Winners badges */}
                {(isCleanest || isCoolest || isBreeziest || isTempTied) && (
                  <div className="flex flex-wrap gap-1.5">
                    {isCleanest && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#064E3B]/75 text-[#A7F3D0] border border-[#34D399]/40 text-[10px] font-medium">
                        <Award className="w-2.5 h-2.5" aria-hidden="true" />
                        Cleanest Air
                      </span>
                    )}
                    {isCoolest && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-sky-900/75 text-sky-200 border border-sky-400/40 text-[10px] font-medium">
                        Coolest
                      </span>
                    )}
                    {isTempTied && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/10 text-[#CBD5E1] border border-white/15 text-[10px] font-medium">
                        Tied Temp
                      </span>
                    )}
                    {isBreeziest && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#713F12]/75 text-[#FEF08A] border border-[#FACC15]/45 text-[10px] font-medium">
                        Breeziest
                      </span>
                    )}
                  </div>
                )}

                <div className="flex items-end justify-between gap-2">
                  <span className="font-display text-[38px] leading-none text-white tabular-nums">
                    {formatTemp(item.tempC, tempUnit, true)}
                  </span>
                  <span className="text-[12px] text-[#CBD5E1] truncate">{item.condition}</span>
                </div>

                {/* NAQI Bar */}
                <div className="flex flex-col gap-1.5 p-3 rounded-2xl fluid-glass-inset">
                  <div className="flex items-center justify-between gap-1">
                    <span className={`font-display text-[20px] leading-none tabular-nums ${getAqiTextClass(cat)}`}>
                      {item.aqi}{' '}
                      <span className="font-mono text-[10px] text-[#94A3B8]">NAQI</span>
                    </span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${getAqiBadgeClasses(cat)}`}>
                      {cat}
                    </span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-white/15 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${getAqiBarBgClass(cat)}`}
                      style={{ width: `${aqiPct}%` }}
                    />
                  </div>
                </div>

                {/* Metrics list */}
                <div className="flex flex-col gap-2 text-[12px] tabular-nums pt-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[#94A3B8]">Feels like</span>
                    <span className="text-white font-mono">{formatTemp(item.feelsLikeC, tempUnit, true)}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#94A3B8]">PM2.5 / PM10</span>
                    <span className="text-white font-mono">
                      {pm25} / {pm10}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#94A3B8]">Humidity</span>
                    <span className="text-white font-mono">{item.humidity}%</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#94A3B8]">Wind</span>
                    <span className="text-white font-mono">
                      {formatWind(item.windKmh, windUnit)} {item.windDir}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#94A3B8]">Rain / Peak UV</span>
                    <span className="text-white font-mono">
                      {item.rainChance}% · UV {item.uvIndex}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
