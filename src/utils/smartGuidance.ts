import { ASSETS } from '../data/assets';
import type {
  AlertItem,
  AlertThresholds,
  CalendarEvent,
  CityWeatherData,
  HourlyDetail,
  TravelRecommendation,
} from '../data/weatherData';
import { getNaqiCategory } from './naqi';

export function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function isNearBhopalCoords(lat: number, lon: number): boolean {
  return haversineKm(lat, lon, 23.2599, 77.4126) <= 60;
}

/**
 * Generates dynamic weather- & NAQI-aware local recommendations for searched
 * cities without curated static cards, so Travel always stays genuinely useful.
 */
export function buildDynamicCityActivities(city: CityWeatherData): TravelRecommendation[] {
  const isRainy = city.icon === 'rainy' || city.rainChance >= 55;
  const isPoorAir = city.aqi > 150;
  const isHot = city.tempC >= 32;

  return [
    {
      id: `dyn-${city.id}-morning`,
      cityId: city.id,
      type: 'trail',
      title: `${city.name} Morning Park & Walk Loop`,
      location: city.locationPinLabel,
      distance: '3.5 km',
      duration: '50m',
      bestWindow: `From ${city.sunrise} · Coolest hours`,
      summary: isPoorAir
        ? `Keep pace light near green canopy corridors in ${city.name}; NAQI currently reads ${city.aqi}.`
        : `Enjoy morning daylight across green spaces in ${city.name} with ${city.condition.toLowerCase()} skies.`,
      aqiFit: isPoorAir ? `Pace exertion · NAQI ${city.aqi}` : `${city.outdoorExercise}`,
      image: ASSETS.parkOutdoorTip,
      idealSlot: 'morning',
    },
    {
      id: `dyn-${city.id}-sunset`,
      cityId: city.id,
      type: 'trail',
      title: `${city.name} Golden-Hour Viewpoint Walk`,
      location: city.locationPinLabel,
      distance: '2.8 km',
      duration: '45m',
      bestWindow: `Before ${city.sunset}`,
      summary: isRainy
        ? `Carry a compact shell for passing showers around dusk (${city.rainChance}% rain chance).`
        : `Relaxed evening stroll timing right before sunset (${city.sunset}) when UV drops to safe levels.`,
      aqiFit: isHot ? 'Cooler dusk air' : `${city.windDir} breeze · ${city.windKmh} km/h`,
      image: ASSETS.heroClouds,
      idealSlot: 'sunset',
    },
    {
      id: `dyn-${city.id}-indoor`,
      cityId: city.id,
      type: 'activity',
      title: `${city.name} Museum, Gallery & Café`,
      location: `${city.name} Central District`,
      distance: '1.5 km',
      duration: '1h 30m',
      bestWindow: '12:00 PM – 5:00 PM',
      summary: `Climate-controlled indoor pick — ideal during peak UV (${city.uvIndex}), midday heat, or elevated NAQI.`,
      aqiFit: 'Indoor · Safe in any AQI',
      image: ASSETS.bhopal.bharatBhavan,
      isIndoor: true,
      idealSlot: 'midday',
    },
    {
      id: `dyn-${city.id}-scenic`,
      cityId: city.id,
      type: 'activity',
      title: `${city.name} Lakeside or Waterfront Drive`,
      location: city.subtitle || city.locationPinLabel,
      distance: '8–15 km',
      duration: '1h 45m',
      bestWindow: '4:30 PM – 7:00 PM',
      summary: `Low-exertion scenic outing matched to ${city.tempC}°C weather and ${city.visibilityKm} km visibility.`,
      aqiFit: city.maskAdvisory,
      image: ASSETS.mountainLake,
      idealSlot: 'sunset',
    },
  ];
}

export interface OutdoorWindow {
  time: string;
  score: number;
  label: 'Optimal' | 'Great' | 'Fair' | 'Caution';
  tempC: number;
  naqi: number;
  rainChance: number;
  uvIndex: number;
  reason: string;
}

export interface HealthGuidanceItem {
  id: string;
  title: string;
  status: string;
  detail: string;
  tone: 'good' | 'moderate' | 'caution';
}

export interface EventRisk {
  level: 'good' | 'watch' | 'alert';
  label: string;
  detail: string;
}

/**
 * Fallback hourly details constructed from basic hourly/trend arrays
 * when viewing cached presets before the live sync finishes.
 */
