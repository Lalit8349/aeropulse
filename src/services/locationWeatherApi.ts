import { ASSETS } from '../data/assets';
import {
  TRAVEL_RECOMMENDATIONS,
  type AlertItem,
  type CityWeatherData,
  type DailyEntry,
  type HourlyDetail,
  type HourlyEntry,
  type MonitoringStation,
  type PollutantItem,
  type WeatherConditionIcon,
} from '../data/weatherData';
import { calculateNaqi, getNaqiCategory, type NaqiCategory } from '../utils/naqi';
import { haversineKm, isNearBhopalCoords } from '../utils/smartGuidance';

function fetchWithTimeout(url: string, init?: RequestInit, timeoutMs = 6000): Promise<Response> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  return fetch(url, { ...init, signal: controller.signal }).finally(() =>
    window.clearTimeout(timer)
  );
}

export interface GeocodedPlace {
  id: string;
  name: string;
  displayLabel: string;
  subtitle: string;
  countryCode: string;
  lat: number;
  lon: number;
  type: string;
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

function buildPlaceId(name: string, context: string, cc: string, lat: number, lon: number): string {
  const base = slugify(`${name}-${context}-${cc}`) || 'place';
  const coordTag = `${Math.abs(Math.round(lat * 100))}${Math.abs(Math.round(lon * 100))}`.slice(0, 10);
  return `${base.slice(0, 50)}-${coordTag}`.slice(0, 64);
}

function mapWmoToWeather(code: number, isDay = 1): { condition: string; icon: WeatherConditionIcon } {
  if (code === 0) {
    return isDay
      ? { condition: 'Clear sky', icon: 'sunny' }
      : { condition: 'Clear night', icon: 'clear-night' };
  }
  if (code === 1 || code === 2) return { condition: 'Partly cloudy', icon: 'partly-cloudy' };
  if (code === 3) return { condition: 'Overcast', icon: 'cloudy' };
  if (code === 45 || code === 48) return { condition: 'Foggy', icon: 'cloudy' };
  if (code >= 51 && code <= 67) return { condition: 'Rain showers', icon: 'rainy' };
  if (code >= 71 && code <= 77) return { condition: 'Snow', icon: 'cloudy' };
  if (code >= 80 && code <= 82) return { condition: 'Rain showers', icon: 'rainy' };
  if (code >= 95) return { condition: 'Thunderstorm', icon: 'rainy' };
  return { condition: 'Partly cloudy', icon: 'partly-cloudy' };
}

function degToCompass(deg: number): string {
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return dirs[Math.round(deg / 45) % 8];
}

function getUvLabel(uv: number): string {
  if (uv >= 11) return 'Extreme';
  if (uv >= 8) return 'Very High';
  if (uv >= 6) return 'High';
  if (uv >= 3) return 'Moderate';
  return 'Low';
}

function formatHourLabel(isoTime: string): string {
  const date = new Date(isoTime);
  if (Number.isNaN(date.getTime())) return isoTime.slice(-5);
  return date.toLocaleTimeString([], { hour: 'numeric' });
}

function formatDayLabel(isoDate: string, idx: number): string {
  if (idx === 0) return 'Today';
  const date = new Date(`${isoDate}T12:00:00`);
  if (Number.isNaN(date.getTime())) return isoDate;
  return date.toLocaleDateString([], { weekday: 'short' });
}

function formatClockTime(isoTime?: string): string {
  if (!isoTime) return '—';
  const date = new Date(isoTime);
  if (Number.isNaN(date.getTime())) return isoTime.slice(-5);
  return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

interface ScoredPlace extends GeocodedPlace {
  rankScore: number;
}

/**
 * Search every city, sector, colony, park, street, village, and landmark on the map worldwide
 * using free keyless ArcGIS World Geocoder + Photon (OSM) + Nominatim (OSM) + Open-Meteo Geocoding.
 * Biases nearby localities (e.g., "Indrapuri" -> "Indrapuri, Bhopal") to rank first.
 */
export async function searchLocations(
  query: string,
  biasLat = 23.2599,
  biasLon = 77.4126
): Promise<GeocodedPlace[]> {
  const q = query.trim();
  if (q.length < 2) return [];

  const qLower = q.toLowerCase();

  const arcgisCandidatesUrl =
    `https://geocode.arcgis.com/arcgis/rest/services/World/GeocodeServer/findAddressCandidates` +
    `?SingleLine=${encodeURIComponent(q)}&location=${biasLon.toFixed(4)},${biasLat.toFixed(4)}` +
    `&f=json&maxLocations=10&outFields=Match_addr,ShortLabel,Nbrhd,District,City,Subregion,Region,CountryCode,Addr_type`;

  const arcgisSuggestUrl =
    `https://geocode.arcgis.com/arcgis/rest/services/World/GeocodeServer/suggest` +
    `?text=${encodeURIComponent(q)}&location=${biasLon.toFixed(4)},${biasLat.toFixed(4)}` +
    `&f=json&maxLocations=6`;

  const photonUrl =
    `https://photon.komoot.io/api/?q=${encodeURIComponent(q)}` +
    `&lat=${biasLat.toFixed(4)}&lon=${biasLon.toFixed(4)}&limit=8&lang=en`;

  const meteoUrl =
    `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}` +
    `&count=6&language=en&format=json`;

  const nominatimUrl =
    `https://nominatim.openstreetmap.org/search?format=jsonv2&q=${encodeURIComponent(q)}` +
    `&addressdetails=1&limit=6&viewbox=${(biasLon - 0.5).toFixed(3)},${(biasLat + 0.5).toFixed(3)},${(
      biasLon + 0.5
    ).toFixed(3)},${(biasLat - 0.5).toFixed(3)}&bounded=0`;

  const [arcgisRes, suggestRes, photonRes, meteoRes, nominatimRes] = await Promise.allSettled([
    fetchWithTimeout(arcgisCandidatesUrl),
    fetchWithTimeout(arcgisSuggestUrl),
    fetchWithTimeout(photonUrl),
    fetchWithTimeout(meteoUrl),
    fetchWithTimeout(nominatimUrl, { headers: { Accept: 'application/json' } }),
  ]);

  const candidates: ScoredPlace[] = [];
  const seenKeys = new Set<string>();
  const MAJOR_PLACE_TYPES = new Set([
    'city',
    'locality',
    'populated place',
    'municipality',
    'administrative',
    'state',
    'region',
    'country',
  ]);

  function pushCandidate(place: GeocodedPlace, sourceBoost: number) {
    const normName = place.name.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 22);
    const dedupeKey = `${place.lat.toFixed(1)},${place.lon.toFixed(1)}:${normName}`;
    if (seenKeys.has(dedupeKey)) return;
    seenKeys.add(dedupeKey);

    const distKm = haversineKm(biasLat, biasLon, place.lat, place.lon);
    const nameLower = place.name.toLowerCase();
    const typeLower = place.type.toLowerCase();
    const isExact = nameLower === qLower;
    const isMajorPlace = MAJOR_PLACE_TYPES.has(typeLower);
    const isMinorPoi =
      typeLower.includes('pointaddress') ||
      typeLower.includes('streetaddress') ||
      typeLower === 'poi';

    // Exact major city matches ("Mumbai") must ALWAYS outrank nearby POIs that merely contain the word
    const matchBoost = isExact
      ? isMajorPlace
        ? 85
        : 52
      : nameLower.startsWith(qLower)
      ? isMajorPlace
        ? 42
        : 22
      : nameLower.includes(qLower)
      ? isMinorPoi
        ? 4
        : 12
      : 0;

    const rawProximity =
      distKm < 25 ? 36 : distKm < 100 ? 22 : distKm < 500 ? 12 : distKm < 2000 ? 5 : 0;
    const proximityBoost = isExact || isMinorPoi ? Math.min(rawProximity, isExact ? 24 : 10) : rawProximity;

    candidates.push({
      ...place,
      rankScore: sourceBoost + proximityBoost + matchBoost,
    });
  }

  // 1) ArcGIS World Geocoder — unmatched coverage for colonies, sectors (e.g. Indrapuri Sector A/B/C), parks & POIs
  if (arcgisRes.status === 'fulfilled' && arcgisRes.value.ok) {
    try {
      const data = await arcgisRes.value.json();
      const items = Array.isArray(data?.candidates) ? data.candidates : [];
      for (const item of items) {
        const attrs = item?.attributes ?? {};
        const loc = item?.location;
        if (!loc || typeof loc.y !== 'number' || typeof loc.x !== 'number') continue;
        const lat = Number(loc.y);
        const lon = Number(loc.x);
        const rawAddr = String(item.address || attrs.Match_addr || '').trim();
        const shortLabel = String(
          attrs.ShortLabel || attrs.Nbrhd || attrs.District || rawAddr.split(',')[0] || ''
        ).trim();
        if (!shortLabel) continue;
        const city = String(attrs.City || attrs.District || '').trim();
        const cc = String(attrs.CountryCode || '').toUpperCase().slice(0, 3) || 'GL';
        const displayLabel =
          city && city.toLowerCase() !== shortLabel.toLowerCase()
            ? `${shortLabel}, ${city}`
            : shortLabel;
        const subtitleParts = rawAddr
          .split(',')
          .map((s: string) => s.trim())
          .filter((s: string) => s && s.toLowerCase() !== shortLabel.toLowerCase());
        const subtitle = Array.from(new Set(subtitleParts)).join(', ') || String(attrs.Region || cc);

        pushCandidate(
          {
            id: buildPlaceId(shortLabel, city || String(attrs.Region || ''), cc, lat, lon),
            name: shortLabel,
            displayLabel,
            subtitle,
            countryCode: cc === 'IND' ? 'IN' : cc.slice(0, 2),
            lat,
            lon,
            type: String(attrs.Addr_type || 'locality').toLowerCase(),
          },
          Number(item.score ?? 85) * 0.4
        );
      }
    } catch {
      // Ignore parse error
    }
  }

  // 2) Resolve top ArcGIS suggest entries (catches "Indrapuri Sector A", "Indrapuri Colony Park", etc.)
  if (suggestRes.status === 'fulfilled' && suggestRes.value.ok) {
    try {
      const data = await suggestRes.value.json();
      const suggestions = Array.isArray(data?.suggestions) ? data.suggestions.slice(0, 4) : [];
      const resolved = await Promise.allSettled(
        suggestions.map((s: { text: string; magicKey: string }) =>
          fetch(
            `https://geocode.arcgis.com/arcgis/rest/services/World/GeocodeServer/findAddressCandidates` +
              `?SingleLine=${encodeURIComponent(s.text)}&magicKey=${encodeURIComponent(s.magicKey)}` +
              `&f=json&maxLocations=1&outFields=Match_addr,ShortLabel,City,Region,CountryCode`
          ).then((r) => (r.ok ? r.json() : null))
        )
      );
      for (let i = 0; i < resolved.length; i++) {
        const res = resolved[i];
        if (res.status !== 'fulfilled' || !res.value?.candidates?.[0]) continue;
        const c = res.value.candidates[0];
        const attrs = c.attributes ?? {};
        const lat = Number(c.location?.y);
        const lon = Number(c.location?.x);
        if (Number.isNaN(lat) || Number.isNaN(lon)) continue;
        const suggestionText = String(suggestions[i]?.text || c.address || '').trim();
        const parts = suggestionText.split(',').map((p: string) => p.trim()).filter(Boolean);
        const shortLabel = String(attrs.ShortLabel || parts[0] || '').trim();
        if (!shortLabel) continue;
        const city = String(attrs.City || '').trim();
        const cc = String(attrs.CountryCode || '').toUpperCase().slice(0, 3) || 'GL';
        const displayLabel =
          city && city.toLowerCase() !== shortLabel.toLowerCase()
            ? `${shortLabel}, ${city}`
            : shortLabel;
        const subtitle = parts.slice(1).join(', ') || String(attrs.Region || cc);

        pushCandidate(
          {
            id: buildPlaceId(shortLabel, city || String(attrs.Region || ''), cc, lat, lon),
            name: shortLabel,
            displayLabel,
            subtitle,
            countryCode: cc === 'IND' ? 'IN' : cc.slice(0, 2),
            lat,
            lon,
            type: 'sector',
          },
          38
        );
      }
    } catch {
      // Ignore parse error
    }
  }

  // 3) Photon (OpenStreetMap)
  if (photonRes.status === 'fulfilled' && photonRes.value.ok) {
    try {
      const data = await photonRes.value.json();
      const features = Array.isArray(data?.features) ? data.features : [];
      for (const f of features) {
        const p = f?.properties;
        const coords = f?.geometry?.coordinates;
        if (!p || !Array.isArray(coords) || coords.length < 2) continue;
        const lon = Number(coords[0]);
        const lat = Number(coords[1]);
        const name = String(p.name || p.city || p.district || p.suburb || '').trim();
        if (!name || Number.isNaN(lat) || Number.isNaN(lon)) continue;
        const localityParts = [p.city, p.county, p.state, p.country].filter(
          (v) => v && String(v).toLowerCase() !== name.toLowerCase()
        );
        const subtitle = Array.from(new Set(localityParts.map(String))).join(', ');
        const cc = String(p.countrycode || '').toUpperCase() || 'GL';

        pushCandidate(
          {
            id: buildPlaceId(name, String(p.city || p.county || p.state || ''), cc, lat, lon),
            name,
            displayLabel: p.city && p.city !== name ? `${name}, ${p.city}` : name,
            subtitle: subtitle || cc,
            countryCode: cc,
            lat,
            lon,
            type: String(p.osm_value || p.type || 'place'),
          },
          28
        );
      }
    } catch {
      // Ignore parse error
    }
  }

  // 4) Nominatim (OpenStreetMap) — catches exact streets, colonies, villages & POIs
  if (nominatimRes.status === 'fulfilled' && nominatimRes.value.ok) {
    try {
      const items = await nominatimRes.value.json();
      if (Array.isArray(items)) {
        for (const item of items) {
          const lat = Number(item.lat);
          const lon = Number(item.lon);
          const addr = item.address ?? {};
          const name = String(
            item.name ||
              addr.neighbourhood ||
              addr.suburb ||
              addr.village ||
              addr.town ||
              addr.city ||
              String(item.display_name || '').split(',')[0] ||
              ''
          ).trim();
          if (!name || Number.isNaN(lat) || Number.isNaN(lon)) continue;
          const city = String(addr.city || addr.town || addr.county || '').trim();
          const cc = String(addr.country_code || 'gl').toUpperCase();
          const displayLabel =
            city && city.toLowerCase() !== name.toLowerCase() ? `${name}, ${city}` : name;
          const subtitle = String(item.display_name || '')
            .split(',')
            .map((s: string) => s.trim())
            .filter((s: string) => s && s.toLowerCase() !== name.toLowerCase())
            .join(', ');

          pushCandidate(
            {
              id: buildPlaceId(name, city || String(addr.state || ''), cc, lat, lon),
              name,
              displayLabel,
              subtitle: subtitle || cc,
              countryCode: cc,
              lat,
              lon,
              type: String(item.type || item.addresstype || 'place'),
            },
            26
          );
        }
      }
    } catch {
      // Ignore parse error
    }
  }

  // 5) Open-Meteo Geocoding — global cities & towns
  if (meteoRes.status === 'fulfilled' && meteoRes.value.ok) {
    try {
      const data = await meteoRes.value.json();
      const items = Array.isArray(data?.results) ? data.results : [];
      for (const item of items) {
        const name = String(item.name || '').trim();
        const lat = Number(item.latitude);
        const lon = Number(item.longitude);
        if (!name || Number.isNaN(lat) || Number.isNaN(lon)) continue;
        const cc = String(item.country_code || '').toUpperCase() || 'GL';
        const subtitle = [item.admin2, item.admin1, item.country].filter(Boolean).join(', ');

        pushCandidate(
          {
            id: buildPlaceId(name, String(item.admin1 || ''), cc, lat, lon),
            name,
            displayLabel: name,
            subtitle: subtitle || cc,
            countryCode: cc,
            lat,
            lon,
            type: 'city',
          },
          22
        );
      }
    } catch {
      // Ignore parse error
    }
  }

  return candidates
    .sort((a, b) => b.rankScore - a.rankScore)
    .slice(0, 12)
    .map(({ rankScore: _score, ...place }) => place);
}

/**
 * Reverse geocode any clicked map pin or GPS coordinate into an exact colony/sector/street name.
 * Uses free keyless ArcGIS World Geocoder first, with BigDataCloud fallback.
 */
export async function reverseGeocode(lat: number, lon: number): Promise<GeocodedPlace> {
  try {
    const res = await fetch(
      `https://geocode.arcgis.com/arcgis/rest/services/World/GeocodeServer/reverseGeocode` +
        `?location=${lon.toFixed(6)},${lat.toFixed(6)}&f=json&langCode=en`
    );
    if (res.ok) {
      const data = await res.json();
      const a = data?.address;
      if (a) {
        const primary = String(
          a.Neighborhood || a.District || a.Address || a.City || a.Subregion || 'Pinned Spot'
        ).trim();
        const city = String(a.City || a.Subregion || '').trim();
        const ccRaw = String(a.CountryCode || 'GL').toUpperCase();
        const cc = ccRaw === 'IND' ? 'IN' : ccRaw.slice(0, 2);
        const displayLabel =
          city && city.toLowerCase() !== primary.toLowerCase() ? `${primary}, ${city}` : primary;
        const subtitle = [city, a.Region, a.CntryName]
          .filter((v) => v && String(v).toLowerCase() !== primary.toLowerCase())
          .join(', ');
        return {
          id: buildPlaceId(primary, city || String(a.Region || ''), cc, lat, lon),
          name: primary,
          displayLabel,
          subtitle: subtitle || `${lat.toFixed(3)}, ${lon.toFixed(3)}`,
          countryCode: cc,
          lat,
          lon,
          type: 'pin',
        };
      }
    }
  } catch {
    // Fallback below
  }

  try {
    const res = await fetch(
      `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=en`
    );
    if (res.ok) {
      const data = await res.json();
      const locality = data.locality || data.city || data.principalSubdivision || 'Pinned Location';
      const city = data.city && data.city !== locality ? data.city : '';
      const cc = String(data.countryCode || 'GL').toUpperCase();
      return {
        id: buildPlaceId(locality, city || String(data.principalSubdivision || ''), cc, lat, lon),
        name: locality,
        displayLabel: city ? `${locality}, ${city}` : locality,
        subtitle: [city, data.principalSubdivision, data.countryName].filter(Boolean).join(', '),
        countryCode: cc,
        lat,
        lon,
        type: 'pin',
      };
    }
  } catch {
    // Coordinate fallback below
  }

  return {
    id: buildPlaceId('pin', `${lat.toFixed(2)}`, 'gl', lat, lon),
    name: `${lat.toFixed(3)}, ${lon.toFixed(3)}`,
    displayLabel: `${lat.toFixed(3)}, ${lon.toFixed(3)}`,
    subtitle: 'Selected map point',
    countryCode: 'GL',
    lat,
    lon,
    type: 'pin',
  };
}

function buildPollutantLevel(subIndex: number): { level: string; category: NaqiCategory } {
  const category = getNaqiCategory(subIndex);
  return { level: category, category };
}

/**
 * Fetch accurate live Weather + raw pollutants + CPCB NAQI + 24h trend
 * + 4 surrounding sector readings using free keyless Open-Meteo APIs.
 */
export async function fetchLiveCityReport(
  place: GeocodedPlace,
  existing?: CityWeatherData
): Promise<CityWeatherData> {
  const { lat, lon } = place;

  // Query 4 nearby surrounding sector points (~3.5 km offset N, E, S, W) in one single batch call
  const offset = 0.032;
  const stationDefs = [
    { id: 'center', name: place.name, shortName: place.name.slice(0, 14), lat, lon, topPercent: 50, leftPercent: 50 },
    { id: 'north', name: `${place.name} North`, shortName: 'North', lat: lat + offset, lon, topPercent: 26, leftPercent: 48 },
    { id: 'east', name: `${place.name} East`, shortName: 'East', lat, lon: lon + offset, topPercent: 52, leftPercent: 74 },
    { id: 'south', name: `${place.name} South`, shortName: 'South', lat: lat - offset, lon, topPercent: 74, leftPercent: 52 },
    { id: 'west', name: `${place.name} West`, shortName: 'West', lat, lon: lon - offset, topPercent: 48, leftPercent: 24 },
  ];

  const batchLats = stationDefs.map((s) => s.lat.toFixed(4)).join(',');
  const batchLons = stationDefs.map((s) => s.lon.toFixed(4)).join(',');

  const [weatherRes, airBatchRes] = await Promise.all([
    fetchWithTimeout(
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
        `&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,surface_pressure,wind_speed_10m,wind_direction_10m,precipitation` +
        `&hourly=temperature_2m,weather_code,precipitation_probability,visibility,uv_index,wind_speed_10m` +
        `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,uv_index_max,sunrise,sunset,wind_speed_10m_max,relative_humidity_2m_mean` +
        `&timezone=auto&forecast_days=7`,
      undefined,
      10000
    ),
    fetchWithTimeout(
      `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${batchLats}&longitude=${batchLons}` +
        `&current=pm2_5,pm10,nitrogen_dioxide,sulphur_dioxide,ozone,carbon_monoxide,us_aqi,european_aqi` +
        `&hourly=pm2_5,pm10,nitrogen_dioxide,sulphur_dioxide,ozone,carbon_monoxide` +
        `&timezone=auto&past_days=1&forecast_days=2`,
      undefined,
      10000
    ),
  ]);

  if (!weatherRes.ok || !airBatchRes.ok) {
    throw new Error('Unable to fetch live weather or air quality report');
  }

  const weatherJson = await weatherRes.json();
  const airRaw = await airBatchRes.json();
  const airList = Array.isArray(airRaw) ? airRaw : [airRaw];
  const primaryAir = airList[0];

  const curW = weatherJson.current;
  const curA = primaryAir?.current ?? {};
  const mappedNow = mapWmoToWeather(Number(curW.weather_code ?? 0), Number(curW.is_day ?? 1));

  // Raw pollutant concentrations from Open-Meteo (µg/m³); CO needs conversion to mg/m³ for CPCB NAQI
  const pm25 = Number(curA.pm2_5 ?? 0);
  const pm10 = Number(curA.pm10 ?? 0);
  const no2 = Number(curA.nitrogen_dioxide ?? 0);
  const so2 = Number(curA.sulphur_dioxide ?? 0);
  const o3 = Number(curA.ozone ?? 0);
  const coUg = Number(curA.carbon_monoxide ?? 0);
  const coMg = Number((coUg / 1000).toFixed(2));

  const naqi = calculateNaqi({ pm25, pm10, no2, so2, o3, coMgM3: coMg });

  const pollutants: PollutantItem[] = [
    {
      name: 'PM2.5',
      symbol: 'PM2.5',
      value: Number(pm25.toFixed(1)),
      unit: 'µg/m³',
      ...buildPollutantLevel(naqi.subIndices.pm25),
      guideline: `NAQI sub-index: ${naqi.subIndices.pm25} · Good ≤ 30`,
    },
    {
      name: 'PM10',
      symbol: 'PM10',
      value: Number(pm10.toFixed(1)),
      unit: 'µg/m³',
      ...buildPollutantLevel(naqi.subIndices.pm10),
      guideline: `NAQI sub-index: ${naqi.subIndices.pm10} · Good ≤ 50`,
    },
    {
      name: 'Ozone (O₃)',
      symbol: 'O₃',
      value: Math.round(o3),
      unit: 'µg/m³',
      ...buildPollutantLevel(naqi.subIndices.o3),
      guideline: `NAQI sub-index: ${naqi.subIndices.o3} · Good ≤ 50`,
    },
    {
      name: 'NO₂',
      symbol: 'NO₂',
      value: Math.round(no2),
      unit: 'µg/m³',
      ...buildPollutantLevel(naqi.subIndices.no2),
      guideline: `NAQI sub-index: ${naqi.subIndices.no2} · Good ≤ 40`,
    },
    {
      name: 'SO₂',
      symbol: 'SO₂',
      value: Math.round(so2),
      unit: 'µg/m³',
      ...buildPollutantLevel(naqi.subIndices.so2),
      guideline: `NAQI sub-index: ${naqi.subIndices.so2} · Good ≤ 40`,
    },
    {
      name: 'CO',
      symbol: 'CO',
      value: coMg,
      unit: 'mg/m³',
      ...buildPollutantLevel(naqi.subIndices.co),
      guideline: `NAQI sub-index: ${naqi.subIndices.co} · Good ≤ 1.0`,
    },
  ];

  const hourlyAirTimes: string[] = primaryAir?.hourly?.time ?? [];
  const hourlyPm25: number[] = primaryAir?.hourly?.pm2_5 ?? [];
  const hourlyPm10: number[] = primaryAir?.hourly?.pm10 ?? [];
  const hourlyNo2: number[] = primaryAir?.hourly?.nitrogen_dioxide ?? [];
  const hourlySo2: number[] = primaryAir?.hourly?.sulphur_dioxide ?? [];
  const hourlyO3: number[] = primaryAir?.hourly?.ozone ?? [];
  const hourlyCo: number[] = primaryAir?.hourly?.carbon_monoxide ?? [];

  const nowIsoPrefix = String(curW.time ?? '').slice(0, 13);
  let nowIdx = hourlyAirTimes.findIndex((t) => t.startsWith(nowIsoPrefix));
  if (nowIdx < 0) nowIdx = Math.max(0, Math.min(hourlyAirTimes.length - 1, 23));

  const trendSampleOffsets = [20, 16, 12, 8, 4, 0];
  const aqiTrend = trendSampleOffsets
    .map((back) => Math.max(0, nowIdx - back))
    .filter((idx) => idx < hourlyAirTimes.length)
    .map((idx) => {
      const pointNaqi = calculateNaqi({
        pm25: hourlyPm25[idx],
        pm10: hourlyPm10[idx],
        no2: hourlyNo2[idx],
        so2: hourlySo2[idx],
        o3: hourlyO3[idx],
        coMgM3: (hourlyCo[idx] ?? 0) / 1000,
      });
      return {
        time: formatHourLabel(hourlyAirTimes[idx]),
        value: pointNaqi.aqi,
      };
    });

  const wHourlyTimes: string[] = weatherJson.hourly?.time ?? [];
  const wHourlyTemps: number[] = weatherJson.hourly?.temperature_2m ?? [];
  const wHourlyCodes: number[] = weatherJson.hourly?.weather_code ?? [];
  const wHourlyRain: number[] = weatherJson.hourly?.precipitation_probability ?? [];
  const wHourlyVis: number[] = weatherJson.hourly?.visibility ?? [];
  const wHourlyUv: number[] = weatherJson.hourly?.uv_index ?? [];
  const wHourlyWind: number[] = weatherJson.hourly?.wind_speed_10m ?? [];

  let wNowIdx = wHourlyTimes.findIndex((t) => t.startsWith(nowIsoPrefix));
  if (wNowIdx < 0) wNowIdx = 0;

  const hourly: HourlyEntry[] = [];
  for (let i = 0; i < 5; i++) {
    const idx = wNowIdx + i;
    if (idx >= wHourlyTimes.length) break;
    const hDate = new Date(wHourlyTimes[idx]);
    const h24 = Number.isNaN(hDate.getTime()) ? (new Date().getHours() + i) % 24 : hDate.getHours();
    const isDayHr = i === 0 ? Number(curW.is_day ?? 1) : h24 >= 6 && h24 < 19 ? 1 : 0;
    const mapped = mapWmoToWeather(Number(wHourlyCodes[idx] ?? 0), isDayHr);
    hourly.push({
      time: i === 0 ? 'Now' : formatHourLabel(wHourlyTimes[idx]),
      tempC: Math.round(Number(wHourlyTemps[idx] ?? curW.temperature_2m)),
      icon: mapped.icon,
      condition: mapped.condition,
      rainChance: Math.round(Number(wHourlyRain[idx] ?? 0)),
    });
  }

  // Forward 16-hour rich series for Best Outdoor Windows + Interactive Hourly Charts
  const hourlyDetails: HourlyDetail[] = [];
  for (let i = 0; i < 16; i++) {
    const wIdx = wNowIdx + i;
    if (wIdx >= wHourlyTimes.length) break;
    const isoTime = wHourlyTimes[wIdx];
    const hourDate = new Date(isoTime);
    const hour24 = Number.isNaN(hourDate.getTime()) ? (new Date().getHours() + i) % 24 : hourDate.getHours();
    const isDayHr = hour24 >= 6 && hour24 < 19 ? 1 : 0;
    const mapped = mapWmoToWeather(Number(wHourlyCodes[wIdx] ?? 0), isDayHr);

    const aIdx = hourlyAirTimes.findIndex((t) => t.startsWith(isoTime.slice(0, 13)));
    const airIdx = aIdx >= 0 ? aIdx : Math.min(hourlyAirTimes.length - 1, nowIdx + i);
    const hPm25 = Number(hourlyPm25[airIdx] ?? pm25);
    const hPm10 = Number(hourlyPm10[airIdx] ?? pm10);
    const hNaqi = calculateNaqi({
      pm25: hPm25,
      pm10: hPm10,
      no2: hourlyNo2[airIdx] ?? no2,
      so2: hourlySo2[airIdx] ?? so2,
      o3: hourlyO3[airIdx] ?? o3,
      coMgM3: (hourlyCo[airIdx] ?? coUg) / 1000,
    });

    hourlyDetails.push({
      time: i === 0 ? 'Now' : formatHourLabel(isoTime),
      isoTime,
      hour24,
      tempC: Math.round(Number(wHourlyTemps[wIdx] ?? curW.temperature_2m)),
      icon: mapped.icon,
      condition: mapped.condition,
      rainChance: Math.round(Number(wHourlyRain[wIdx] ?? 0)),
      uvIndex: Number(Number(wHourlyUv[wIdx] ?? 0).toFixed(1)),
      windKmh: Math.round(Number(wHourlyWind[wIdx] ?? curW.wind_speed_10m ?? 0)),
      pm25: Number(hPm25.toFixed(1)),
      pm10: Number(hPm10.toFixed(1)),
      naqi: hNaqi.aqi,
      naqiCategory: hNaqi.category,
    });
  }

  const dTimes: string[] = weatherJson.daily?.time ?? [];
  const dMax: number[] = weatherJson.daily?.temperature_2m_max ?? [];
  const dMin: number[] = weatherJson.daily?.temperature_2m_min ?? [];
  const dCodes: number[] = weatherJson.daily?.weather_code ?? [];
  const dRain: number[] = weatherJson.daily?.precipitation_probability_max ?? [];
  const dUv: number[] = weatherJson.daily?.uv_index_max ?? [];
  const dWind: number[] = weatherJson.daily?.wind_speed_10m_max ?? [];
  const dHum: number[] = weatherJson.daily?.relative_humidity_2m_mean ?? [];

  const daily: DailyEntry[] = dTimes.slice(0, 7).map((dateStr, idx) => {
    const mapped = mapWmoToWeather(Number(dCodes[idx] ?? 0), 1);
    return {
      day: formatDayLabel(dateStr, idx),
      icon: mapped.icon,
      condition: mapped.condition,
      highC: Math.round(Number(dMax[idx] ?? curW.temperature_2m)),
      lowC: Math.round(Number(dMin[idx] ?? curW.temperature_2m)),
      rainChance: Math.round(Number(dRain[idx] ?? 0)),
      humidity: Math.round(Number(dHum[idx] ?? curW.relative_humidity_2m)),
      windKmh: Math.round(Number(dWind[idx] ?? curW.wind_speed_10m)),
      uvIndex: Math.round(Number(dUv[idx] ?? 0)),
    };
  });

  const stations: MonitoringStation[] = stationDefs.map((def, i) => {
    const sAir = airList[i]?.current ?? curA;
    const sNaqi = calculateNaqi({
      pm25: Number(sAir.pm2_5 ?? pm25),
      pm10: Number(sAir.pm10 ?? pm10),
      no2: Number(sAir.nitrogen_dioxide ?? no2),
      so2: Number(sAir.sulphur_dioxide ?? so2),
      o3: Number(sAir.ozone ?? o3),
      coMgM3: Number(sAir.carbon_monoxide ?? coUg) / 1000,
    });
    return {
      id: `${place.id}-${def.id}`,
      name: def.name,
      shortName: def.shortName,
      aqi: sNaqi.aqi,
      tempC: Math.round(Number(curW.temperature_2m) + (i === 1 ? -0.5 : i === 3 ? 0.5 : 0)),
      pm25: Number(Number(sAir.pm2_5 ?? pm25).toFixed(1)),
      windKmh: Math.round(Number(curW.wind_speed_10m ?? 0)),
      windDir: degToCompass(Number(curW.wind_direction_10m ?? 0)),
      windDeg: Math.round(Number(curW.wind_direction_10m ?? 0)),
      topPercent: def.topPercent,
      leftPercent: def.leftPercent,
      lat: def.lat,
      lon: def.lon,
    };
  });

  const isNearBhopal = isNearBhopalCoords(lat, lon);
  const matchingSpots = TRAVEL_RECOMMENDATIONS.filter(
    (item) => item.cityId === place.id || (isNearBhopal && item.cityId === 'bhopal')
  );
  const computedTrails = matchingSpots.filter((s) => s.type === 'trail').length;
  const computedActivities = matchingSpots.filter((s) => s.type === 'activity').length;
  const uvNow = Math.round(Number(dUv[0] ?? 0));
  const visKm = Math.max(1, Math.round(Number(wHourlyVis[wNowIdx] ?? 10000) / 1000));
  const updatedTime = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

  const alerts: AlertItem[] = [
    {
      id: `${place.id}-naqi`,
      title: `NAQI ${naqi.aqi} · ${naqi.category}`,
      body: `${place.displayLabel}: dominant pollutant ${naqi.dominantPollutant}. ${naqi.healthImpact}`,
      time: updatedTime,
      severity: naqi.aqi <= 100 ? 'good' : 'moderate',
      read: false,
    },
    {
      id: `${place.id}-uv`,
      title: `Peak UV ${uvNow} · ${getUvLabel(uvNow)}`,
      body: `Today's rain probability is ${daily[0]?.rainChance ?? 0}% with winds near ${Math.round(
        Number(curW.wind_speed_10m ?? 0)
      )} km/h.`,
      time: updatedTime,
      severity: 'info',
      read: false,
    },
  ];

  const isMorning = new Date().getHours() < 12;
  const isEvening = new Date().getHours() >= 18;

  return {
    id: place.id,
    name: place.name,
    countryCode: place.countryCode,
    locationPinLabel: place.displayLabel,
    subtitle: place.subtitle,
    lat,
    lon,
    greeting: isMorning ? 'Good Morning!' : isEvening ? 'Good Evening!' : 'Good Afternoon!',
    tempC: Math.round(Number(curW.temperature_2m ?? 0)),
    feelsLikeC: Math.round(Number(curW.apparent_temperature ?? curW.temperature_2m ?? 0)),
    highC: daily[0]?.highC ?? Math.round(Number(curW.temperature_2m ?? 0)),
    lowC: daily[0]?.lowC ?? Math.round(Number(curW.temperature_2m ?? 0)),
    condition: mappedNow.condition,
    icon: mappedNow.icon,
    humidity: Math.round(Number(curW.relative_humidity_2m ?? 0)),
    windKmh: Math.round(Number(curW.wind_speed_10m ?? 0)),
    windDir: degToCompass(Number(curW.wind_direction_10m ?? 0)),
    uvIndex: uvNow,
    uvLabel: getUvLabel(uvNow),
    pressureHpa: Math.round(Number(curW.surface_pressure ?? 1013)),
    visibilityKm: visKm,
    rainChance: daily[0]?.rainChance ?? 0,
    sunrise: formatClockTime(weatherJson.daily?.sunrise?.[0]),
    sunset: formatClockTime(weatherJson.daily?.sunset?.[0]),
    aqi: naqi.aqi,
    naqiCategory: naqi.category,
    dominantPollutant: naqi.dominantPollutant,
    aqiMessage: naqi.shortMessage,
    aqiDescription: naqi.healthImpact,
    aqiUpdatedAt: `Live NAQI · ${updatedTime}`,
    outdoorExercise: naqi.outdoorExercise,
    ventilation: naqi.ventilation,
    maskAdvisory: naqi.maskAdvisory,
    healthTip: naqi.healthTip,
    trailsCount: matchingSpots.length > 0 ? computedTrails : 2,
    activitiesCount: matchingSpots.length > 0 ? computedActivities : 2,
    pollutants,
    aqiTrend: aqiTrend.length > 0 ? aqiTrend : existing?.aqiTrend ?? [{ time: 'Now', value: naqi.aqi }],
    hourly: hourly.length > 0 ? hourly : existing?.hourly ?? [],
    hourlyDetails: hourlyDetails.length > 0 ? hourlyDetails : existing?.hourlyDetails ?? [],
    daily: daily.length > 0 ? daily : existing?.daily ?? [],
    stations,
    alerts,
    isLive: true,
    thumb: isNearBhopal ? ASSETS.bhopal.upperLake : ASSETS.mountainLake,
  };
}
