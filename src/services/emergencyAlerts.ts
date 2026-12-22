import type { CityWeatherData } from '../data/weatherData';

export type EmergencySeverity = 'critical' | 'warning';

export interface EmergencyAlert {
  id: string;
  source: 'weather' | 'air' | 'disaster' | 'official';
  severity: EmergencySeverity;
  title: string;
  body: string;
  issuedAt: string;
  actionTip: string;
}

export interface EmergencyPrefs {
  phoneAlertsEnabled: boolean;
  soundEnabled: boolean;
  monitorIntervalMins: number;
}

export const DEFAULT_EMERGENCY_PREFS: EmergencyPrefs = {
  phoneAlertsEnabled: false,
  soundEnabled: true,
  monitorIntervalMins: 10,
};

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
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

export function isNotificationSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export function getNotificationPermission(): NotificationPermission | 'unsupported' {
  if (!isNotificationSupported()) return 'unsupported';
  return Notification.permission;
}

export async function registerServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return null;
  try {
    const registration = await navigator.serviceWorker.register('/sw.js', { scope: '/' });
    return registration;
  } catch {
    return null;
  }
}

export async function requestNotificationPermission(): Promise<
  NotificationPermission | 'unsupported'
> {
  if (!isNotificationSupported()) return 'unsupported';
  try {
    const result = await Notification.requestPermission();
    return result;
  } catch {
    return Notification.permission;
  }
}

/**
 * Play a short subtle two-tone alert chime via Web Audio API (no external audio file needed).
 */
export function playEmergencyChime(severity: EmergencySeverity = 'critical'): void {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const tones = severity === 'critical' ? [880, 660, 880] : [620, 740];
    tones.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.2);
      gain.gain.setValueAtTime(0.0001, now + idx * 0.2);
      gain.gain.exponentialRampToValueAtTime(0.12, now + idx * 0.2 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.2 + 0.17);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.2);
      osc.stop(now + idx * 0.2 + 0.19);
    });
  } catch {
    // Ignore audio block before user gesture
  }
}

/**
 * Send a real outside-the-app OS notification using ServiceWorkerRegistration when available
 * (required on Android Chrome & iOS installed PWAs), falling back to Notification API on desktop.
 */
export async function sendPhoneNotification(alert: EmergencyAlert): Promise<boolean> {
  if (!isNotificationSupported() || Notification.permission !== 'granted') return false;

  const title =
    alert.severity === 'critical' ? `EMERGENCY: ${alert.title}` : `Alert: ${alert.title}`;
  const options: NotificationOptions & {
    vibrate?: number[];
    renotify?: boolean;
  } = {
    body: `${alert.body}\n${alert.actionTip}`,
    icon: '/pwa-192x192.png',
    badge: '/pwa-192x192.png',
    tag: alert.id,
    renotify: true,
    requireInteraction: alert.severity === 'critical',
    vibrate: alert.severity === 'critical' ? [280, 120, 280, 120, 420] : [200, 100, 200],
    data: { url: '/', alertId: alert.id },
  };

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg) {
        await reg.showNotification(title, options);
        return true;
      }
    }
    // Fallback direct Notification constructor (desktop browsers)
    const n = new Notification(title, {
      body: options.body,
      icon: options.icon,
      tag: options.tag,
    });
    n.onclick = () => {
      window.focus();
      n.close();
    };
    return true;
  } catch {
    return false;
  }
}

export async function sendTestEmergencyNotification(cityName: string): Promise<boolean> {
  return sendPhoneNotification({
    id: `test-${Date.now()}`,
    source: 'weather',
    severity: 'warning',
    title: `Test Emergency Alert · ${cityName}`,
    body: 'Phone notifications are active! You will receive severe weather, disaster, and hazardous air alerts here.',
    issuedAt: new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }),
    actionTip: 'Tap to return to AeroPulse.',
  });
}

/**
 * Evaluate local weather & CPCB NAQI readings for real emergency situations.
 */