export function getEffectiveHourlyDetails(city: CityWeatherData): HourlyDetail[] {
  if (city.hourlyDetails && city.hourlyDetails.length >= 6) {
    return city.hourlyDetails;
  }
  const nowHour = new Date().getHours();
  return Array.from({ length: 12 }, (_, idx) => {
    const h = (nowHour + idx) % 24;
    const baseHourly = city.hourly[idx % Math.max(1, city.hourly.length)];
    const wave = Math.sin(((h - 6) / 24) * Math.PI * 2);
    const estNaqi = Math.max(
      20,
      Math.round(city.aqi + (idx % 3 === 0 ? -8 : 6) * (wave > 0 ? 1 : -1))
    );
    const estUv = h >= 8 && h <= 17 ? Math.max(0, Number((city.uvIndex * Math.sin(((h - 7) / 11) * Math.PI)).toFixed(1))) : 0;
    const hour12 = h === 0 ? '12 AM' : h < 12 ? `${h} AM` : h === 12 ? '12 PM' : `${h - 12} PM`;
    return {
      time: idx === 0 ? 'Now' : hour12,
      isoTime: '',
      hour24: h,
      tempC: baseHourly ? baseHourly.tempC : Math.round(city.tempC + wave * 3),
      icon: baseHourly ? baseHourly.icon : city.icon,
      condition: baseHourly ? baseHourly.condition : city.condition,
      rainChance: baseHourly ? baseHourly.rainChance : city.rainChance,
      uvIndex: estUv,
      windKmh: city.windKmh,
      pm25: Number(((city.pollutants.find((p) => p.symbol === 'PM2.5')?.value ?? 18) * (estNaqi / Math.max(1, city.aqi))).toFixed(1)),
      pm10: Number(((city.pollutants.find((p) => p.symbol === 'PM10')?.value ?? 34) * (estNaqi / Math.max(1, city.aqi))).toFixed(1)),
      naqi: estNaqi,
      naqiCategory: getNaqiCategory(estNaqi),
    };
  });
}

export function scoreHourForOutdoors(slot: HourlyDetail): number {
  let score = 100;
  // NAQI penalty
  if (slot.naqi <= 50) score -= 0;
  else if (slot.naqi <= 100) score -= Math.round((slot.naqi - 50) * 0.2);
  else if (slot.naqi <= 200) score -= 10 + Math.round((slot.naqi - 100) * 0.28);
  else score -= Math.min(60, 38 + Math.round((slot.naqi - 200) * 0.14));

  // Rain penalty
  if (slot.rainChance >= 60) score -= 32;
  else if (slot.rainChance >= 35) score -= 18;
  else if (slot.rainChance >= 15) score -= 6;

  // Temperature comfort (ideal 18-29°C)
  if (slot.tempC > 34) score -= Math.min(26, (slot.tempC - 34) * 3.5);
  else if (slot.tempC > 29) score -= (slot.tempC - 29) * 2;
  else if (slot.tempC < 12) score -= Math.min(22, (12 - slot.tempC) * 2.5);

  // UV penalty
  if (slot.uvIndex >= 8) score -= 14;
  else if (slot.uvIndex >= 6) score -= 7;

  // High wind penalty
  if (slot.windKmh >= 35) score -= 12;

  return Math.max(10, Math.min(100, Math.round(score)));
}

export function findBestOutdoorWindows(city: CityWeatherData): {
  headline: string;
  topWindows: OutdoorWindow[];
} {
  const series = getEffectiveHourlyDetails(city);
  const scored: OutdoorWindow[] = series.map((slot) => {
    const score = scoreHourForOutdoors(slot);
    const label: OutdoorWindow['label'] =
      score >= 82 ? 'Optimal' : score >= 66 ? 'Great' : score >= 48 ? 'Fair' : 'Caution';

    const reasons: string[] = [];
    if (slot.naqi <= 50) reasons.push('Clean air');
    else if (slot.naqi <= 100) reasons.push('Satisfactory air');
    else if (slot.naqi > 200) reasons.push(`High NAQI ${slot.naqi}`);

    if (slot.rainChance >= 40) reasons.push(`Rain ${slot.rainChance}%`);
    else if (slot.rainChance <= 15) reasons.push('Dry sky');

    if (slot.uvIndex >= 7) reasons.push(`UV ${Math.round(slot.uvIndex)}`);
    else if (slot.tempC >= 18 && slot.tempC <= 28) reasons.push('Mild temp');
    else if (slot.tempC >= 34) reasons.push('Hot');

    return {
      time: slot.time,
      score,
      label,
      tempC: slot.tempC,
      naqi: slot.naqi,
      rainChance: slot.rainChance,
      uvIndex: slot.uvIndex,
      reason: reasons.slice(0, 2).join(' · ') || 'Moderate conditions',
    };
  });

  const topWindows = [...scored]
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  const best = topWindows[0];
  let headline = 'Moderate outdoor conditions today.';
  if (best && best.score >= 82) {
    headline = `Best window is ${best.time} (${best.score}/100) — clean air and comfortable weather.`;
  } else if (best && best.score >= 66) {
    headline = `Plan outdoor errands around ${best.time} for lower exposure and milder air.`;
  } else if (best) {
    headline = `Keep outdoor trips brief; ${best.time} is the least stressful hour.`;
  }

  return { headline, topWindows };
}

