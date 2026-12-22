import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { ShieldAlert, WifiOff, X } from 'lucide-react';
import { AddEventModal } from './components/AddEventModal';
import { BottomDock } from './components/BottomDock';
import { CompareModal } from './components/CompareModal';
import { HomeView } from './components/HomeView';
import { HubView } from './components/HubView';
import { LiveWeatherBackdrop } from './components/LiveWeatherBackdrop';
import { MapView } from './components/MapView';
import { ShareCardModal } from './components/ShareCardModal';
import { TravelView, type TravelFilter } from './components/TravelView';
import { WeatherView } from './components/WeatherView';
import {
  DEFAULT_ALERT_THRESHOLDS,
  INITIAL_CITIES,
  INITIAL_EVENTS,
  TRAVEL_RECOMMENDATIONS,
  type AlertThresholds,
  type CalendarEvent,
  type CityWeatherData,
  type PageId,
  type TempUnit,
  type TravelRecommendation,
  type WindUnit,
} from './data/weatherData';
import { auth, signInWithGoogle, signOutUser } from './firebase/client';
import {
  addSavedSpot,
  createTravelNote,
  createUserEvent,
  deleteTravelNote,
  deleteUserEvent,
  loadSavedSpots,
  loadTravelNotes,
  loadUserEvents,
  loadUserPrefs,
  removeSavedSpot,
  saveUserPrefs,
  type TravelNote,
} from './firebase/firestoreService';
import {
  DEFAULT_EMERGENCY_PREFS,
  evaluateLocalEmergencies,
  fetchExternalEmergencyAlerts,
  getNotificationPermission,
  playEmergencyChime,
  registerServiceWorker,
  requestNotificationPermission,
  sendPhoneNotification,
  sendTestEmergencyNotification,
  type EmergencyAlert,
  type EmergencyPrefs,
} from './services/emergencyAlerts';
import {
  fetchLiveCityReport,
  reverseGeocode,
  type GeocodedPlace,
} from './services/locationWeatherApi';
import { buildDynamicCityActivities, evaluateThresholdAlerts } from './utils/smartGuidance';

const PAGE_ORDER: PageId[] = ['home', 'weather', 'map', 'travel', 'hub'];

const STORAGE_KEYS = {
  cityId: 'aeropulse.cityId',
  tempUnit: 'aeropulse.tempUnit',
  windUnit: 'aeropulse.windUnit',
  events: 'aeropulse.events.v2',
  savedIds: 'aeropulse.savedIds.v2',
  notes: 'aeropulse.notes.v1',
  recentPlaces: 'aeropulse.recentPlaces.v1',
  thresholds: 'aeropulse.thresholds.v1',
  readThresholdIds: 'aeropulse.readThresholdIds.v1',
  emergencyPrefs: 'aeropulse.emergencyPrefs.v1',
  notifiedEmergencyIds: 'aeropulse.notifiedEmergencyIds.v1',
};

function cityToPlace(city: CityWeatherData): GeocodedPlace {
  return {
    id: city.id,
    name: city.name,
    displayLabel: city.locationPinLabel || city.name,
    subtitle: city.subtitle || city.countryCode,
    countryCode: city.countryCode,
    lat: city.lat,
    lon: city.lon,
    type: 'saved',
  };
}

function readStoredRecentCities(): CityWeatherData[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.recentPlaces);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as CityWeatherData[];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (c) =>
        c &&
        typeof c.id === 'string' &&
        typeof c.name === 'string' &&
        typeof c.lat === 'number' &&
        typeof c.lon === 'number' &&
        Array.isArray(c.stations) &&
        c.stations.length > 0
    );
  } catch {
    return [];
  }
}

