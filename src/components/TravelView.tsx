import { ArrowUpRight, Bookmark, CalendarPlus, Clock, MapPin, Sparkles, Sunset, Wind } from 'lucide-react';
import type { CityWeatherData, TempUnit, TravelRecommendation } from '../data/weatherData';
import {
  buildDynamicCityActivities,
  getNaqiHexColor,
  getNearestStationForSpot,
  isNearBhopalCoords,
} from '../utils/smartGuidance';
import { formatTemp, getAqiCategory } from '../utils/weatherFormat';

export type TravelFilter =
  | 'all'
  | 'good-air'
  | 'sunset'
  | 'low-heat'
  | 'trail'
  | 'activity'
  | 'saved';

interface TravelViewProps {
  city: CityWeatherData;
  tempUnit?: TempUnit;
  items: TravelRecommendation[];
  filter: TravelFilter;
  onChangeFilter: (filter: TravelFilter) => void;
  savedIds: string[];
  onToggleSave: (id: string) => void;
  onScheduleItem: (item: TravelRecommendation) => void;
}

const FILTER_TABS: { id: TravelFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'good-air', label: 'Good Air Now' },
  { id: 'sunset', label: 'Best for Sunset' },
  { id: 'low-heat', label: 'Low Heat' },
  { id: 'trail', label: 'Trails' },
  { id: 'activity', label: 'Activities' },
  { id: 'saved', label: 'Saved' },
];

