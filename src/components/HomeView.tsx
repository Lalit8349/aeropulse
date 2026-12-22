import { useRef } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  ChevronDown,
  Droplets,
  Eye,
  LocateFixed,
  MapPin,
  Navigation,
  Plus,
  RefreshCw,
  Sunrise,
  Sunset,
  Thermometer,
  Trash2,
  Wind,
} from 'lucide-react';
import { ASSETS } from '../data/assets';
import {
  CALENDAR_DAYS,
  CALENDAR_WEEKDAYS,
  TRAVEL_RECOMMENDATIONS,
  type CalendarEvent,
  type CityWeatherData,
  type PageId,
  type TempUnit,
  type WindUnit,
} from '../data/weatherData';
import type { GeocodedPlace } from '../services/locationWeatherApi';
import {
  formatTemp,
  formatTempNumber,
  formatWind,
  getAqiBadgeClasses,
  getAqiBarBgClass,
  getAqiCategory,
  getAqiTextClass,
} from '../utils/weatherFormat';
import { getEventWeatherRisk, isNearBhopalCoords } from '../utils/smartGuidance';
import { LocationSearchBar } from './LocationSearchBar';
import { PWAInstallButton } from './PWAInstallButton';
import { WeatherScene3D } from './WeatherScene3D';

interface HomeViewProps {
  city: CityWeatherData;
  cities: CityWeatherData[];
  onSelectCity: (id: string) => void;
  onSelectPlace: (place: GeocodedPlace) => void;
  isLoadingLocation?: boolean;
  onRefreshLive: () => void;
  isRefreshing: boolean;
  tempUnit: TempUnit;
  windUnit: WindUnit;
  events: CalendarEvent[];
  selectedDay: number;
  onSelectDay: (day: number) => void;
  onOpenAddEvent: (day: number) => void;
  onDeleteEvent: (eventId: string) => void;
  onNavigate: (page: PageId, travelFilter?: 'all' | 'trail' | 'activity') => void;
  onOpenProfileHub: () => void;
  cityMenuOpen: boolean;
  onToggleCityMenu: () => void;
}

