import { useState } from 'react';
import {
  AlertTriangle,
  Bell,
  BellRing,
  Check,
  Columns2,
  LocateFixed,
  LogOut,
  NotebookPen,
  Plus,
  RefreshCw,
  Share2,
  ShieldAlert,
  SlidersHorizontal,
  Trash2,
  Volume2,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type {
  AlertItem,
  AlertThresholds,
  CalendarEvent,
  CityWeatherData,
  TempUnit,
  TravelRecommendation,
  WindUnit,
} from '../data/weatherData';
import type { TravelNote } from '../firebase/firestoreService';
import type {
  EmergencyAlert,
  EmergencyPrefs,
} from '../services/emergencyAlerts';
import type { GeocodedPlace } from '../services/locationWeatherApi';
import { getEventWeatherRisk } from '../utils/smartGuidance';
import { LocationSearchBar } from './LocationSearchBar';
import { PWAInstallButton } from './PWAInstallButton';

interface HubViewProps {
  city: CityWeatherData;
  cities: CityWeatherData[];
  onSelectCity: (id: string) => void;
  onSelectPlace: (place: GeocodedPlace) => void;
  isLoadingLocation?: boolean;
  tempUnit: TempUnit;
  onChangeTempUnit: (unit: TempUnit) => void;
  windUnit: WindUnit;
  onChangeWindUnit: (unit: WindUnit) => void;
  events: CalendarEvent[];
  onDeleteEvent: (id: string) => void;
  onOpenAddEvent: () => void;
  savedItems: TravelRecommendation[];
  onRemoveSaved: (id: string) => void;
  notes: TravelNote[];
  onAddNote: (title: string, body: string) => Promise<void>;
  onDeleteNote: (id: string) => Promise<void>;
  alerts: AlertItem[];
  onMarkAllAlertsRead: () => void;
  onRefreshLive: () => void;
  isRefreshing: boolean;
  lastRefreshLabel: string | null;
  user: User | null;
  isSigningIn: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
  thresholds: AlertThresholds;
  onChangeThresholds: (next: AlertThresholds) => void;
  onUseMyLocation: () => void;
  onOpenCompare: () => void;
  onOpenShare: () => void;
  emergencyAlerts: EmergencyAlert[];
  emergencyPrefs: EmergencyPrefs;
  notificationPermission: NotificationPermission | 'unsupported';
  onEnablePhoneAlerts: () => void;
  onToggleEmergencySound: (enabled: boolean) => void;
  onSendTestAlert: () => void;
}

export function HubView({
  city,
  cities,
  onSelectCity,
  onSelectPlace,
  isLoadingLocation = false,
  tempUnit,
  onChangeTempUnit,
  windUnit,
  onChangeWindUnit,
  events,
  onDeleteEvent,
  onOpenAddEvent,
  savedItems,
  onRemoveSaved,
  notes,
  onAddNote,
  onDeleteNote,
  alerts,
  onMarkAllAlertsRead,
  onRefreshLive,
  isRefreshing,
  lastRefreshLabel,
  user,
  isSigningIn,
  onSignIn,
  onSignOut,
  thresholds,
  onChangeThresholds,
  onUseMyLocation,
  onOpenCompare,
  onOpenShare,
  emergencyAlerts,
  emergencyPrefs,
  notificationPermission,
  onEnablePhoneAlerts,
  onToggleEmergencySound,
  onSendTestAlert,
}: HubViewProps) {
  const [noteTitle, setNoteTitle] = useState('');
  const [noteBody, setNoteBody] = useState('');
  const [isAddingNote, setIsAddingNote] = useState(false);

  const cityEvents = events.filter((e) => e.cityId === city.id);
  const cityNotes = notes.filter((n) => n.cityId === city.id);
  const unreadCount = alerts.filter((a) => !a.read).length;

  async function handleSaveNote(e: React.FormEvent) {
    e.preventDefault();
    const trimmedTitle = noteTitle.trim();
    if (!trimmedTitle) return;
    setIsAddingNote(true);
    try {
      await onAddNote(trimmedTitle, noteBody.trim());
      setNoteTitle('');
      setNoteBody('');
    } finally {
      setIsAddingNote(false);
    }
  }

  return (
    <section
      id="panel-hub"
      role="tabpanel"
      aria-labelledby="dock-tab-hub"
      className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start animate-view-enter"
    >
      {/* Left Column: Account, Search, Preferences & Active City */}
      <div className="lg:col-span-5 flex flex-col gap-4">
        <div className="rounded-[28px] fluid-glass-panel p-6 flex flex-col gap-5">
          <div className="flex flex-col gap-1">
            <h2 className="font-display text-[26px] leading-tight text-white">
              Hub &amp; settings
            </h2>
            <span className="text-[13px] text-[#94A3B8]">
              Sign in to keep your plans, saved spots, and notes synced across devices.
            </span>
          </div>

          {/* Account / Google Sign-In */}
          <div className="p-4 rounded-2xl fluid-glass-inset flex flex-col gap-3">
            {user ? (
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  {user.photoURL ? (
                    <img
                      src={user.photoURL}
                      alt=""
                      referrerPolicy="no-referrer"
                      className="w-10 h-10 rounded-full object-cover shrink-0 border border-white/15"
                    />
                  ) : (
                    <span className="w-10 h-10 rounded-full bg-butter text-[#0B0F17] font-semibold flex items-center justify-center shrink-0">
                      {(user.displayName ?? user.email ?? 'U').slice(0, 1).toUpperCase()}
                    </span>
                  )}
                  <div className="flex flex-col min-w-0">
                    <span className="text-[14px] font-medium text-white truncate">
                      {user.displayName || 'Signed in'}
                    </span>
                    <span className="text-[12px] text-[#94A3B8] truncate">{user.email}</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onSignOut}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#1E293B] text-[#E2E8F0] text-[12px] hover:bg-white hover:text-[#0B0F17] transition-colors cursor-pointer shrink-0"
                >
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Sign out</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={isSigningIn}
                onClick={onSignIn}
                className="w-full h-11 rounded-full fluid-glass-pearl text-[14px] font-medium inline-flex items-center justify-center gap-2.5 disabled:opacity-60 transition-all cursor-pointer"
              >
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 48 48" aria-hidden="true">
                  <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
                  <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
                  <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
                  <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
                </svg>
                <span>{isSigningIn ? 'Signing in…' : 'Sign in with Google'}</span>
              </button>
            )}
          </div>

          {/* Search Worldwide Locations */}
          <div className="flex flex-col gap-2">
            <span className="text-[12px] text-[#94A3B8]">Search location</span>
            <LocationSearchBar
              onSelectPlace={onSelectPlace}
              isLoadingLocation={isLoadingLocation}
              biasLat={city.lat}
              biasLon={city.lon}
              placeholder="City, sector, colony, or landmark…"
            />
          </div>

          {/* City Selector Pills (presets + recent searches) */}
          <div className="flex flex-col gap-2">
            <span className="text-[12px] text-[#94A3B8]">Active &amp; recent locations</span>
            <div className="flex flex-wrap gap-2">
              {cities.map((c) => {
                const isSelected = c.id === city.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => onSelectCity(c.id)}
                    className={`inline-flex items-center gap-1.5 max-w-full px-3.5 py-2 rounded-full text-[13px] font-medium transition-all cursor-pointer ${
                      isSelected
                        ? 'fluid-glass-pearl'
                        : 'fluid-glass-pill text-white/90'
                    }`}
                  >
                    {isSelected && <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
                    <span className="truncate">{c.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Unit Toggles */}
          <div className="flex flex-col gap-3 pt-3 border-t border-white/[0.08]">
            <div className="flex items-center justify-between gap-3">
              <span className="text-[14px] text-[#E2E8F0]">Temperature</span>
              <div className="flex items-center gap-1 p-1 rounded-full fluid-glass-inset">
                {(['C', 'F'] as TempUnit[]).map((u) => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => onChangeTempUnit(u)}
                    className={`px-3.5 py-1 rounded-full font-mono text-[13px] cursor-pointer transition-all ${
                      tempUnit === u ? 'fluid-glass-pearl' : 'text-white/75 hover:text-white'
                    }`}
                  >
                    °{u}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between gap-3">
              <span className="text-[14px] text-[#E5E0D6]">Wind speed</span>
              <div className="flex items-center gap-1 p-1 rounded-full fluid-glass-inset">
                {([
                  { value: 'kmh', label: 'km/h' },
                  { value: 'mph', label: 'mph' },
                ] as const).map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => onChangeWindUnit(item.value)}
                    className={`px-3 py-1 rounded-full font-mono text-[12px] cursor-pointer transition-all ${
                      windUnit === item.value
                        ? 'fluid-glass-pearl'
                        : 'text-white/75 hover:text-white'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Auto-Detect Location + Quick Tools */}
          <div className="flex flex-col gap-3 pt-3 border-t border-white/[0.1]">
            <div className="flex items-center justify-between gap-3">
              <span id="label-auto-locate" className="text-[13px] text-[#E2E8F0]">
                Auto-detect GPS on startup
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={thresholds.autoLocate}
                aria-labelledby="label-auto-locate"
                onClick={() =>
                  onChangeThresholds({ ...thresholds, autoLocate: !thresholds.autoLocate })
                }
                className="aero-toggle"
              />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={onUseMyLocation}
                disabled={isLoadingLocation}
                className="h-9 rounded-full fluid-glass-pill text-[11px] font-medium text-white inline-flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
              >
                <LocateFixed className="w-3.5 h-3.5 text-butter" aria-hidden="true" />
                <span>Locate</span>
              </button>
              <button
                type="button"
                onClick={onOpenCompare}
                className="h-9 rounded-full fluid-glass-pill text-[11px] font-medium text-white inline-flex items-center justify-center gap-1 cursor-pointer"
              >
                <Columns2 className="w-3.5 h-3.5 text-butter" aria-hidden="true" />
                <span>Compare</span>
              </button>
              <button
                type="button"
                onClick={onOpenShare}
                className="h-9 rounded-full fluid-glass-pill text-[11px] font-medium text-white inline-flex items-center justify-center gap-1 cursor-pointer"
              >
                <Share2 className="w-3.5 h-3.5 text-butter" aria-hidden="true" />
                <span>Share</span>
              </button>
            </div>
          </div>

          {/* Refresh Live Data */}
          <div className="flex flex-col gap-2 pt-3 border-t border-white/[0.12]">
            <button
              type="button"
              disabled={isRefreshing}
              onClick={onRefreshLive}
              className="w-full h-11 rounded-full fluid-glass-butter text-[14px] font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
            >
              <RefreshCw
                className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>{isRefreshing ? 'Syncing…' : 'Refresh live weather & NAQI'}</span>
            </button>
            {lastRefreshLabel && (
              <span className="font-mono text-[11px] text-[#94A3B8] text-center">
                {lastRefreshLabel}
              </span>
            )}
          </div>
        </div>

        {/* Custom Alert Thresholds */}
        <div className="rounded-[28px] fluid-glass-panel p-6 flex flex-col gap-4">
          <div className="flex flex-col gap-0.5">
            <h3 className="font-display text-[20px] text-white inline-flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-butter" aria-hidden="true" />
              <span>Custom alert thresholds</span>
            </h3>
            <span className="text-[12px] text-[#94A3B8]">
              Trigger in-app warnings automatically when live readings cross your limits.
            </span>
          </div>

          <div className="flex flex-col gap-3.5 text-[13px]">
            <label className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[#E2E8F0]">NAQI limit</span>
                <span className="font-mono text-butter tabular-nums">&gt; {thresholds.naqiMax}</span>
              </div>
              <input
                type="range"
                min={50}
                max={400}
                step={10}
                value={thresholds.naqiMax}
                onChange={(e) =>
                  onChangeThresholds({ ...thresholds, naqiMax: Number(e.target.value) })
                }
                className="w-full accent-[#FACC15] cursor-pointer"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[#E2E8F0]">Peak UV alert</span>
                <span className="font-mono text-butter tabular-nums">≥ {thresholds.uvMax}</span>
              </div>
              <input
                type="range"
                min={3}
                max={11}
                step={1}
                value={thresholds.uvMax}
                onChange={(e) =>
                  onChangeThresholds({ ...thresholds, uvMax: Number(e.target.value) })
                }
                className="w-full accent-[#FACC15] cursor-pointer"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[#E2E8F0]">Rain probability alert</span>
                <span className="font-mono text-butter tabular-nums">≥ {thresholds.rainMax}%</span>
              </div>
              <input
                type="range"
                min={20}
                max={95}
                step={5}
                value={thresholds.rainMax}
                onChange={(e) =>
                  onChangeThresholds({ ...thresholds, rainMax: Number(e.target.value) })
                }
                className="w-full accent-[#FACC15] cursor-pointer"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[#E2E8F0]">Heat alert ({tempUnit === 'F' ? '°F' : '°C'})</span>
                <span className="font-mono text-butter tabular-nums">
                  ≥{' '}
                  {tempUnit === 'F'
                    ? `${Math.round((thresholds.tempMaxC * 9) / 5 + 32)}°F`
                    : `${thresholds.tempMaxC}°C`}
                </span>
              </div>
              <input
                type="range"
                min={25}
                max={45}
                step={1}
                value={thresholds.tempMaxC}
                onChange={(e) =>
                  onChangeThresholds({ ...thresholds, tempMaxC: Number(e.target.value) })
                }
                className="w-full accent-[#FACC15] cursor-pointer"
              />
            </label>
          </div>
        </div>

        {/* Emergency & Outside-the-App Phone Notifications */}
        <div className="rounded-[28px] fluid-glass-panel p-6 flex flex-col gap-4">
          <div className="flex items-start justify-between gap-2">
            <div className="flex flex-col gap-0.5">
              <h3 className="font-display text-[20px] text-white inline-flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-[#F87171]" aria-hidden="true" />
                <span>Emergency &amp; phone alerts</span>
              </h3>
              <span className="text-[12px] text-[#94A3B8]">
                Get severe weather, disaster, and hazardous air alerts outside the app on your phone.
              </span>
            </div>
            <span
              className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold shrink-0 ${
                notificationPermission === 'granted' && emergencyPrefs.phoneAlertsEnabled
                  ? 'bg-[#4ADE80]/20 text-[#4ADE80] border border-[#4ADE80]/30'
                  : notificationPermission === 'denied'
                  ? 'bg-[#F87171]/20 text-[#FCA5A5] border border-[#F87171]/30'
                  : 'bg-white/10 text-white/75 border border-white/15'
              }`}
            >
              {notificationPermission === 'granted' && emergencyPrefs.phoneAlertsEnabled
                ? 'Active'
                : notificationPermission === 'denied'
                ? 'Blocked'
                : notificationPermission === 'unsupported'
                ? 'Unavailable'
                : 'Off'}
            </span>
          </div>

          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={onEnablePhoneAlerts}
              disabled={notificationPermission === 'unsupported'}
              className="w-full h-10 rounded-full fluid-glass-butter text-[13px] font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <BellRing className="w-4 h-4" aria-hidden="true" />
              <span>
                {notificationPermission === 'granted' && emergencyPrefs.phoneAlertsEnabled
                  ? 'Phone alerts enabled — pause'
                  : notificationPermission === 'denied'
                  ? 'Enable in browser settings'
                  : 'Enable phone notifications'}
              </span>
            </button>

            <button
              type="button"
              onClick={onSendTestAlert}
              className="w-full h-9 rounded-full fluid-glass-pill text-[12px] font-medium text-white hover:text-butter inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Bell className="w-3.5 h-3.5 text-butter" aria-hidden="true" />
              <span>Send test phone notification</span>
            </button>

            <PWAInstallButton />
          </div>

          <div className="flex items-center justify-between gap-3 pt-2 border-t border-white/[0.1]">
            <span id="label-alert-chime" className="inline-flex items-center gap-2 text-[13px] text-[#E2E8F0]">
              <Volume2 className="w-4 h-4 text-butter" aria-hidden="true" />
              Alert chime for critical warnings
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={emergencyPrefs.soundEnabled}
              aria-labelledby="label-alert-chime"
              onClick={() => onToggleEmergencySound(!emergencyPrefs.soundEnabled)}
              className="aero-toggle"
            />
          </div>

          {emergencyAlerts.length > 0 ? (
            <div className="flex flex-col gap-2 pt-1">
              {emergencyAlerts.map((emg) => (
                <div
                  key={emg.id}
                  className={`p-3 rounded-2xl border flex flex-col gap-0.5 ${
                    emg.severity === 'critical'
                      ? 'bg-[#F87171]/15 border-[#F87171]/40'
                      : 'bg-butter/12 border-butter/35'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-[12px] font-semibold ${
                        emg.severity === 'critical' ? 'text-[#FCA5A5]' : 'text-butter'
                      }`}
                    >
                      {emg.title}
                    </span>
                    <span className="font-mono text-[10px] text-[#94A3B8] shrink-0">
                      {emg.issuedAt}
                    </span>
                  </div>
                  <p className="text-[12px] text-white/85 leading-snug">{emg.body}</p>
                  <p className="text-[11px] text-[#CBD5E1]">{emg.actionTip}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-[12px] text-[#4ADE80]/90">
              No active weather, air, or disaster emergencies near {city.name}.
            </p>
          )}
        </div>
      </div>

      {/* Right Column: Notes, Events, Saved Places & Alerts */}
      <div className="lg:col-span-7 flex flex-col gap-4">
        {/* Travel Notes */}
        <div className="rounded-[28px] fluid-glass-panel p-6 flex flex-col gap-4">
          <h3 className="font-display text-[20px] text-white inline-flex items-center gap-2">
            <NotebookPen className="w-4 h-4 text-butter" aria-hidden="true" />
            <span>Travel notes ({cityNotes.length})</span>
          </h3>

          <form onSubmit={handleSaveNote} className="flex flex-col gap-2.5">
            <input
              type="text"
              maxLength={100}
              value={noteTitle}
              onChange={(e) => setNoteTitle(e.target.value)}
              placeholder={`Quick note for ${city.name}…`}
              className="h-10 px-4 rounded-2xl fluid-glass-inset text-[#F8FAFC] text-[14px] placeholder:text-[#94A3B8] focus:border-butter/80 focus:outline-none"
            />
            <div className="flex gap-2">
              <input
                type="text"
                maxLength={2000}
                value={noteBody}
                onChange={(e) => setNoteBody(e.target.value)}
                placeholder="Packing checklist, trailhead timing, reminders…"
                className="flex-1 h-10 px-4 rounded-2xl fluid-glass-inset text-[#F8FAFC] text-[13px] placeholder:text-[#94A3B8] focus:border-butter/80 focus:outline-none min-w-0"
              />
              <button
                type="submit"
                disabled={isAddingNote || !noteTitle.trim()}
                className="px-4 h-10 rounded-full fluid-glass-butter text-[13px] font-semibold disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0"
              >
                {isAddingNote ? 'Saving…' : 'Save note'}
              </button>
            </div>
          </form>

          {cityNotes.length === 0 ? (
            <p className="text-[13px] text-[#94A3B8]">
              No notes for {city.name} yet. Add reminders or packing lists above.
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {cityNotes.map((note) => (
                <div
                  key={note.id}
                  className="flex items-start justify-between gap-3 p-3.5 rounded-2xl fluid-glass-inset"
                >
                  <div className="flex flex-col gap-0.5 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-[14px] font-medium text-white truncate">
                        {note.title}
                      </span>
                      <span className="font-mono text-[11px] text-[#94A3B8] shrink-0">
                        {note.updatedLabel}
                      </span>
                    </div>
                    {note.body && (
                      <p className="text-[13px] text-[#CBD5E1] leading-snug">{note.body}</p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => void onDeleteNote(note.id)}
                    aria-label={`Delete ${note.title}`}
                    className="w-8 h-8 rounded-full flex items-center justify-center text-[#94A3B8] hover:text-aqi-unhealthy hover:bg-white/[0.06] cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Scheduled Events */}
        <div className="rounded-[28px] fluid-glass-panel p-6 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <div className="flex flex-col gap-0.5">
              <h3 className="font-display text-[20px] text-white">
                Scheduled plans ({cityEvents.length})
              </h3>
              {events.length > cityEvents.length && (
                <span className="text-[11px] text-[#94A3B8]">
                  Showing {city.name} ({events.length - cityEvents.length} in other cities)
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={onOpenAddEvent}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full fluid-glass-butter text-[12px] font-semibold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Add</span>
            </button>
          </div>
          {cityEvents.length === 0 ? (
            <p className="text-[14px] text-[#94A3B8]">No events scheduled for {city.name} yet.</p>
          ) : (
            <div className="flex flex-col gap-2.5">
              {cityEvents.map((evt) => {
                const risk = getEventWeatherRisk(evt, city);
                return (
                  <div
                    key={evt.id}
                    title={risk.detail}
                    className="flex items-center justify-between gap-3 p-3 rounded-2xl fluid-glass-inset"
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
                        <span className="text-[12px] text-[#94A3B8] truncate">
                          Day {evt.day} · {evt.time} · {evt.location}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 w-fit px-2 py-0.5 rounded-full text-[10px] font-medium ${
                            risk.level === 'alert'
                              ? 'bg-[#F87171]/20 text-[#FCA5A5]'
                              : risk.level === 'watch'
                              ? 'bg-butter/20 text-butter'
                              : 'bg-[#4ADE80]/15 text-[#4ADE80]'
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
                      aria-label={`Delete ${evt.title}`}
                      className="w-8 h-8 rounded-full flex items-center justify-center text-[#94A3B8] hover:text-aqi-unhealthy hover:bg-white/[0.06] cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Saved Spots */}
        <div className="rounded-[28px] fluid-glass-panel p-6 flex flex-col gap-3">
          <h3 className="font-display text-[20px] text-white">
            Saved spots ({savedItems.length})
          </h3>
          {savedItems.length === 0 ? (
            <p className="text-[14px] text-[#94A3B8]">
              Bookmark trails or activities in Travel to keep them here.
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {savedItems.map((spot) => (
                <div
                  key={spot.id}
                  className="flex items-center justify-between gap-3 p-3 rounded-2xl fluid-glass-inset"
                >
                  <div className="flex flex-col min-w-0">
                    <span className="text-[14px] font-medium text-white truncate">{spot.title}</span>
                    <span className="text-[12px] text-[#94A3B8] truncate">
                      {spot.location} · {spot.distance}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRemoveSaved(spot.id)}
                    className="text-[12px] text-[#94A3B8] hover:text-aqi-unhealthy cursor-pointer shrink-0"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Alerts */}
        <div className="rounded-[28px] fluid-glass-panel p-6 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-[20px] text-white inline-flex items-center gap-2">
              <Bell className="w-4 h-4 text-butter" aria-hidden="true" />
              <span>Alerts</span>
            </h3>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={onMarkAllAlertsRead}
                className="text-[12px] text-butter hover:underline cursor-pointer"
              >
                Mark all read
              </button>
            )}
          </div>
          <div className="flex flex-col gap-2">
            {alerts.map((alert) => (
              <div
                key={alert.id}
                className={`p-3.5 rounded-2xl border flex flex-col gap-0.5 transition-colors ${
                  alert.severity === 'critical'
                    ? 'bg-[#7F1D1D]/40 border-[#F87171]/50'
                    : alert.read
                    ? 'fluid-glass-inset opacity-75'
                    : 'bg-[#1E293B]/75 border-butter/35'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-2 text-[13px] font-medium ${
                      alert.severity === 'critical'
                        ? 'text-[#FCA5A5]'
                        : alert.severity === 'good'
                        ? 'text-[#34D399]'
                        : alert.severity === 'moderate'
                        ? 'text-[#FACC15]'
                        : 'text-[#F8FAFC]'
                    }`}
                  >
                    {!alert.read && (
                      <span
                        className={`w-2 h-2 rounded-full shrink-0 ${
                          alert.severity === 'critical' ? 'bg-[#F87171]' : 'bg-[#FACC15]'
                        }`}
                        aria-hidden="true"
                      />
                    )}
                    <span>{alert.title}</span>
                  </span>
                  <span className="font-mono text-[11px] text-[#94A3B8] shrink-0">{alert.time}</span>
                </div>
                <p className="text-[13px] text-[#CBD5E1]">{alert.body}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