export function evaluateLocalEmergencies(city: CityWeatherData): EmergencyAlert[] {
  const alerts: EmergencyAlert[] = [];
  const issuedAt = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  const condLower = city.condition.toLowerCase();

  // 1. Severe / Very Poor CPCB NAQI emergency
  if (city.aqi >= 401) {
    alerts.push({
      id: `emg-naqi-severe-${city.id}`,
      source: 'air',
      severity: 'critical',
      title: `Severe Air Emergency (NAQI ${city.aqi}) in ${city.name}`,
      body: `Hazardous air quality led by ${city.dominantPollutant || 'PM2.5'}. Serious risk even for healthy individuals.`,
      issuedAt,
      actionTip: 'Stay indoors, seal windows, run air purification, and wear N95 if stepping out.',
    });
  } else if (city.aqi >= 301) {
    alerts.push({
      id: `emg-naqi-vp-${city.id}`,
      source: 'air',
      severity: 'warning',
      title: `Very Poor Air Alert (NAQI ${city.aqi}) in ${city.name}`,
      body: `Prolonged exposure may cause respiratory illness. Dominant pollutant: ${city.dominantPollutant || 'PM2.5'}.`,
      issuedAt,
      actionTip: 'Avoid outdoor workouts and wear a fitted N95 mask outdoors.',
    });
  }

  // 2. Thunderstorm / Lightning / Severe Storm
  if (condLower.includes('thunderstorm') || condLower.includes('hail')) {
    alerts.push({
      id: `emg-storm-${city.id}`,
      source: 'weather',
      severity: 'critical',
      title: `Severe Thunderstorm Alert · ${city.name}`,
      body: `Active thunderstorm conditions detected with ${city.windKmh} km/h winds and ${city.rainChance}% rain probability.`,
      issuedAt,
      actionTip: 'Move indoors away from trees, open water, metal poles, and exposed rooftops.',
    });
  }

  // 3. Extreme Heatwave / Coldwave
  if (city.tempC >= 41 || city.feelsLikeC >= 44) {
    alerts.push({
      id: `emg-heat-${city.id}`,
      source: 'weather',
      severity: 'critical',
      title: `Extreme Heatwave Warning (${city.tempC}°C) · ${city.name}`,
      body: `Feels like ${city.feelsLikeC}°C — high risk of heat exhaustion or heatstroke.`,
      issuedAt,
      actionTip: 'Avoid peak sun (11 AM–4 PM), drink electrolytes frequently, and stay in shaded/cooled rooms.',
    });
  } else if (city.tempC <= 2) {
    alerts.push({
      id: `emg-cold-${city.id}`,
      source: 'weather',
      severity: 'warning',
      title: `Freeze / Coldwave Alert (${city.tempC}°C) · ${city.name}`,
      body: `Near-freezing temperature detected in ${city.name} (feels like ${city.feelsLikeC}°C).`,
      issuedAt,
      actionTip: 'Dress in warm layers and protect exposed pipes, pets, and sensitive plants.',
    });
  }

  // 4. Dangerous Wind / Gale Gusts
  if (city.windKmh >= 55) {
    alerts.push({
      id: `emg-wind-${city.id}`,
      source: 'weather',
      severity: city.windKmh >= 75 ? 'critical' : 'warning',
      title: `High Wind Warning (${city.windKmh} km/h) · ${city.name}`,
      body: `Strong winds from ${city.windDir} may cause falling branches, flying debris, or power flickers.`,
      issuedAt,
      actionTip: 'Secure loose outdoor items and use caution when driving on open highways.',
    });
  }

  // 5. Dense Fog / Low Visibility Hazard
  if (city.visibilityKm <= 1) {
    alerts.push({
      id: `emg-fog-${city.id}`,
      source: 'weather',
      severity: 'warning',
      title: `Dense Fog Hazard (${city.visibilityKm} km visibility) · ${city.name}`,
      body: `Very low visibility creates dangerous road and travel conditions around ${city.name}.`,
      issuedAt,
      actionTip: 'Use low-beam fog lights, slow down, and allow extra travel time.',
    });
  }

  // 6. Heavy Rain / Flash Flood Potential
  if (city.rainChance >= 85 && condLower.includes('rain')) {
    alerts.push({
      id: `emg-flood-${city.id}`,
      source: 'weather',
      severity: 'warning',
      title: `Heavy Rain & Waterlogging Alert · ${city.name}`,
      body: `${city.rainChance}% precipitation probability with active rainfall — local waterlogging possible.`,
      issuedAt,
      actionTip: 'Avoid low-lying roads, underpasses, and fast-moving drainage channels.',
    });
  }

  // 7. Extreme UV Warning
  if (city.uvIndex >= 10) {
    alerts.push({
      id: `emg-uv-${city.id}`,
      source: 'weather',
      severity: 'warning',
      title: `Extreme UV Alert (UV ${city.uvIndex}) · ${city.name}`,
      body: `Dangerous solar radiation intensity forecast today in ${city.name}.`,
      issuedAt,
      actionTip: 'Wear SPF 50+, UV sunglasses, and limit direct sun exposure.',
    });
  }

  return alerts;
}