export function HomeView({
  city,
  cities,
  onSelectCity,
  onSelectPlace,
  isLoadingLocation = false,
  onRefreshLive,
  isRefreshing,
  tempUnit,
  windUnit,
  events,
  selectedDay,
  onSelectDay,
  onOpenAddEvent,
  onDeleteEvent,
  onNavigate,
  onOpenProfileHub,
  cityMenuOpen,
  onToggleCityMenu,
}: HomeViewProps) {
  const heroTiltRef = useRef({ x: 0, y: 0 });
  const aqiCategory = city.naqiCategory ?? getAqiCategory(city.aqi);
  const aqiTextClass = getAqiTextClass(aqiCategory);
  const aqiPercent = Math.min(100, Math.max(4, Math.round((city.aqi / 500) * 100)));
  const primaryStation = city.stations[0];
  const windDeg = primaryStation?.windDeg ?? 215;
  const cityEvents = events.filter((e) => e.cityId === city.id);
  const selectedDayEvents = cityEvents.filter((e) => e.day === selectedDay);
  const nearBhopal = isNearBhopalCoords(city.lat, city.lon);
  const matchingSpots = TRAVEL_RECOMMENDATIONS.filter(
    (item) => item.cityId === city.id || (nearBhopal && item.cityId === 'bhopal')
  );
  const trailsCount =
    matchingSpots.length > 0
      ? matchingSpots.filter((item) => item.type === 'trail').length
      : 2;
  const activitiesCount =
    matchingSpots.length > 0
      ? matchingSpots.filter((item) => item.type === 'activity').length
      : 2;

  return (
    <section
      id="panel-home"
      role="tabpanel"
      aria-labelledby="dock-tab-home"
      className="flex flex-col gap-5 sm:gap-6 animate-view-enter"
    >
      {/* Worldwide Search Bar (cities, sectors, colonies, GPS) */}
      <div className="flex items-center gap-2 sm:gap-3 relative z-[60]">
        <div className="flex-1 min-w-0">
          <LocationSearchBar
            onSelectPlace={onSelectPlace}
            isLoadingLocation={isLoadingLocation}
            biasLat={city.lat}
            biasLon={city.lon}
          />
        </div>
        <PWAInstallButton variant="compact" />
        <button
          type="button"
          onClick={onOpenProfileHub}
          title="Open Hub & Preferences"
          className="w-11 h-11 rounded-full overflow-hidden border-2 border-sky-300/60 shadow-lg shrink-0 hover:border-butter transition-colors cursor-pointer bg-[#121826]"
        >
          <img
            src={ASSETS.earthGlobe}
            alt="Open preferences and hub"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </button>
      </div>

      {/* Compact Smoked Liquid Glass Hero Card */}
      <div className="flex justify-center w-full relative z-20">
        <div className="w-full max-w-[308px] rounded-[28px] fluid-glass-panel px-5 pt-4 pb-3.5 flex flex-col items-center text-center gap-1">
          {/* City Title + Dropdown + Discrete Refresh */}
          <div className="relative w-full flex flex-col items-center z-40">
            <div className="relative inline-flex items-center justify-center max-w-full">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleCityMenu();
                }}
                className="inline-flex items-center justify-center gap-1 font-display text-[21px] sm:text-[23px] leading-tight font-medium tracking-[-0.015em] text-white hover:text-butter transition-colors cursor-pointer max-w-[210px]"
                aria-haspopup="listbox"
                aria-expanded={cityMenuOpen}
              >
                <span className="truncate">{city.name}</span>
                <ChevronDown
                  className={`w-4 h-4 text-white/75 shrink-0 transition-transform duration-200 ${
                    cityMenuOpen ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>
              <button
                type="button"
                onClick={onRefreshLive}
                disabled={isRefreshing || isLoadingLocation}
                aria-label="Refresh live weather and NAQI"
                title="Refresh live weather & NAQI"
                className="ml-1 w-6 h-6 rounded-full inline-flex items-center justify-center text-white/70 hover:text-butter hover:bg-white/10 transition-colors cursor-pointer disabled:opacity-50 shrink-0"
              >
                <RefreshCw
                  className={`w-3 h-3 ${isRefreshing || isLoadingLocation ? 'animate-spin text-butter' : ''}`}
                  aria-hidden="true"
                />
              </button>
            </div>
            {city.subtitle && (
              <span className="text-[11px] text-[#CBD5E1] truncate max-w-[90%]">
                {city.subtitle}
              </span>
            )}

            {cityMenuOpen && (
              <div
                role="listbox"
                aria-label="Choose city or saved location"
                onClick={(e) => e.stopPropagation()}
                className="absolute top-full left-1/2 -translate-x-1/2 mt-2 w-64 max-h-64 overflow-y-auto rounded-2xl fluid-glass-menu p-1.5 z-50 text-left"
              >
                {cities.map((item) => {
                  const isActive = item.id === city.id;
                  return (
                    <button
                      key={item.id}
                      role="option"
                      aria-selected={isActive}
                      type="button"
                      onClick={() => onSelectCity(item.id)}
                      className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-left transition-colors cursor-pointer ${
                        isActive
                          ? 'fluid-glass-pearl'
                          : 'text-[#F8FAFC] hover:bg-white/[0.1]'
                      }`}
                    >
                      <div className="flex flex-col min-w-0">
                        <span className="font-medium text-[13px] truncate">{item.name}</span>
                        <span
                          className={`text-[10px] truncate ${
                            isActive ? 'text-[#0F172A]/70' : 'text-[#94A3B8]'
                          }`}
                        >
                          {item.subtitle || item.countryCode}
                        </span>
                      </div>
                      <span
                        className={`font-mono text-[11px] tabular-nums shrink-0 ${
                          isActive ? 'text-[#0F172A]/80' : 'text-[#CBD5E1]'
                        }`}
                      >
                        {formatTemp(item.tempC, tempUnit, true)} · {item.aqi}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* 3D Weather Object */}
          <div className="w-full flex items-center justify-center -my-1.5">
            <WeatherScene3D
              icon={city.icon}
              tiltRef={heroTiltRef}
              className="w-[162px] h-[106px] sm:w-[176px] sm:h-[114px]"
            />
          </div>

          {/* Temperature */}
          <div className="flex items-start justify-center -mt-1.5">
            <span className="font-display text-[54px] sm:text-[60px] leading-[0.9] font-normal tracking-[-0.04em] text-white tabular-nums">
              {formatTempNumber(city.tempC, tempUnit)}°
            </span>
          </div>

          {/* Condition */}
          <span className="font-display text-[16px] sm:text-[17px] leading-snug font-normal text-white/92">
            {city.condition}
          </span>

          {/* Humidity | Wind Divider Row */}
          <div className="w-full pt-1 flex items-center justify-center gap-3.5 text-[13px] sm:text-[14px] text-white/90 font-normal tabular-nums">
            <span className="inline-flex items-center gap-1 whitespace-nowrap">
              <Droplets className="w-3.5 h-3.5 text-white/90 stroke-[1.9]" aria-hidden="true" />
              {city.humidity}%
            </span>
            <span className="h-3.5 w-px bg-white/30" aria-hidden="true" />
            <span className="inline-flex items-center gap-1 whitespace-nowrap">
              <Wind className="w-3.5 h-3.5 text-white/90 stroke-[1.9]" aria-hidden="true" />
              {formatWind(city.windKmh, windUnit)}
            </span>
          </div>

          {/* Compact Integrated Lower Section: NAQI + Feel / Dir / UV / Vis */}
          <div className="w-full mt-2 pt-3 border-t border-white/15 flex flex-col gap-2.5">
            {/* Clickable CPCB NAQI Row */}
            <button
              type="button"
              onClick={() => onNavigate('weather')}
              className="w-full flex flex-col gap-1 text-left group cursor-pointer rounded-xl px-1.5 py-1 hover:bg-white/[0.08] transition-colors"
            >
              <div className="flex items-center justify-between gap-1.5">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-white/90">
                  <span className="text-white/70">NAQI</span>
                  <strong className={`font-display text-[16px] leading-none font-semibold tabular-nums ${aqiTextClass}`}>
                    {city.aqi}
                  </strong>
                  {city.dominantPollutant && (
                    <span className="font-mono text-[10px] text-white/65">
                      {city.dominantPollutant}
                    </span>
                  )}
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold whitespace-nowrap ${getAqiBadgeClasses(aqiCategory)}`}>
                    {aqiCategory}
                  </span>
                  <ArrowUpRight className="w-3 h-3 text-white/60 group-hover:text-butter transition-colors shrink-0" aria-hidden="true" />
                </span>
              </div>
              <div className="w-full h-1 rounded-full bg-white/15 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ease-out ${getAqiBarBgClass(aqiCategory)}`}
                  style={{ width: `${aqiPercent}%` }}
                />
              </div>
            </button>

            {/* Compact 4-Item Telemetry Row */}
            <div className="grid grid-cols-4 gap-1 text-center tabular-nums">
              <div className="flex flex-col items-center gap-0.5">
                <span className="inline-flex items-center gap-0.5 text-[10px] text-[#CBD5E1]">
                  <Thermometer className="w-2.5 h-2.5 text-sky-300" aria-hidden="true" />
                  Feel
                </span>
                <span className="text-[12px] font-medium text-white leading-tight">
                  {formatTemp(city.feelsLikeC, tempUnit)}
                </span>
              </div>

              <div className="flex flex-col items-center gap-0.5">
                <span className="inline-flex items-center gap-0.5 text-[10px] text-[#CBD5E1]">
                  <Navigation
                    className="w-2.5 h-2.5 text-butter transition-transform duration-300"
                    style={{ transform: `rotate(${windDeg}deg)` }}
                    aria-hidden="true"
                  />
                  Dir
                </span>
                <span className="text-[12px] font-medium text-white leading-tight">
                  {city.windDir}
                </span>
              </div>

              <div className="flex flex-col items-center gap-0.5">
                <span className="inline-flex items-center gap-0.5 text-[10px] text-[#CBD5E1]">
                  <Sunrise className="w-2.5 h-2.5 text-butter" aria-hidden="true" />
                  UV
                </span>
                <span className="text-[12px] font-medium text-white leading-tight">
                  {city.uvIndex}
                </span>
              </div>

              <div className="flex flex-col items-center gap-0.5">
                <span className="inline-flex items-center gap-0.5 text-[10px] text-[#CBD5E1]">
                  <Eye className="w-2.5 h-2.5 text-sky-300" aria-hidden="true" />
                  Vis
                </span>
                <span className="text-[11px] font-medium text-white leading-tight whitespace-nowrap">
                  {windUnit === 'mph'
                    ? `${Math.round(city.visibilityKm * 0.621371)} mi`
                    : `${city.visibilityKm} km`}
                </span>
              </div>
            </div>

            {/* Quiet High/Low & Sun Times Line */}
            <div className="flex items-center justify-center gap-2 text-[11px] text-[#CBD5E1] tabular-nums">
              <span>
                H {formatTemp(city.highC, tempUnit)} / L {formatTemp(city.lowC, tempUnit)}
              </span>
              <span className="text-white/30" aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-0.5 whitespace-nowrap">
                <Sunrise className="w-2.5 h-2.5 text-butter/85" aria-hidden="true" />
                {city.sunrise}
              </span>
              <span className="inline-flex items-center gap-0.5 whitespace-nowrap">
                <Sunset className="w-2.5 h-2.5 text-amber-200/85" aria-hidden="true" />
                {city.sunset}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Desktop-Balanced Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column on Desktop: Event Calendar */}
        <div className="lg:col-span-6 flex flex-col gap-4">
          <div className="flex items-center gap-3">
            <h2 className="font-display text-[20px] sm:text-[22px] font-medium text-white">
              Event calendar
            </h2>
            <button
              type="button"
              onClick={() => onOpenAddEvent(selectedDay)}
              aria-label="Add calendar event"
              className="w-9 h-9 rounded-full fluid-glass-butter flex items-center justify-center hover:scale-105 cursor-pointer shrink-0"
            >
              <Plus className="w-5 h-5 stroke-[2.2]" aria-hidden="true" />
            </button>
          </div>

          {/* Weekday Labels */}
          <div className="grid grid-cols-7 gap-2 text-center">
            {CALENDAR_WEEKDAYS.map((day) => (
              <span key={day} className="text-[12px] text-[#CBD5E1] font-medium">
                {day}
              </span>
            ))}
          </div>

          {/* Circular Day Buttons (2 weeks) */}
          <div className="grid grid-cols-7 gap-2 sm:gap-2.5">
            {CALENDAR_DAYS.map((slot) => {
              const dayEvents = cityEvents.filter((e) => e.day === slot.day);
              const isSelected = slot.day === selectedDay;
              return (
                <button
                  key={`${slot.weekday}-${slot.day}`}
                  type="button"
                  onClick={() => onSelectDay(slot.day)}
                  className={`relative aspect-square w-full max-w-[52px] mx-auto rounded-full flex flex-col items-center justify-center text-[15px] tabular-nums transition-all duration-150 cursor-pointer ${
                    isSelected
                      ? 'fluid-glass-pearl font-semibold scale-[1.06]'
                      : slot.muted
                      ? 'fluid-glass-inset text-[#94A3B8]/65 hover:text-white'
                      : 'fluid-glass-pill text-white'
                  }`}
                >
                  <span className={isSelected ? '-translate-y-0.5' : ''}>{slot.label}</span>
                  {isSelected && (
                    <span
                      className="w-1 h-1 rounded-full bg-[#0F172A] absolute bottom-1.5"
                      aria-hidden="true"
                    />
                  )}
                  {/* Overlapping mini circular thumbnails for days with events */}
                  {dayEvents.length > 0 && (
                    <span
                      className="absolute -top-1 -right-1 flex -space-x-2 pointer-events-none"
                      aria-hidden="true"
                    >
                      {dayEvents.slice(0, 2).map((evt) => (
                        <img
                          key={evt.id}
                          src={evt.thumb}
                          alt=""
                          referrerPolicy="no-referrer"
                          className="w-5 h-5 rounded-full object-cover ring-[1.5px] ring-[#0B0F17]"
                        />
                      ))}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Selected Day Event Strip with Smart Weather/AQI Risk Badges */}
          {selectedDayEvents.length > 0 && (
            <div className="flex flex-col gap-2 pt-1">
              {selectedDayEvents.map((evt) => {
                const risk = getEventWeatherRisk(evt, city);
                return (
                  <div
                    key={evt.id}
                    className="flex items-center justify-between gap-3 p-2.5 rounded-2xl crystal-glass-tile"
                    title={risk.detail}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={evt.thumb}
                        alt={evt.title}
                        referrerPolicy="no-referrer"
                        className="w-10 h-10 rounded-xl object-cover shrink-0"
                      />
                      <div className="flex flex-col min-w-0 gap-0.5">
                        <span className="text-[14px] font-medium text-white truncate">
                          {evt.title}
                        </span>
                        <span className="text-[12px] text-[#CBD5E1] truncate">
                          {evt.time} · {evt.location}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 w-fit px-2 py-0.5 rounded-full text-[10px] font-medium ${
                            risk.level === 'alert'
                              ? 'bg-[#7F1D1D]/75 text-[#FECACA] border border-[#F87171]/45'
                              : risk.level === 'watch'
                              ? 'bg-[#713F12]/75 text-[#FEF08A] border border-[#FACC15]/45'
                              : 'bg-[#064E3B]/75 text-[#A7F3D0] border border-[#34D399]/40'
                          }`}
                        >
                          {risk.level !== 'good' && (
                            <AlertTriangle className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
                          )}
                          <span>{risk.label}</span>
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteEvent(evt.id)}
                      aria-label={`Remove ${evt.title}`}
                      className="w-8 h-8 rounded-full flex items-center justify-center text-[#94A3B8] hover:text-aqi-unhealthy hover:bg-white/[0.06] transition-colors cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Column on Desktop: Map Preview + Stacked Butter-Yellow Metric Cards */}
        <div className="lg:col-span-6 grid grid-cols-2 gap-3 sm:gap-4 items-stretch">
          {/* Grayscale Satellite Map Preview Card */}
          <button
            type="button"
            onClick={() => onNavigate('map')}
            className="relative min-h-[238px] sm:min-h-[264px] rounded-[28px] overflow-hidden crystal-glass-tile p-0 group cursor-pointer text-left"
          >
            <img
              src={ASSETS.mapSatellite}
              alt={`Monochrome map preview of ${city.name}`}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover grayscale contrast-125 brightness-95 transition-transform duration-300 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-transparent to-black/35" />

            {/* Floating glass location pill */}
            <div className="absolute top-3 left-3 right-3 flex">
              <span className="inline-flex items-center gap-1.5 max-w-full px-3 py-1.5 rounded-full fluid-glass-pill text-white text-[12px] font-medium">
                <MapPin className="w-3.5 h-3.5 text-butter shrink-0" aria-hidden="true" />
                <span className="truncate">{city.locationPinLabel}</span>
              </span>
            </div>

            {/* Bottom-right crosshair recenter icon */}
            <span
              className="absolute bottom-3 right-3 w-10 h-10 rounded-full fluid-glass-pill text-white flex items-center justify-center group-hover:scale-105"
              aria-hidden="true"
            >
              <LocateFixed className="w-4 h-4" />
            </span>
          </button>

          {/* Two Stacked Fluid Glass Metric Cards with Butter-Yellow Liquid Glass Arrow Circles */}
          <div className="flex flex-col gap-3 sm:gap-4">
            <button
              type="button"
              onClick={() => onNavigate('travel', 'trail')}
              className="flex-1 rounded-[26px] crystal-glass-tile p-4 sm:p-5 flex flex-col justify-between text-left transition-transform duration-150 hover:-translate-y-0.5 group cursor-pointer"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="font-display text-[36px] sm:text-[42px] leading-none font-normal text-white tabular-nums">
                  {trailsCount}
                </span>
                <span className="w-10 h-10 rounded-full fluid-glass-butter flex items-center justify-center shrink-0 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                  <ArrowUpRight className="w-5 h-5 stroke-[2]" aria-hidden="true" />
                </span>
              </div>
              <span className="text-[13px] sm:text-[14px] leading-snug text-white/90 pt-3">
                Top beautiful trails nearby
              </span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('travel', 'activity')}
              className="flex-1 rounded-[26px] crystal-glass-tile p-4 sm:p-5 flex flex-col justify-between text-left transition-transform duration-150 hover:-translate-y-0.5 group cursor-pointer"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="font-display text-[36px] sm:text-[42px] leading-none font-normal text-white tabular-nums">
                  {activitiesCount}
                </span>
                <span className="w-10 h-10 rounded-full fluid-glass-butter flex items-center justify-center shrink-0 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                  <ArrowUpRight className="w-5 h-5 stroke-[2]" aria-hidden="true" />
                </span>
              </div>
              <span className="text-[13px] sm:text-[14px] leading-snug text-white/90 pt-3">
                Personalized activity recommendations
              </span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