export function TravelView({
  city,
  tempUnit = 'C',
  items,
  filter,
  onChangeFilter,
  savedIds,
  onToggleSave,
  onScheduleItem,
}: TravelViewProps) {
  const isNearBhopal = isNearBhopalCoords(city.lat, city.lon);
  const curatedItems = items.filter(
    (item) => item.cityId === city.id || (isNearBhopal && item.cityId === 'bhopal')
  );
  const isDynamicList = curatedItems.length === 0;
  const cityItems = isDynamicList ? buildDynamicCityActivities(city) : curatedItems;

  const filtered = cityItems.filter((item) => {
    const station = getNearestStationForSpot(item, city);
    const spotAqi = station?.aqi ?? city.aqi;

    if (filter === 'saved') return savedIds.includes(item.id);
    if (filter === 'trail') return item.type === 'trail';
    if (filter === 'activity') return item.type === 'activity';
    if (filter === 'good-air') return spotAqi <= 100 || Boolean(item.isIndoor);
    if (filter === 'sunset') return item.idealSlot === 'sunset';
    if (filter === 'low-heat') {
      return Boolean(item.isIndoor) || item.idealSlot === 'morning';
    }
    return true;
  });

  return (
    <section
      id="panel-travel"
      role="tabpanel"
      aria-labelledby="dock-tab-travel"
      className="flex flex-col gap-5 sm:gap-6 animate-view-enter"
    >
      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-1">
          <h2 className="font-display text-[30px] sm:text-[36px] leading-tight text-white">
            Explore {city.name}
          </h2>
          <p className="text-[14px] text-[#CBD5E1]">
            {isDynamicList
              ? `Live weather- & NAQI-matched ideas tailored for ${city.name}'s ${city.condition.toLowerCase()} sky (NAQI ${city.aqi}).`
              : `Scenic trails and activities with live NAQI & temperature badges matched to today's ${city.condition.toLowerCase()} sky.`}
          </p>
        </div>

        <div className="flex items-center gap-1.5 p-1.5 rounded-full fluid-glass-inset overflow-x-auto no-scrollbar max-w-full">
          {FILTER_TABS.map((tab) => {
            const isActive = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onChangeFilter(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[12px] sm:text-[13px] font-medium transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'fluid-glass-pearl'
                    : 'text-white/80 hover:text-white'
                }`}
              >
                {tab.id === 'good-air' && <Wind className="w-3.5 h-3.5" aria-hidden="true" />}
                {tab.id === 'sunset' && <Sunset className="w-3.5 h-3.5" aria-hidden="true" />}
                {tab.id === 'low-heat' && <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-[28px] fluid-glass-panel p-10 text-center flex flex-col items-center gap-3">
          <p className="text-[16px] font-medium text-white">
            {cityItems.length === 0
              ? `Custom outdoor planning for ${city.name}`
              : 'No spots match this live condition filter right now.'}
          </p>
          <p className="text-[14px] text-[#CBD5E1] max-w-md leading-relaxed">
            {cityItems.length === 0
              ? city.healthTip
              : 'Switch back to All to browse every trail and indoor-friendly alternative.'}
          </p>
          {cityItems.length === 0 ? (
            <button
              type="button"
              onClick={() =>
                onScheduleItem({
                  id: `custom-${city.id}`,
                  cityId: city.id,
                  type: 'activity',
                  title: `Outdoor outing in ${city.name}`,
                  location: city.locationPinLabel,
                  distance: 'Local',
                  duration: '1–2 hr',
                  bestWindow: city.outdoorExercise,
                  aqiFit: `NAQI ${city.aqi}`,
                  summary: city.healthTip,
                  image: '',
                })
              }
              className="px-5 py-2.5 rounded-full fluid-glass-butter text-[13px] font-semibold cursor-pointer"
            >
              Add event for {city.name}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onChangeFilter('all')}
              className="px-5 py-2.5 rounded-full fluid-glass-butter text-[13px] font-semibold cursor-pointer"
            >
              Show all spots
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((item) => {
            const isSaved = savedIds.includes(item.id);
            const nearest = getNearestStationForSpot(item, city);
            const spotAqi = nearest?.aqi ?? city.aqi;
            const spotTemp = nearest?.tempC ?? city.tempC;
            const dotColor = getNaqiHexColor(spotAqi);
            const aqiLabel = getAqiCategory(spotAqi);

            return (
              <article
                key={item.id}
                className="rounded-[28px] fluid-glass-panel overflow-hidden flex flex-col"
              >
                <div className="relative h-48 sm:h-52 w-full overflow-hidden bg-[#121826]">
                  <img
                    src={item.image}
                    alt={item.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0B101A] via-transparent to-black/25" />

                  {/* Live Trailhead NAQI + Temp Badge */}
                  <div className="absolute top-3.5 left-3.5 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#0B101A]/88 backdrop-blur-md border border-white/20 text-[11px] font-mono text-white">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: dotColor }}
                      aria-hidden="true"
                    />
                    <span>NAQI {spotAqi}</span>
                    <span className="text-white/40">·</span>
                    <span>{formatTemp(spotTemp, tempUnit, true)}</span>
                    {item.isIndoor && (
                      <>
                        <span className="text-white/40">·</span>
                        <span className="text-butter">Indoor</span>
                      </>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => onToggleSave(item.id)}
                    aria-label={isSaved ? `Unsave ${item.title}` : `Save ${item.title}`}
                    className={`absolute top-3.5 right-3.5 w-10 h-10 rounded-full flex items-center justify-center transition-all cursor-pointer ${
                      isSaved
                        ? 'fluid-glass-butter'
                        : 'fluid-glass-pill text-white'
                    }`}
                  >
                    <Bookmark
                      className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`}
                      aria-hidden="true"
                    />
                  </button>
                </div>

                <div className="p-5 flex flex-col justify-between gap-4 flex-1">
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center gap-2 text-[12px] text-[#CBD5E1]">
                      <span>{item.type === 'trail' ? 'Trail' : 'Activity'}</span>
                      <span aria-hidden="true">·</span>
                      <span>{item.distance}</span>
                      <span aria-hidden="true">·</span>
                      <span>{item.duration}</span>
                    </div>
                    <h3 className="font-display text-[22px] leading-snug text-white">
                      {item.title}
                    </h3>
                    <p className="text-[14px] text-[#CBD5E1] leading-relaxed">{item.summary}</p>
                  </div>

                  <div className="flex flex-col gap-3 pt-3 border-t border-white/[0.1]">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-[#CBD5E1]">
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-butter" aria-hidden="true" />
                        {item.location}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                        {item.bestWindow}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="text-[12px] font-medium"
                        style={{ color: item.isIndoor ? '#FACC15' : dotColor }}
                      >
                        {item.isIndoor ? 'Safe in any air quality' : `${aqiLabel} · ${item.aqiFit}`}
                      </span>
                      <button
                        type="button"
                        onClick={() => onScheduleItem(item)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full fluid-glass-butter text-[13px] font-semibold cursor-pointer whitespace-nowrap"
                      >
                        <CalendarPlus className="w-4 h-4" aria-hidden="true" />
                        <span>Add to calendar</span>
                        <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