function isInsideUSCoverage(lat: number, lon: number): boolean {
  const contiguous = lat >= 24.3 && lat <= 49.5 && lon >= -125.0 && lon <= -66.8;
  const alaska = lat >= 51.0 && lat <= 71.5 && lon >= -179.9 && lon <= -129.9;
  const hawaii = lat >= 18.8 && lat <= 22.3 && lon >= -160.5 && lon <= -154.7;
  const prUsvi = lat >= 17.6 && lat <= 18.6 && lon >= -67.3 && lon <= -64.5;
  return contiguous || alaska || hawaii || prUsvi;
}

function fetchWithTimeout(url: string, init?: RequestInit, timeoutMs = 7000): Promise<Response> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  return fetch(url, { ...init, signal: controller.signal }).finally(() =>
    window.clearTimeout(timer)
  );
}

function toIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/**
 * Fetch free keyless official weather alerts (US NWS — only queried for US coordinates)
 * & nearby global disaster alerts (GDACS SEARCH API) for earthquakes, cyclones, floods,
 * volcanoes, wildfires, and droughts worldwide.
 */
export async function fetchExternalEmergencyAlerts(
  lat: number,
  lon: number,
  cityName: string
): Promise<EmergencyAlert[]> {
  const results: EmergencyAlert[] = [];
  const issuedAt = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  const tasks: Promise<void>[] = [];

  // 1) Official US National Weather Service active alerts (strictly scoped to US coverage to avoid HTTP 400)
  if (isInsideUSCoverage(lat, lon)) {
    tasks.push(
      fetchWithTimeout(
        `https://api.weather.gov/alerts/active?point=${lat.toFixed(4)},${lon.toFixed(4)}`,
        { headers: { Accept: 'application/geo+json' } }
      )
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          const features = Array.isArray(data?.features) ? data.features : [];
          for (const f of features.slice(0, 3)) {
            const p = f?.properties;
            if (!p?.event) continue;
            const sevRaw = String(p.severity || '').toLowerCase();
            const severity: EmergencySeverity =
              sevRaw === 'extreme' || sevRaw === 'severe' ? 'critical' : 'warning';
            results.push({
              id: `nws-${p.id || p.event}-${cityName}`,
              source: 'official',
              severity,
              title: String(p.event),
              body: String(p.headline || p.description || '').slice(0, 180),
              issuedAt,
              actionTip: String(p.instruction || 'Follow official local emergency guidance.').slice(0, 140),
            });
          }
        })
        .catch(() => {
          // Network/timeout safe
        })
    );
  }

  // 2) GDACS Global Disaster Alerts (past 30 days, lowercase alertlevel + explicit eventlist)
  const today = new Date();
  const monthAgo = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);
  const gdacsUrl =
    `https://www.gdacs.org/gdacsapi/api/events/geteventlist/SEARCH` +
    `?eventlist=EQ;TC;FL;VO;WF;DR&fromdate=${toIsoDate(monthAgo)}&todate=${toIsoDate(today)}&alertlevel=red;orange`;

  tasks.push(
    fetchWithTimeout(gdacsUrl, { headers: { Accept: 'application/json' } })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        const features = Array.isArray(data?.features) ? data.features : [];
        for (const f of features) {
          const coords = f?.geometry?.coordinates;
          const p = f?.properties;
          if (!Array.isArray(coords) || coords.length < 2 || !p) continue;
          const dist = haversineKm(lat, lon, Number(coords[1]), Number(coords[0]));
          if (dist > 300) continue; // Only surface disasters within 300 km
          const level = String(p.alertlevel || '').toLowerCase();
          results.push({
            id: `gdacs-${p.eventid || p.name}`,
            source: 'disaster',
            severity: level === 'red' ? 'critical' : 'warning',
            title: `${p.eventtype || 'Disaster'} Alert (${Math.round(dist)} km away)`,
            body: String(p.name || p.description || 'Active regional disaster alert near your location.').slice(0, 180),
            issuedAt,
            actionTip: 'Monitor local authorities and prepare an emergency plan.',
          });
        }
      })
      .catch(() => {
        // CORS/offline safe — local weather & NAQI checks still run
      })
  );

  await Promise.allSettled(tasks);
  return results.slice(0, 5);
}