export function getHealthGuidance(city: CityWeatherData): HealthGuidanceItem[] {
  const category = city.naqiCategory ?? getNaqiCategory(city.aqi);
  const dom = city.dominantPollutant || 'PM2.5';

  const pollutantTip: Record<string, string> = {
    'PM2.5': 'Fine particles penetrate deep into lungs — prefer green parks over traffic corridors.',
    PM10: 'Coarse dust is leading — wear sunglasses/mask near roads and construction zones.',
    'O₃': 'Ground-level ozone peaks under bright sun — shift intense cardio to morning or dusk.',
    'NO₂': 'Traffic-linked nitrogen dioxide is elevated — avoid jogging beside busy highways.',
    'SO₂': 'Sulphur dioxide is slightly elevated — sensitive airways should minimize prolonged exposure.',
    CO: 'Keep indoor rooms ventilated away from idling vehicles and enclosed garages.',
  };

  const aqiTone: HealthGuidanceItem['tone'] =
    city.aqi <= 100 ? 'good' : city.aqi <= 200 ? 'moderate' : 'caution';

  const uvTone: HealthGuidanceItem['tone'] =
    city.uvIndex >= 8 ? 'caution' : city.uvIndex >= 5 ? 'moderate' : 'good';

  const uvDetail =
    city.uvIndex >= 8
      ? 'Use SPF 30+, hat, and shade between 11 AM and 4 PM.'
      : city.uvIndex >= 5
      ? 'Apply sunglasses and light sun protection during midday.'
      : 'Low solar stress — comfortable UV exposure throughout the day.';

  const hydrationDetail =
    city.tempC >= 33
      ? 'Warm conditions raise dehydration risk — carry water for walks over 20 minutes.'
      : city.humidity >= 75
      ? 'High humidity slows cooling — pace strenuous climbs and sip electrolytes.'
      : 'Mild thermal load — normal hydration suits most outdoor outings.';

  return [
    {
      id: 'mask',
      title: 'Mask & Breathing',
      status: city.maskAdvisory,
      detail: pollutantTip[dom] ?? city.healthTip,
      tone: aqiTone,
    },
    {
      id: 'exercise',
      title: 'Outdoor Workouts',
      status: city.outdoorExercise,
      detail:
        category === 'Good' || category === 'Satisfactory'
          ? `Full-length runs, cycling, and lake walks are safe at NAQI ${city.aqi}.`
          : `Reduce high-intensity cardio duration while NAQI reads ${city.aqi} (${category}).`,
      tone: aqiTone,
    },
    {
      id: 'ventilation',
      title: 'Indoor Air & Windows',
      status: city.ventilation,
      detail:
        city.aqi <= 100
          ? 'Cross-ventilate rooms to flush indoor CO₂ with fresh outdoor air.'
          : 'Keep windows closed during peak traffic hours; use filtered indoor air if available.',
      tone: aqiTone,
    },
    {
      id: 'uv-hydration',
      title: 'UV & Hydration',
      status: `UV ${city.uvIndex} · ${city.uvLabel}`,
      detail: `${uvDetail} ${hydrationDetail}`,
      tone: uvTone,
    },
  ];
}

/**
 * Evaluates a calendar event against current conditions and the 7-day outlook.
 */
