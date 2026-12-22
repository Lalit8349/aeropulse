import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import {
  CloudRain,
  Compass,
  Loader2,
  LocateFixed,
  MousePointerClick,
  Navigation,
  Pause,
  Play,
  Radar,
} from 'lucide-react';
import {
  TRAVEL_RECOMMENDATIONS,
  type CityWeatherData,
  type TempUnit,
  type WindUnit,
} from '../data/weatherData';
import { reverseGeocode, type GeocodedPlace } from '../services/locationWeatherApi';
import { getNaqiHexColor, getNearestStationForSpot, isNearBhopalCoords } from '../utils/smartGuidance';
import {
  formatTemp,
  formatWind,
  getAqiBadgeClasses,
  getAqiCategory,
  getAqiTextClass,
} from '../utils/weatherFormat';
import { LocationSearchBar } from './LocationSearchBar';

interface MapViewProps {
  city: CityWeatherData;
  tempUnit: TempUnit;
  windUnit: WindUnit;
  onSelectPlace: (place: GeocodedPlace) => void;
  onUseMyLocation?: () => void;
  isLoadingLocation?: boolean;
}

interface RadarFrame {
  time: number;
  path: string;
}

type MapLayer = 'Stations' | 'Temperature' | 'Wind';

const MAP_LAYERS: MapLayer[] = ['Stations', 'Temperature', 'Wind'];

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function MapView({
  city,
  tempUnit,
  windUnit,
  onSelectPlace,
  onUseMyLocation,
  isLoadingLocation = false,
}: MapViewProps) {
  const [activeLayer, setActiveLayer] = useState<MapLayer>('Stations');
  const [selectedStationId, setSelectedStationId] = useState<string>(city.stations[0]?.id ?? '');
  const [isInspectingPin, setIsInspectingPin] = useState(false);
  const [showZones, setShowZones] = useState(true);
  const [showSpots, setShowSpots] = useState(true);
  const [mapZoom, setMapZoom] = useState(12);
  const [showRadar, setShowRadar] = useState(false);
  const [radarFrames, setRadarFrames] = useState<RadarFrame[]>([]);
  const [radarHost, setRadarHost] = useState('https://tilecache.rainviewer.com');
  const [radarIndex, setRadarIndex] = useState(0);
  const [radarPlaying, setRadarPlaying] = useState(true);
  const [radarLoading, setRadarLoading] = useState(false);

  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const radarLayerRef = useRef<L.TileLayer | null>(null);
  const zonesLayerRef = useRef<L.LayerGroup | null>(null);
  const spotsLayerRef = useRef<L.LayerGroup | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const prevCityIdRef = useRef<string>(city.id);
  const onSelectPlaceRef = useRef(onSelectPlace);

  useEffect(() => {
    onSelectPlaceRef.current = onSelectPlace;
  }, [onSelectPlace]);

  useEffect(() => {
    setSelectedStationId(city.stations[0]?.id ?? '');
  }, [city.id, city.stations]);

  const selectedStation =
    city.stations.find((s) => s.id === selectedStationId) ?? city.stations[0] ?? {
      id: city.id,
      name: city.name,
      shortName: city.name,
      aqi: city.aqi,
      tempC: city.tempC,
      pm25: city.pollutants.find((p) => p.symbol === 'PM2.5')?.value ?? 0,
      windKmh: city.windKmh,
      windDir: city.windDir,
      windDeg: 0,
      topPercent: 50,
      leftPercent: 50,
      lat: city.lat,
      lon: city.lon,
    };
  const stationCategory = getAqiCategory(selectedStation.aqi);
  const selectedLat = selectedStation.lat ?? city.lat;
  const selectedLon = selectedStation.lon ?? city.lon;

  // Initialize Leaflet map once with click-anywhere live Weather & NAQI lookup
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [city.lat, city.lon],
      zoom: 12,
      zoomControl: true,
      scrollWheelZoom: true,
    });

    const tiles = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors',
      className: 'aeropulse-map-tiles',
    }).addTo(map);

    const zonesGroup = L.layerGroup().addTo(map);
    const spotsGroup = L.layerGroup().addTo(map);
    const markersGroup = L.layerGroup().addTo(map);

    map.on('zoomend', () => {
      setMapZoom(map.getZoom());
    });

    map.on('click', async (ev: L.LeafletMouseEvent) => {
      const { lat, lng } = ev.latlng;
      setIsInspectingPin(true);
      try {
        const place = await reverseGeocode(lat, lng);
        onSelectPlaceRef.current(place);
      } finally {
        setIsInspectingPin(false);
      }
    });

    mapRef.current = map;
    tileLayerRef.current = tiles;
    zonesLayerRef.current = zonesGroup;
    spotsLayerRef.current = spotsGroup;
    markersLayerRef.current = markersGroup;

    const timer = window.setTimeout(() => map.invalidateSize(), 120);

    return () => {
      window.clearTimeout(timer);
      if (radarLayerRef.current) {
        map.removeLayer(radarLayerRef.current);
        radarLayerRef.current = null;
      }
      map.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
      zonesLayerRef.current = null;
      spotsLayerRef.current = null;
      markersLayerRef.current = null;
    };
    // Intentionally initialize once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Recenter smoothly when city changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (prevCityIdRef.current !== city.id) {
      prevCityIdRef.current = city.id;
      map.flyTo([city.lat, city.lon], 13, { duration: 0.75 });
    }
  }, [city.id, city.lat, city.lon]);

  // Swap monochrome vs tinted tiles when switching layers
  useEffect(() => {
    const tiles = tileLayerRef.current;
    if (!tiles) return;
    const container = tiles.getContainer();
    if (!container) return;
    if (activeLayer === 'Stations') {
      container.classList.add('aeropulse-map-tiles');
      container.classList.remove('aeropulse-map-tiles-tint');
    } else {
      container.classList.add('aeropulse-map-tiles-tint');
      container.classList.remove('aeropulse-map-tiles');
    }
  }, [activeLayer]);

  // Render clickable NAQI / Temp / Wind markers
  useEffect(() => {
    const group = markersLayerRef.current;
    if (!group) return;
    group.clearLayers();

    city.stations.forEach((station) => {
      const lat = station.lat ?? city.lat;
      const lon = station.lon ?? city.lon;
      const isSelected = station.id === selectedStation.id;

      let label = '';
      if (activeLayer === 'Stations') {
        label = `${station.aqi} · ${escapeHtml(station.shortName)}`;
      } else if (activeLayer === 'Temperature') {
        label = `${escapeHtml(formatTemp(station.tempC, tempUnit, true))} · ${escapeHtml(
          station.shortName
        )}`;
      } else {
        label = `${escapeHtml(formatWind(station.windKmh, windUnit))} ${escapeHtml(
          station.windDir
        )}`;
      }

      const bgClasses = isSelected
        ? 'background:#FACC15;color:#0F172A;font-weight:700;border:1px solid #FEF08A;transform:translate(-50%,-50%) scale(1.06);z-index:500;'
        : 'background:rgba(11,16,26,0.94);color:#F8FAFC;font-weight:500;border:1px solid rgba(255,255,255,0.28);transform:translate(-50%,-50%);';

      const icon = L.divIcon({
        className: 'aeropulse-station-pin',
        iconSize: [0, 0],
        html: `<div style="position:relative;display:inline-flex;align-items:center;gap:5px;white-space:nowrap;padding:5px 10px;border-radius:9999px;font-family:'Spline Sans Mono',monospace;font-size:11px;line-height:1;box-shadow:0 8px 20px rgba(0,0,0,0.55);cursor:pointer;${bgClasses}">${label}</div>`,
      });

      const marker = L.marker([lat, lon], {
        icon,
        zIndexOffset: isSelected ? 600 : 100,
      });

      marker.on('click', (ev) => {
        L.DomEvent.stopPropagation(ev);
        setSelectedStationId(station.id);
      });

      marker.addTo(group);
    });
  }, [activeLayer, city.lat, city.lon, city.stations, selectedStation.id, tempUnit, windUnit]);

  // Color-coded NAQI zone circles
  useEffect(() => {
    const group = zonesLayerRef.current;
    if (!group) return;
    group.clearLayers();
    if (!showZones) return;

    city.stations.forEach((station) => {
      const color = getNaqiHexColor(station.aqi);
      L.circle([station.lat, station.lon], {
        radius: 1900,
        color,
        weight: 1.5,
        opacity: 0.5,
        fillColor: color,
        fillOpacity: 0.14,
        interactive: false,
      }).addTo(group);
    });
  }, [city.stations, showZones]);

  // Trail & Activity pins with live nearest-station NAQI badge
  useEffect(() => {
    const group = spotsLayerRef.current;
    if (!group) return;
    group.clearLayers();
    if (!showSpots) return;

    const isNearBhopal = isNearBhopalCoords(city.lat, city.lon);
    const spots = TRAVEL_RECOMMENDATIONS.filter(
      (item) =>
        typeof item.lat === 'number' &&
        typeof item.lon === 'number' &&
        (item.cityId === city.id || (isNearBhopal && item.cityId === 'bhopal'))
    );
    const showCompactDots = mapZoom < 14;

    spots.forEach((spot) => {
      if (typeof spot.lat !== 'number' || typeof spot.lon !== 'number') return;
      const nearest = getNearestStationForSpot(spot, city);
      const aqi = nearest?.aqi ?? city.aqi;
      const badgeColor = getNaqiHexColor(aqi);
      const shortTitle = spot.title.split(' ').slice(0, 2).join(' ');
      const html = showCompactDots
        ? `<div title="${escapeHtml(spot.title)} · NAQI ${aqi}" style="position:relative;width:14px;height:14px;border-radius:9999px;background:${badgeColor};border:2.5px solid #0B0F17;transform:translate(-50%,-50%);box-shadow:0 0 0 2px ${badgeColor}66,0 4px 12px rgba(0,0,0,0.65);cursor:pointer;"></div>`
        : `<div style="position:relative;display:inline-flex;align-items:center;gap:5px;white-space:nowrap;padding:4px 9px;border-radius:9999px;background:rgba(11,16,26,0.94);border:1px solid ${badgeColor};color:#F8FAFC;font-size:10px;font-weight:500;transform:translate(-50%,-50%);box-shadow:0 6px 16px rgba(0,0,0,0.55);"><span style="width:6px;height:6px;border-radius:9999px;background:${badgeColor};display:inline-block;flex-shrink:0;"></span><span>${escapeHtml(
            shortTitle
          )}</span><span style="font-family:'Spline Sans Mono',monospace;color:${badgeColor};">${aqi}</span></div>`;
      const icon = L.divIcon({
        className: 'aeropulse-spot-pin',
        iconSize: [0, 0],
        html,
      });
      const marker = L.marker([spot.lat, spot.lon], { icon, zIndexOffset: 250 });
      marker.bindPopup(
        `<div style="font-family:system-ui,sans-serif;min-width:170px;color:#F8FAFC;"><strong style="font-size:13px;">${escapeHtml(
          spot.title
        )}</strong><br/><span style="font-size:11px;color:#CBD5E1;">${escapeHtml(
          spot.location
        )} · ${escapeHtml(spot.distance)}</span><br/><span style="font-size:11px;font-weight:600;color:${badgeColor};">Live NAQI: ${aqi} (${escapeHtml(
          getAqiCategory(aqi)
        )})</span></div>`
      );
      marker.on('click', (ev) => L.DomEvent.stopPropagation(ev));
      marker.addTo(group);
    });
  }, [city, mapZoom, showSpots]);

  // Fetch free RainViewer live precipitation radar frames when toggled on
  useEffect(() => {
    if (!showRadar || radarFrames.length > 0) return;
    let cancelled = false;
    setRadarLoading(true);
    fetch('https://api.rainviewer.com/public/weather-maps.json')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data) return;
        const past = Array.isArray(data?.radar?.past) ? data.radar.past : [];
        const nowcast = Array.isArray(data?.radar?.nowcast) ? data.radar.nowcast : [];
        const frames = [...past.slice(-6), ...nowcast.slice(0, 3)].map(
          (f: { time: number; path: string }) => ({ time: f.time, path: f.path })
        );
        if (data.host) setRadarHost(data.host);
        if (frames.length > 0) {
          setRadarFrames(frames);
          setRadarIndex(Math.max(0, past.slice(-6).length - 1));
        }
      })
      .catch(() => {
        // Ignore network errors silently
      })
      .finally(() => {
        if (!cancelled) setRadarLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [radarFrames.length, showRadar]);

  // Animate RainViewer radar frames
  useEffect(() => {
    if (!showRadar || !radarPlaying || radarFrames.length < 2) return;
    const id = window.setInterval(() => {
      setRadarIndex((prev) => (prev + 1) % radarFrames.length);
    }, 950);
    return () => window.clearInterval(id);
  }, [radarFrames.length, radarPlaying, showRadar]);

  // Sync Leaflet RainViewer tile layer
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (radarLayerRef.current) {
      map.removeLayer(radarLayerRef.current);
      radarLayerRef.current = null;
    }

    if (!showRadar || radarFrames.length === 0) return;
    const frame = radarFrames[radarIndex % radarFrames.length];
    if (!frame) return;

    const layer = L.tileLayer(`${radarHost}${frame.path}/256/{z}/{x}/{y}/2/1_1.png`, {
      opacity: 0.58,
      zIndex: 20,
      maxNativeZoom: 7,
      maxZoom: 19,
      attribution: 'Radar &copy; RainViewer',
    });
    layer.addTo(map);
    radarLayerRef.current = layer;
  }, [radarFrames, radarHost, radarIndex, showRadar]);

  const activeRadarLabel = (() => {
    if (!showRadar || radarFrames.length === 0) return '';
    const frame = radarFrames[radarIndex % radarFrames.length];
    if (!frame) return '';
    const d = new Date(frame.time * 1000);
    return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  })();

  function handleRecenter() {
    const primary = city.stations[0];
    if (primary) setSelectedStationId(primary.id);
    mapRef.current?.flyTo([city.lat, city.lon], 13, { duration: 0.6 });
  }

  return (
    <section
      id="panel-map"
      role="tabpanel"
      aria-labelledby="dock-tab-map"
      className="flex flex-col gap-4 animate-view-enter"
    >
      {/* Worldwide search directly inside Map view — isolated above map stack */}
      <div className="relative z-[60]">
        <LocationSearchBar
          onSelectPlace={onSelectPlace}
          isLoadingLocation={isLoadingLocation || isInspectingPin}
          biasLat={city.lat}
          biasLon={city.lon}
          placeholder="Search Indrapuri, any colony, sector, or place on Earth…"
        />
      </div>

      <div className="relative z-0 isolate grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Interactive OpenStreetMap + Leaflet Sensor Map */}
        <div className="lg:col-span-8 rounded-[30px] crystal-glass-tile overflow-hidden flex flex-col">
          <div className="p-4 sm:p-5 border-b border-white/[0.14] flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-col min-w-0">
              <h2 className="font-display text-[20px] font-medium text-white truncate">
                {city.name} live sensor map
              </h2>
              <span className="text-[12px] text-[#CBD5E1] truncate">
                {city.locationPinLabel}
                {city.subtitle ? ` · ${city.subtitle}` : ''}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1 p-1 rounded-full fluid-glass-inset">
                {MAP_LAYERS.map((layer) => {
                  const isSelected = activeLayer === layer;
                  return (
                    <button
                      key={layer}
                      type="button"
                      onClick={() => setActiveLayer(layer)}
                      className={`px-3 py-1 rounded-full text-[12px] font-medium transition-all cursor-pointer whitespace-nowrap ${
                        isSelected
                          ? 'fluid-glass-pearl'
                          : 'text-white/80 hover:text-white'
                      }`}
                    >
                      {layer}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => setShowRadar((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-medium cursor-pointer transition-all ${
                  showRadar ? 'fluid-glass-butter' : 'fluid-glass-pill text-white/85'
                }`}
              >
                <Radar className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Radar</span>
              </button>

              <button
                type="button"
                onClick={() => setShowZones((prev) => !prev)}
                className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[12px] font-medium cursor-pointer transition-all ${
                  showZones ? 'fluid-glass-pearl' : 'fluid-glass-pill text-white/80'
                }`}
              >
                <span>Zones</span>
              </button>

              <button
                type="button"
                onClick={() => setShowSpots((prev) => !prev)}
                className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[12px] font-medium cursor-pointer transition-all ${
                  showSpots ? 'fluid-glass-pearl' : 'fluid-glass-pill text-white/80'
                }`}
              >
                <Compass className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Spots</span>
              </button>
            </div>
          </div>

          <div className="relative isolate h-[420px] sm:h-[480px] w-full overflow-hidden bg-[#0B0F17]">
            <div ref={mapContainerRef} className="w-full h-full z-0 cursor-crosshair" />

            {/* Subtle gradient tint overlay matching active layer */}
            <div
              className={`pointer-events-none absolute inset-0 z-[1] transition-colors duration-300 ${
                activeLayer === 'Temperature'
                  ? 'bg-gradient-to-tr from-black/20 via-transparent to-butter/20'
                  : activeLayer === 'Wind'
                  ? 'bg-gradient-to-r from-black/25 via-transparent to-sky-400/15'
                  : 'bg-transparent'
              }`}
            />

            {/* Floating click-anywhere hint — crisp dark glass pill */}
            <div className="pointer-events-none absolute top-3 left-14 right-3 sm:right-auto z-[400] w-fit max-w-[calc(100%-4.5rem)] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#0B101A]/90 border border-white/25 backdrop-blur-md shadow-xl text-[11px] font-medium text-[#F8FAFC]">
              {isInspectingPin || isLoadingLocation ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 text-butter animate-spin shrink-0" aria-hidden="true" />
                  <span className="truncate">Loading live weather &amp; NAQI…</span>
                </>
              ) : (
                <>
                  <MousePointerClick className="w-3.5 h-3.5 text-butter shrink-0" aria-hidden="true" />
                  <span className="truncate">Tap anywhere on map for weather &amp; NAQI</span>
                </>
              )}
            </div>

            {/* Live Rain Radar playback bar */}
            {showRadar && (
              <div className="absolute bottom-7 left-3 z-[400] inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#161512]/90 border border-white/20 text-white text-[11px] shadow-xl">
                <CloudRain className="w-3.5 h-3.5 text-sky-300 shrink-0" aria-hidden="true" />
                {radarLoading ? (
                  <span>Loading rain radar…</span>
                ) : radarFrames.length === 0 ? (
                  <span>No radar frames available</span>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => setRadarPlaying((p) => !p)}
                      aria-label={radarPlaying ? 'Pause radar' : 'Play radar'}
                      className="w-6 h-6 rounded-full bg-white/15 hover:bg-butter hover:text-[#0B0F17] flex items-center justify-center cursor-pointer"
                    >
                      {radarPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                    </button>
                    <input
                      type="range"
                      min={0}
                      max={Math.max(0, radarFrames.length - 1)}
                      value={radarIndex}
                      onChange={(e) => {
                        setRadarPlaying(false);
                        setRadarIndex(Number(e.target.value));
                      }}
                      className="w-20 accent-[#FCE57A] cursor-pointer"
                      aria-label="Radar time frame"
                    />
                    <span className="font-mono tabular-nums text-butter">{activeRadarLabel}</span>
                  </>
                )}
              </div>
            )}

            <div className="absolute bottom-7 right-3 z-[400] flex flex-col gap-2">
              {onUseMyLocation && (
                <button
                  type="button"
                  onClick={onUseMyLocation}
                  aria-label="Jump to my GPS location"
                  title="Use my GPS location"
                  className="w-10 h-10 rounded-full fluid-glass-pill text-white hover:text-butter flex items-center justify-center hover:scale-105 cursor-pointer"
                >
                  <Navigation className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                onClick={handleRecenter}
                aria-label="Center on primary station"
                title="Recenter map"
                className="w-10 h-10 rounded-full fluid-glass-butter flex items-center justify-center hover:scale-105 cursor-pointer"
              >
                <LocateFixed className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        {/* Selected Station Telemetry Card */}
        <div className="lg:col-span-4 rounded-[30px] crystal-glass-tile p-6 flex flex-col justify-between gap-6">
          <div className="flex flex-col gap-1">
            <span className="text-[12px] text-[#94A3B8]">Selected grid point</span>
            <h3 className="font-display text-[28px] leading-tight text-white">
              {selectedStation.name}
            </h3>
            <span className="font-mono text-[12px] text-[#94A3B8] tabular-nums">
              {selectedLat.toFixed(4)}, {selectedLon.toFixed(4)}
            </span>
          </div>

          <div className="flex items-center justify-between p-4 rounded-2xl fluid-glass-inset">
            <div className="flex flex-col gap-0.5">
              <span className="text-[12px] text-[#94A3B8]">CPCB NAQI</span>
              <span
                className={`font-display text-[48px] leading-none tabular-nums ${getAqiTextClass(
                  stationCategory
                )}`}
              >
                {selectedStation.aqi}
              </span>
              {city.dominantPollutant && (
                <span className="text-[11px] text-[#94A3B8]">
                  Main: <strong className="text-white/90">{city.dominantPollutant}</strong>
                </span>
              )}
            </div>
            <span
              className={`px-3.5 py-1.5 rounded-full text-[12px] font-medium whitespace-nowrap ${getAqiBadgeClasses(
                stationCategory
              )}`}
            >
              {stationCategory}
            </span>
          </div>

          <div className="flex flex-col gap-3.5 pt-3 border-t border-white/[0.08] text-[14px]">
            <div className="flex items-center justify-between">
              <span className="text-[#94A3B8]">Temperature</span>
              <span className="font-mono text-white tabular-nums">
                {formatTemp(selectedStation.tempC, tempUnit, true)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#94A3B8]">PM2.5</span>
              <span className="font-mono text-white tabular-nums">
                {selectedStation.pm25} µg/m³
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#94A3B8]">Wind vector</span>
              <span className="inline-flex items-center gap-1.5 font-mono text-white tabular-nums">
                <Navigation
                  className="w-3.5 h-3.5 text-butter shrink-0"
                  style={{ transform: `rotate(${selectedStation.windDeg}deg)` }}
                  aria-hidden="true"
                />
                {formatWind(selectedStation.windKmh, windUnit)} {selectedStation.windDir}
              </span>
            </div>
            <div className="flex items-center justify-between text-[12px] pt-2 border-t border-white/[0.06]">
              <span className="text-[#94A3B8]">Report status</span>
              <span className="font-mono text-[#E2E8F0]">{city.aqiUpdatedAt}</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