export default function App() {
  const [activePage, setActivePage] = useState<PageId>('home');
  const [travelFilter, setTravelFilter] = useState<TravelFilter>('all');
  const [cityMenuOpen, setCityMenuOpen] = useState(false);
  const [selectedDay, setSelectedDay] = useState<number>(19);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoadingLocation, setIsLoadingLocation] = useState(false);
  const [lastRefreshLabel, setLastRefreshLabel] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [user, setUser] = useState<User | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);

  const [cities, setCities] = useState<CityWeatherData[]>(() => {
    const recent = readStoredRecentCities();
    if (recent.length === 0) return INITIAL_CITIES;
    const presetIds = new Set(INITIAL_CITIES.map((c) => c.id));
    const mergedPresets = INITIAL_CITIES.map((preset) => {
      const updated = recent.find((r) => r.id === preset.id);
      return updated ? { ...preset, ...updated } : preset;
    });
    const customCities = recent.filter((r) => !presetIds.has(r.id)).slice(0, 8);
    return [...customCities, ...mergedPresets];
  });

  const [eventModalState, setEventModalState] = useState<{
    open: boolean;
    day: number;
    title?: string;
    location?: string;
    category?: 'trail' | 'activity' | 'trip';
    thumb?: string;
  }>({ open: false, day: 19 });

  const [cityId, setCityId] = useState<string>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.cityId);
    if (!saved) return INITIAL_CITIES[0].id;
    const recent = readStoredRecentCities();
    if (INITIAL_CITIES.some((c) => c.id === saved) || recent.some((c) => c.id === saved)) {
      return saved;
    }
    return INITIAL_CITIES[0].id;
  });

  const [tempUnit, setTempUnit] = useState<TempUnit>(() =>
    localStorage.getItem(STORAGE_KEYS.tempUnit) === 'F' ? 'F' : 'C'
  );

  const [windUnit, setWindUnit] = useState<WindUnit>(() =>
    localStorage.getItem(STORAGE_KEYS.windUnit) === 'mph' ? 'mph' : 'kmh'
  );

  const [events, setEvents] = useState<CalendarEvent[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.events);
      if (raw) {
        const parsed = JSON.parse(raw) as CalendarEvent[];
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore invalid local storage
    }
    return INITIAL_EVENTS;
  });

  const [savedIds, setSavedIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.savedIds);
      if (raw) {
        const parsed = JSON.parse(raw) as string[];
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore invalid local storage
    }
    return ['tr-bpl-1', 'tr-bpl-4'];
  });

  const [notes, setNotes] = useState<TravelNote[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.notes);
      if (raw) {
        const parsed = JSON.parse(raw) as TravelNote[];
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore invalid local storage
    }
    return [];
  });

  const [thresholds, setThresholds] = useState<AlertThresholds>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.thresholds);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<AlertThresholds>;
        return { ...DEFAULT_ALERT_THRESHOLDS, ...parsed };
      }
    } catch {
      // Ignore invalid local storage
    }
    return DEFAULT_ALERT_THRESHOLDS;
  });

  const [readThresholdIds, setReadThresholdIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.readThresholdIds);
      if (raw) {
        const parsed = JSON.parse(raw) as string[];
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore invalid local storage
    }
    return [];
  });
  const [compareOpen, setCompareOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);

  const [emergencyPrefs, setEmergencyPrefs] = useState<EmergencyPrefs>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.emergencyPrefs);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<EmergencyPrefs>;
        return { ...DEFAULT_EMERGENCY_PREFS, ...parsed };
      }
    } catch {
      // Ignore invalid local storage
    }
    return DEFAULT_EMERGENCY_PREFS;
  });
  const [notificationPermission, setNotificationPermission] = useState<
    NotificationPermission | 'unsupported'
  >(() => getNotificationPermission());
  const [externalEmergencies, setExternalEmergencies] = useState<EmergencyAlert[]>([]);
  const [dismissedBannerIds, setDismissedBannerIds] = useState<string[]>([]);
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  const touchStartX = useRef<number | null>(null);
  const initialLiveFetchDoneRef = useRef(false);
  const autoLocateDoneRef = useRef(false);
  const activeFetchTokenRef = useRef(0);

  // Listen to Firebase Auth and load user's cloud records
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (signedInUser) => {
      setUser(signedInUser);
      if (!signedInUser) return;
      try {
        const [remotePrefs, remoteEvents, remoteSaved, remoteNotes] = await Promise.all([
          loadUserPrefs(signedInUser.uid),
          loadUserEvents(signedInUser.uid),
          loadSavedSpots(signedInUser.uid),
          loadTravelNotes(signedInUser.uid),
        ]);
        if (remotePrefs) {
          setTempUnit(remotePrefs.tempUnit);
          setWindUnit(remotePrefs.windUnit);
          if (remotePrefs.cityId) {
            setCityId((prev) => {
              const exists =
                INITIAL_CITIES.some((c) => c.id === remotePrefs.cityId) ||
                readStoredRecentCities().some((c) => c.id === remotePrefs.cityId);
              return exists ? remotePrefs.cityId : prev;
            });
          }
        }
        if (remoteEvents.length > 0) setEvents(remoteEvents);
        if (remoteSaved.length > 0) setSavedIds(remoteSaved);
        setNotes(remoteNotes);
      } catch (err) {
        console.error('Could not load saved profile data:', err);
      }
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.cityId, cityId);
  }, [cityId]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.tempUnit, tempUnit);
  }, [tempUnit]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.windUnit, windUnit);
  }, [windUnit]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.events, JSON.stringify(events));
  }, [events]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.savedIds, JSON.stringify(savedIds));
  }, [savedIds]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.notes, JSON.stringify(notes));
  }, [notes]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.thresholds, JSON.stringify(thresholds));
  }, [thresholds]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.readThresholdIds, JSON.stringify(readThresholdIds));
  }, [readThresholdIds]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.emergencyPrefs, JSON.stringify(emergencyPrefs));
  }, [emergencyPrefs]);

  // Register Service Worker for installable PWA & outside-the-app phone notifications
  useEffect(() => {
    void registerServiceWorker();
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    try {
      const presetIds = new Set(INITIAL_CITIES.map((c) => c.id));
      const custom = cities.filter((c) => !presetIds.has(c.id)).slice(0, 8);
      const livePresets = cities.filter((c) => presetIds.has(c.id) && c.isLive);
      localStorage.setItem(STORAGE_KEYS.recentPlaces, JSON.stringify([...custom, ...livePresets]));
    } catch {
      // Ignore quota errors
    }
  }, [cities]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 2800);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const activeCity = useMemo(
    () => cities.find((c) => c.id === cityId) ?? cities[0],
    [cities, cityId]
  );

  const savedItems = useMemo(() => {
    const staticSaved = TRAVEL_RECOMMENDATIONS.filter((item) => savedIds.includes(item.id));
    const dynamicSaved = buildDynamicCityActivities(activeCity).filter(
      (item) => savedIds.includes(item.id) && !staticSaved.some((s) => s.id === item.id)
    );
    return [...staticSaved, ...dynamicSaved];
  }, [activeCity, savedIds]);

  const emergencyAlerts = useMemo(() => {
    const local = evaluateLocalEmergencies(activeCity);
    const map = new Map<string, EmergencyAlert>();
    [...externalEmergencies, ...local].forEach((a) => map.set(a.id, a));
    return Array.from(map.values()).sort((a, b) =>
      a.severity === b.severity ? 0 : a.severity === 'critical' ? -1 : 1
    );
  }, [activeCity, externalEmergencies]);

  const activeBannerEmergency = useMemo(
    () => emergencyAlerts.find((a) => !dismissedBannerIds.includes(a.id)) ?? null,
    [dismissedBannerIds, emergencyAlerts]
  );

  const mergedAlerts = useMemo(() => {
    const mappedEmergencies = emergencyAlerts.map((emg) => ({
      id: emg.id,
      title: emg.severity === 'critical' ? `EMERGENCY: ${emg.title}` : emg.title,
      body: `${emg.body} ${emg.actionTip}`,
      time: emg.issuedAt,
      severity: emg.severity === 'critical' ? ('critical' as const) : ('moderate' as const),
      read: dismissedBannerIds.includes(emg.id),
    }));
    const thresholdAlerts = evaluateThresholdAlerts(activeCity, thresholds).map((alert) => ({
      ...alert,
      read: readThresholdIds.includes(alert.id),
    }));
    return [...mappedEmergencies, ...thresholdAlerts, ...activeCity.alerts];
  }, [activeCity, dismissedBannerIds, emergencyAlerts, readThresholdIds, thresholds]);

  const unreadAlertsCount = useMemo(
    () => mergedAlerts.filter((a) => !a.read).length,
    [mergedAlerts]
  );

  const persistPrefs = useCallback(
    (next: { cityId: string; tempUnit: TempUnit; windUnit: WindUnit }) => {
      if (!user) return;
      saveUserPrefs(user.uid, next).catch((err) => console.error(err));
    },
    [user]
  );

  const syncCityLiveReport = useCallback(
    async (place: GeocodedPlace, existing?: CityWeatherData, announce = false) => {
      const token = ++activeFetchTokenRef.current;
      setIsRefreshing(true);
      try {
        const updated = await fetchLiveCityReport(place, existing);
        if (token !== activeFetchTokenRef.current) return null;
        // Preserve previously read alert state across refreshes
        const readIds = new Set(
          (existing?.alerts ?? []).filter((a) => a.read).map((a) => a.id)
        );
        const mergedUpdated: CityWeatherData = {
          ...updated,
          alerts: updated.alerts.map((a) => (readIds.has(a.id) ? { ...a, read: true } : a)),
        };
        setCities((prev) => {
          const exists = prev.some((c) => c.id === mergedUpdated.id);
          if (exists) {
            return prev.map((c) => (c.id === mergedUpdated.id ? mergedUpdated : c));
          }
          // Prepend custom searched localities and cap custom list at 8
          const presetIds = new Set(INITIAL_CITIES.map((c) => c.id));
          const custom = [mergedUpdated, ...prev.filter((c) => !presetIds.has(c.id))].slice(0, 8);
          const presets = prev.filter((c) => presetIds.has(c.id));
          return [...custom, ...presets];
        });
        const nowStr = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
        setLastRefreshLabel(`Live NAQI & weather synced at ${nowStr}`);
        if (announce) {
          setToastMessage(`${mergedUpdated.name}: NAQI ${mergedUpdated.aqi} (${mergedUpdated.naqiCategory})`);
        }
        return mergedUpdated;
      } catch {
        if (token === activeFetchTokenRef.current) {
          setLastRefreshLabel('Live sync unavailable — showing cached readings');
          if (announce) {
            setToastMessage('Could not load live data for that location');
          }
        }
        return null;
      } finally {
        if (token === activeFetchTokenRef.current) {
          setIsRefreshing(false);
        }
      }
    },
    []
  );

  const handleUseMyLocation = useCallback(
    (silent = false) => {
      if (!navigator.geolocation) {
        if (!silent) setToastMessage('Geolocation is not supported in this browser');
        return;
      }
      setIsLoadingLocation(true);
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          try {
            const place = await reverseGeocode(pos.coords.latitude, pos.coords.longitude);
            const updated = await syncCityLiveReport(place, undefined, !silent);
            if (updated) {
              setCityId(updated.id);
              persistPrefs({ cityId: updated.id, tempUnit, windUnit });
            }
          } catch {
            if (!silent) setToastMessage('Could not load weather for your location');
          } finally {
            setIsLoadingLocation(false);
          }
        },
        () => {
          setIsLoadingLocation(false);
          if (!silent) setToastMessage('Location permission denied — search manually above');
        },
        { timeout: 10000, maximumAge: 180000 }
      );
    },
    [persistPrefs, syncCityLiveReport, tempUnit, windUnit]
  );

  // Auto-fetch live Open-Meteo weather + CPCB NAQI once on initial boot
  useEffect(() => {
    if (initialLiveFetchDoneRef.current) return;
    initialLiveFetchDoneRef.current = true;
    void syncCityLiveReport(cityToPlace(activeCity), activeCity, false);
  }, [activeCity, syncCityLiveReport]);

  // Optional startup GPS auto-detect when opted in from Hub settings
  useEffect(() => {
    if (autoLocateDoneRef.current || !thresholds.autoLocate) return;
    autoLocateDoneRef.current = true;
    handleUseMyLocation(true);
  }, [handleUseMyLocation, thresholds.autoLocate]);

  // Fetch free official severe weather (NWS) & global disaster alerts (GDACS) for active city
  useEffect(() => {
    let cancelled = false;
    void fetchExternalEmergencyAlerts(activeCity.lat, activeCity.lon, activeCity.name).then(
      (list) => {
        if (!cancelled) setExternalEmergencies(list);
      }
    );
    return () => {
      cancelled = true;
    };
  }, [activeCity.id, activeCity.lat, activeCity.lon, activeCity.name]);

  // Background live weather + disaster check every 10 minutes while running
  useEffect(() => {
    const intervalMs = Math.max(5, emergencyPrefs.monitorIntervalMins) * 60 * 1000;
    const id = window.setInterval(() => {
      void syncCityLiveReport(cityToPlace(activeCity), activeCity, false);
      void fetchExternalEmergencyAlerts(activeCity.lat, activeCity.lon, activeCity.name).then(
        (list) => setExternalEmergencies(list)
      );
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [activeCity, emergencyPrefs.monitorIntervalMins, syncCityLiveReport]);

  // Dispatch outside-the-app OS notification & chime for newly detected emergency alerts
  useEffect(() => {
    if (emergencyAlerts.length === 0) return;
    let notified: string[] = [];
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.notifiedEmergencyIds);
      if (raw) notified = JSON.parse(raw) as string[];
    } catch {
      notified = [];
    }

    const fresh = emergencyAlerts.filter((a) => !notified.includes(a.id));
    if (fresh.length === 0) return;

    const updatedIds = Array.from(new Set([...notified, ...fresh.map((a) => a.id)])).slice(-40);
    try {
      localStorage.setItem(STORAGE_KEYS.notifiedEmergencyIds, JSON.stringify(updatedIds));
    } catch {
      // Ignore quota errors
    }

    const topAlert = fresh[0];
    if (emergencyPrefs.soundEnabled && topAlert.severity === 'critical') {
      playEmergencyChime('critical');
    }
    if (emergencyPrefs.phoneAlertsEnabled && notificationPermission === 'granted') {
      fresh.forEach((alert) => {
        void sendPhoneNotification(alert);
      });
    }
  }, [
    emergencyAlerts,
    emergencyPrefs.phoneAlertsEnabled,
    emergencyPrefs.soundEnabled,
    notificationPermission,
  ]);

  const handleSelectPage = useCallback(
    (page: PageId, nextTravelFilter?: 'all' | 'trail' | 'activity') => {
      setCityMenuOpen(false);
      if (nextTravelFilter) setTravelFilter(nextTravelFilter);
      setActivePage(page);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    []
  );

  const handleSelectCity = useCallback(
    (id: string) => {
      setCityId(id);
      setCityMenuOpen(false);
      persistPrefs({ cityId: id, tempUnit, windUnit });
      const target = cities.find((c) => c.id === id);
      if (target && !target.isLive) {
        void syncCityLiveReport(cityToPlace(target), target, false);
      }
    },
    [cities, persistPrefs, syncCityLiveReport, tempUnit, windUnit]
  );

  const handleSelectPlace = useCallback(
    async (place: GeocodedPlace) => {
      setIsLoadingLocation(true);
      setCityMenuOpen(false);
      try {
        const existing = cities.find((c) => c.id === place.id);
        const updated = await syncCityLiveReport(place, existing, true);
        if (updated) {
          setCityId(updated.id);
          persistPrefs({ cityId: updated.id, tempUnit, windUnit });
        }
      } finally {
        setIsLoadingLocation(false);
      }
    },
    [cities, persistPrefs, syncCityLiveReport, tempUnit, windUnit]
  );

  const handleChangeTempUnit = useCallback(
    (unit: TempUnit) => {
      setTempUnit(unit);
      persistPrefs({ cityId, tempUnit: unit, windUnit });
    },
    [cityId, persistPrefs, windUnit]
  );

  const handleChangeWindUnit = useCallback(
    (unit: WindUnit) => {
      setWindUnit(unit);
      persistPrefs({ cityId, tempUnit, windUnit: unit });
    },
    [cityId, persistPrefs, tempUnit]
  );

  const handleSignIn = useCallback(async () => {
    setIsSigningIn(true);
    try {
      await signInWithGoogle();
      setToastMessage('Signed in — syncing your saved plans');
    } catch (err) {
      console.error('Sign-in failed:', err);
      setToastMessage('Sign-in was cancelled or blocked');
    } finally {
      setIsSigningIn(false);
    }
  }, []);

  const handleSignOut = useCallback(async () => {
    await signOutUser();
    setNotes([]);
    setToastMessage('Signed out');
  }, []);

  const handleAddEvent = useCallback(
    (event: CalendarEvent) => {
      setEvents((prev) => [event, ...prev]);
      setSelectedDay(event.day);
      setToastMessage(`Added "${event.title}" to day ${event.day}`);
      if (user) {
        createUserEvent(user.uid, event).catch((err) => {
          console.error(err);
          setToastMessage('Saved locally — sign in to sync');
        });
      }
    },
    [user]
  );

  const handleDeleteEvent = useCallback(
    (id: string) => {
      setEvents((prev) => prev.filter((e) => e.id !== id));
      if (user) {
        deleteUserEvent(user.uid, id).catch((err) => console.error(err));
      }
    },
    [user]
  );

  const handleToggleSave = useCallback(
    (id: string) => {
      const isCurrentlySaved = savedIds.includes(id);
      setSavedIds((prev) =>
        isCurrentlySaved ? prev.filter((item) => item !== id) : [...prev, id]
      );
      if (!user) return;
      if (isCurrentlySaved) {
        removeSavedSpot(user.uid, id).catch((err) => console.error(err));
      } else {
        const spot =
          TRAVEL_RECOMMENDATIONS.find((item) => item.id === id) ??
          buildDynamicCityActivities(activeCity).find((item) => item.id === id);
        if (spot) addSavedSpot(user.uid, spot).catch((err) => console.error(err));
      }
    },
    [activeCity, savedIds, user]
  );

  const handleAddNote = useCallback(
    async (title: string, body: string) => {
      const draftId = `note-${Date.now()}`;
      if (user) {
        try {
          const saved = await createTravelNote(user.uid, {
            id: draftId,
            cityId: activeCity.id,
            title,
            body,
          });
          setNotes((prev) => [saved, ...prev]);
          setToastMessage('Note saved');
          return;
        } catch (err) {
          console.error(err);
        }
      }
      setNotes((prev) => [
        { id: draftId, cityId: activeCity.id, title, body, updatedLabel: 'Just now' },
        ...prev,
      ]);
      setToastMessage('Note saved');
    },
    [activeCity.id, user]
  );

  const handleDeleteNote = useCallback(
    async (id: string) => {
      setNotes((prev) => prev.filter((n) => n.id !== id));
      if (user) {
        deleteTravelNote(user.uid, id).catch((err) => console.error(err));
      }
    },
    [user]
  );

  const handleScheduleTravelItem = useCallback(
    (item: TravelRecommendation) => {
      setEventModalState({
        open: true,
        day: selectedDay,
        title: item.title,
        location: item.location,
        category: item.type === 'trail' ? 'trail' : 'activity',
        thumb: item.image || undefined,
      });
    },
    [selectedDay]
  );

  const handleMarkAllAlertsRead = useCallback(() => {
    const thrIds = evaluateThresholdAlerts(activeCity, thresholds).map((a) => a.id);
    setReadThresholdIds((prev) => Array.from(new Set([...prev, ...thrIds])));
    setDismissedBannerIds((prev) =>
      Array.from(new Set([...prev, ...emergencyAlerts.map((a) => a.id)]))
    );
    setCities((prev) =>
      prev.map((city) =>
        city.id === cityId
          ? { ...city, alerts: city.alerts.map((a) => ({ ...a, read: true })) }
          : city
      )
    );
  }, [activeCity, cityId, emergencyAlerts, thresholds]);

  const handleEnablePhoneAlerts = useCallback(async () => {
    const perm = getNotificationPermission();
    if (perm === 'granted') {
      setEmergencyPrefs((prev) => {
        const next = !prev.phoneAlertsEnabled;
        setToastMessage(
          next ? 'Phone emergency alerts enabled' : 'Phone emergency alerts paused'
        );
        return { ...prev, phoneAlertsEnabled: next };
      });
      return;
    }
    const result = await requestNotificationPermission();
    setNotificationPermission(result);
    if (result === 'granted') {
      setEmergencyPrefs((prev) => ({ ...prev, phoneAlertsEnabled: true }));
      setToastMessage('Phone notifications enabled — sending welcome check');
      await sendTestEmergencyNotification(activeCity.name);
    } else if (result === 'denied') {
      setToastMessage('Notifications blocked — allow them in your browser site settings');
    } else {
      setToastMessage('Notifications are not supported on this device/browser');
    }
  }, [activeCity.name]);

  const handleSendTestAlert = useCallback(async () => {
    let perm = getNotificationPermission();
    if (perm !== 'granted') {
      perm = await requestNotificationPermission();
      setNotificationPermission(perm);
    }
    if (perm === 'granted') {
      setEmergencyPrefs((prev) => ({ ...prev, phoneAlertsEnabled: true }));
      if (emergencyPrefs.soundEnabled) playEmergencyChime('warning');
      const sent = await sendTestEmergencyNotification(activeCity.name);
      setToastMessage(
        sent ? 'Test phone notification sent!' : 'Could not display system notification'
      );
    } else {
      setToastMessage('Please allow notification permission to test phone alerts');
    }
  }, [activeCity.name, emergencyPrefs.soundEnabled]);

  const handleRefreshLive = useCallback(async () => {
    await syncCityLiveReport(cityToPlace(activeCity), activeCity, true);
  }, [activeCity, syncCityLiveReport]);

  function handleTouchStart(e: React.TouchEvent) {
    const target = e.target as HTMLElement | null;
    if (
      target?.closest(
        '.leaflet-container, input, select, textarea, button, [role="dialog"], .overflow-x-auto, [data-no-swipe]'
      )
    ) {
      touchStartX.current = null;
      return;
    }
    touchStartX.current = e.touches[0].clientX;
  }

  function handleTouchEnd(e: React.TouchEvent) {
    if (touchStartX.current === null) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(dx) < 70) return;
    const idx = PAGE_ORDER.indexOf(activePage);
    if (dx < 0 && idx < PAGE_ORDER.length - 1) setActivePage(PAGE_ORDER[idx + 1]);
    else if (dx > 0 && idx > 0) setActivePage(PAGE_ORDER[idx - 1]);
  }

  return (
    <div
      className="relative min-h-screen bg-[#0B0F17] text-[#F8FAFC] overflow-x-clip"
      onClick={() => cityMenuOpen && setCityMenuOpen(false)}
    >
      {/* Live Dynamic Weather Sky & Atmospheric Canvas */}
      <LiveWeatherBackdrop
        icon={activeCity.icon}
        condition={activeCity.condition}
        aqi={activeCity.aqi}
      />

      <main
        id="swipe-viewport"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 sm:pt-6 pb-28 flex flex-col gap-5"
      >
        {/* Active Emergency Banner (only appears when real severe weather/NAQI/disaster triggers) */}
        {activeBannerEmergency && (
          <div
            role="alert"
            className={`rounded-[24px] px-4 py-3.5 flex items-start justify-between gap-3 border backdrop-blur-xl shadow-2xl ${
              activeBannerEmergency.severity === 'critical'
                ? 'bg-[#7F1D1D]/70 border-[#FCA5A5]/55'
                : 'bg-[#78350F]/65 border-butter/55'
            }`}
          >
            <div className="flex items-start gap-2.5 min-w-0">
              <ShieldAlert
                className={`w-5 h-5 shrink-0 mt-0.5 ${
                  activeBannerEmergency.severity === 'critical' ? 'text-[#FCA5A5]' : 'text-butter'
                }`}
                aria-hidden="true"
              />
              <div className="flex flex-col gap-0.5 min-w-0">
                <span className="text-[13px] font-semibold text-white">
                  {activeBannerEmergency.title}
                </span>
                <span className="text-[12px] text-white/85 leading-snug">
                  {activeBannerEmergency.body} {activeBannerEmergency.actionTip}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                setDismissedBannerIds((prev) => [...prev, activeBannerEmergency.id])
              }
              aria-label="Dismiss emergency banner"
              className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white shrink-0 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        )}

        {activePage === 'home' && (
          <HomeView
            city={activeCity}
            cities={cities}
            onSelectCity={handleSelectCity}
            onSelectPlace={(place) => void handleSelectPlace(place)}
            isLoadingLocation={isLoadingLocation}
            onRefreshLive={() => void handleRefreshLive()}
            isRefreshing={isRefreshing}
            tempUnit={tempUnit}
            windUnit={windUnit}
            events={events}
            selectedDay={selectedDay}
            onSelectDay={setSelectedDay}
            onOpenAddEvent={(day) => setEventModalState({ open: true, day })}
            onDeleteEvent={handleDeleteEvent}
            onNavigate={handleSelectPage}
            onOpenProfileHub={() => handleSelectPage('hub')}
            cityMenuOpen={cityMenuOpen}
            onToggleCityMenu={() => setCityMenuOpen((prev) => !prev)}
          />
        )}

        {activePage === 'weather' && (
          <WeatherView
            city={activeCity}
            tempUnit={tempUnit}
            windUnit={windUnit}
            onRefreshLive={() => void handleRefreshLive()}
            isRefreshing={isRefreshing}
            onOpenCompare={() => setCompareOpen(true)}
            onOpenShare={() => setShareOpen(true)}
          />
        )}

        {activePage === 'map' && (
          <MapView
            city={activeCity}
            tempUnit={tempUnit}
            windUnit={windUnit}
            onSelectPlace={(place) => void handleSelectPlace(place)}
            onUseMyLocation={() => handleUseMyLocation(false)}
            isLoadingLocation={isLoadingLocation}
          />
        )}

        {activePage === 'travel' && (
          <TravelView
            city={activeCity}
            tempUnit={tempUnit}
            items={TRAVEL_RECOMMENDATIONS}
            filter={travelFilter}
            onChangeFilter={setTravelFilter}
            savedIds={savedIds}
            onToggleSave={handleToggleSave}
            onScheduleItem={handleScheduleTravelItem}
          />
        )}

        {activePage === 'hub' && (
          <HubView
            city={activeCity}
            cities={cities}
            onSelectCity={handleSelectCity}
            onSelectPlace={(place) => void handleSelectPlace(place)}
            isLoadingLocation={isLoadingLocation}
            tempUnit={tempUnit}
            onChangeTempUnit={handleChangeTempUnit}
            windUnit={windUnit}
            onChangeWindUnit={handleChangeWindUnit}
            events={events}
            onDeleteEvent={handleDeleteEvent}
            onOpenAddEvent={() => setEventModalState({ open: true, day: selectedDay })}
            savedItems={savedItems}
            onRemoveSaved={handleToggleSave}
            notes={notes}
            onAddNote={handleAddNote}
            onDeleteNote={handleDeleteNote}
            alerts={mergedAlerts}
            onMarkAllAlertsRead={handleMarkAllAlertsRead}
            onRefreshLive={() => void handleRefreshLive()}
            isRefreshing={isRefreshing}
            lastRefreshLabel={lastRefreshLabel}
            user={user}
            isSigningIn={isSigningIn}
            onSignIn={handleSignIn}
            onSignOut={handleSignOut}
            thresholds={thresholds}
            onChangeThresholds={setThresholds}
            onUseMyLocation={() => handleUseMyLocation(false)}
            onOpenCompare={() => setCompareOpen(true)}
            onOpenShare={() => setShareOpen(true)}
            emergencyAlerts={emergencyAlerts}
            emergencyPrefs={emergencyPrefs}
            notificationPermission={notificationPermission}
            onEnablePhoneAlerts={() => void handleEnablePhoneAlerts()}
            onToggleEmergencySound={(soundEnabled) =>
              setEmergencyPrefs((prev) => ({ ...prev, soundEnabled }))
            }
            onSendTestAlert={() => void handleSendTestAlert()}
          />
        )}
      </main>

      {!isOnline && (
        <div
          role="status"
          className="fixed top-4 left-1/2 -translate-x-1/2 z-50 px-4 py-1.5 rounded-full bg-amber-600/90 border border-amber-200/40 text-white text-[12px] font-medium inline-flex items-center gap-1.5 backdrop-blur-md shadow-xl"
        >
          <WifiOff className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Offline — showing last saved weather</span>
        </div>
      )}

      <BottomDock
        activePage={activePage}
        onSelectPage={handleSelectPage}
        unreadAlertsCount={unreadAlertsCount}
      />

      {compareOpen && (
        <CompareModal
          activeCity={activeCity}
          cities={cities}
          tempUnit={tempUnit}
          windUnit={windUnit}
          onClose={() => setCompareOpen(false)}
        />
      )}

      {shareOpen && (
        <ShareCardModal
          city={activeCity}
          tempUnit={tempUnit}
          windUnit={windUnit}
          onClose={() => setShareOpen(false)}
        />
      )}

      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 rounded-full fluid-glass-pearl text-[13px] font-medium max-w-[calc(100vw-2rem)] text-center"
        >
          {toastMessage}
        </div>
      )}

      {eventModalState.open && (
        <AddEventModal
          cityId={activeCity.id}
          cityName={activeCity.name}
          initialDay={eventModalState.day}
          initialTitle={eventModalState.title}
          initialLocation={eventModalState.location}
          initialCategory={eventModalState.category}
          initialThumb={eventModalState.thumb}
          onClose={() => setEventModalState((prev) => ({ ...prev, open: false }))}
          onSave={handleAddEvent}
        />
      )}
    </div>
  );
}