export function getEventWeatherRisk(event: CalendarEvent, city: CityWeatherData): EventRisk {
  const weekdayMatch = city.daily.find((d) =>
    d.day.toLowerCase().startsWith(event.weekday.toLowerCase().slice(0, 3))
  );
  const rainChance = weekdayMatch ? weekdayMatch.rainChance : city.rainChance;
  const highC = weekdayMatch ? weekdayMatch.highC : city.highC;
  const uvIndex = weekdayMatch ? weekdayMatch.uvIndex : city.uvIndex;

  if (city.aqi >= 201) {
    return {
      level: 'alert',
      label: `NAQI ${city.aqi}`,
      detail: `Poor air quality (${city.aqi}) — consider N95 mask or indoor swap`,
    };
  }
  if (rainChance >= 60) {
    return {
      level: 'alert',
      label: `Rain ${rainChance}%`,
      detail: `High rain probability (${rainChance}%) forecast for ${event.weekday}`,
    };
  }
  if (highC >= 38) {
    return {
      level: 'alert',
      label: `Heat ${highC}°C`,
      detail: `Extreme afternoon heat expected — shift to early morning`,
    };
  }
  if (rainChance >= 35) {
    return {
      level: 'watch',
      label: `Rain ${rainChance}%`,
      detail: `Passing showers possible (${rainChance}%) — keep a light shell`,
    };
  }
  if (city.aqi >= 120) {
    return {
      level: 'watch',
      label: `NAQI ${city.aqi}`,
      detail: `Moderate particulate load — sensitive travelers should pace exertion`,
    };
  }
  if (uvIndex >= 8) {
    return {
      level: 'watch',
      label: `UV ${uvIndex}`,
      detail: `Strong UV expected — pack sunglasses & sunscreen`,
    };
  }

  return {
    level: 'good',
    label: `Clear · ${city.aqi}`,
    detail: `Favorable weather & NAQI ${city.aqi} for ${event.title}`,
  };
}

export function evaluateThresholdAlerts(
  city: CityWeatherData,
  thresholds: AlertThresholds
): AlertItem[] {
  const triggered: AlertItem[] = [];
  const nowStr = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

  if (city.aqi > thresholds.naqiMax) {
    triggered.push({
      id: `thr-naqi-${city.id}`,
      title: `Alert: NAQI ${city.aqi} exceeded ${thresholds.naqiMax}`,
      body: `${city.name} is currently ${city.naqiCategory ?? getNaqiCategory(city.aqi)} (dominant ${city.dominantPollutant || 'PM2.5'}). ${city.maskAdvisory}.`,
      time: nowStr,
      severity: 'moderate',
      read: false,
    });
  }

  if (city.uvIndex >= thresholds.uvMax) {
    triggered.push({
      id: `thr-uv-${city.id}`,
      title: `Alert: Peak UV ${city.uvIndex} reached ${thresholds.uvMax}+`,
      body: `Protect skin and eyes between 11 AM and 4 PM in ${city.name}.`,
      time: nowStr,
      severity: 'moderate',
      read: false,
    });
  }

  if (city.rainChance >= thresholds.rainMax) {
    triggered.push({
      id: `thr-rain-${city.id}`,
      title: `Alert: Rain chance ${city.rainChance}% (limit ${thresholds.rainMax}%)`,
      body: `Consider carrying an umbrella or rescheduling outdoor trails in ${city.name}.`,
      time: nowStr,
      severity: 'info',
      read: false,
    });
  }

  if (city.tempC >= thresholds.tempMaxC) {
    triggered.push({
      id: `thr-temp-${city.id}`,
      title: `Alert: Heat ${city.tempC}°C exceeded ${thresholds.tempMaxC}°C`,
      body: `High heat in ${city.name} — hydrate frequently and prefer shaded routes.`,
      time: nowStr,
      severity: 'moderate',
      read: false,
    });
  }

  return triggered;
}

export function getNearestStationForSpot(
  item: TravelRecommendation,
  city: CityWeatherData
) {
  if (typeof item.lat !== 'number' || typeof item.lon !== 'number' || city.stations.length === 0) {
    return city.stations[0] ?? null;
  }
  let best = city.stations[0];
  let bestDist = Infinity;
  for (const s of city.stations) {
    const d = Math.hypot(item.lat - s.lat, item.lon - s.lon);
    if (d < bestDist) {
      bestDist = d;
      best = s;
    }
  }
  return best;
}

export function getNaqiHexColor(aqi: number): string {
  if (aqi <= 50) return '#34D399';
  if (aqi <= 100) return '#A3E635';
  if (aqi <= 200) return '#FACC15';
  if (aqi <= 300) return '#FB923C';
  if (aqi <= 400) return '#F87171';
  return '#C084FC';
}
