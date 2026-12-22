import { useCallback, useEffect, useRef, useState } from 'react';
import { Loader2, LocateFixed, MapPin, Search, X } from 'lucide-react';
import {
  reverseGeocode,
  searchLocations,
  type GeocodedPlace,
} from '../services/locationWeatherApi';

interface LocationSearchBarProps {
  onSelectPlace: (place: GeocodedPlace) => void;
  isLoadingLocation?: boolean;
  placeholder?: string;
  biasLat?: number;
  biasLon?: number;
}

export function LocationSearchBar({
  onSelectPlace,
  isLoadingLocation = false,
  placeholder = 'Search any city, sector, colony, or landmark…',
  biasLat = 23.2599,
  biasLon = 77.4126,
}: LocationSearchBarProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<GeocodedPlace[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    }
    function handleEsc(e: KeyboardEvent) {
      if (e.key === 'Escape') setIsOpen(false);
    }
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const runSearch = useCallback(
    async (text: string) => {
      setIsSearching(true);
      setErrorMsg(null);
      try {
        const list = await searchLocations(text, biasLat, biasLon);
        setResults(list);
        setIsOpen(true);
        return list;
      } catch {
        setErrorMsg('Search unavailable right now. Check your connection.');
        return [];
      } finally {
        setIsSearching(false);
      }
    },
    [biasLat, biasLon]
  );

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults([]);
      setIsSearching(false);
      setErrorMsg(null);
      return;
    }

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setIsSearching(true);
      setErrorMsg(null);
      try {
        const list = await searchLocations(trimmed, biasLat, biasLon);
        if (!cancelled) {
          setResults(list);
          setIsOpen(true);
        }
      } catch {
        if (!cancelled) setErrorMsg('Search unavailable right now.');
      } finally {
        if (!cancelled) setIsSearching(false);
      }
    }, 260);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [biasLat, biasLon, query]);

  function handlePick(place: GeocodedPlace) {
    setQuery('');
    setResults([]);
    setActiveIndex(-1);
    setIsOpen(false);
    setErrorMsg(null);
    onSelectPlace(place);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = query.trim();
    if (trimmed.length < 2) return;
    if (results.length > 0 && !isSearching) {
      const chosen = activeIndex >= 0 && results[activeIndex] ? results[activeIndex] : results[0];
      handlePick(chosen);
      return;
    }
    const list = await runSearch(trimmed);
    if (list.length === 1) {
      handlePick(list[0]);
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (!isOpen || results.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % results.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? results.length - 1 : prev - 1));
    }
  }

  function handleUseMyLocation() {
    if (!navigator.geolocation) {
      setErrorMsg('Geolocation is not supported by your browser.');
      return;
    }
    setIsLocating(true);
    setErrorMsg(null);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const place = await reverseGeocode(pos.coords.latitude, pos.coords.longitude);
          handlePick(place);
        } catch {
          setErrorMsg('Could not resolve your locality name.');
        } finally {
          setIsLocating(false);
        }
      },
      () => {
        setIsLocating(false);
        setErrorMsg('Location access denied. Search your colony or tap the map instead.');
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  const busy = isSearching || isLocating || isLoadingLocation;

  return (
    <div ref={containerRef} className="relative w-full z-[70]">
      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="flex items-center gap-2 h-11 px-3.5 rounded-full fluid-glass-input focus-within:border-butter/80 transition-colors"
      >
        {busy ? (
          <Loader2 className="w-4 h-4 text-butter animate-spin shrink-0" aria-hidden="true" />
        ) : (
          <Search className="w-4 h-4 text-[#CBD5E1] shrink-0" aria-hidden="true" />
        )}

        <input
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActiveIndex(-1);
            if (!isOpen) setIsOpen(true);
          }}
          onKeyDown={handleKeyDown}
          onFocus={() => results.length > 0 && setIsOpen(true)}
          placeholder={placeholder}
          aria-label="Search city, sector, colony, or landmark"
          aria-expanded={isOpen && query.trim().length >= 2}
          className="flex-1 bg-transparent text-[#F8FAFC] text-[14px] placeholder:text-[#94A3B8] focus:outline-none min-w-0"
        />

        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setResults([]);
              setActiveIndex(-1);
              setErrorMsg(null);
            }}
            aria-label="Clear search"
            className="w-7 h-7 rounded-full flex items-center justify-center text-[#94A3B8] hover:text-white hover:bg-white/10 cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        )}

        <button
          type="button"
          disabled={isLocating}
          onClick={handleUseMyLocation}
          title="Use my current location"
          aria-label="Use my current location"
          className="w-8 h-8 rounded-full fluid-glass-pill text-butter hover:text-white flex items-center justify-center cursor-pointer shrink-0"
        >
          <LocateFixed className="w-4 h-4" aria-hidden="true" />
        </button>
      </form>

      {errorMsg && <div className="mt-1.5 px-4 text-[12px] text-[#FB923C]">{errorMsg}</div>}

      {isOpen && query.trim().length >= 2 && (
        <div
          role="listbox"
          className="absolute left-0 right-0 mt-2 rounded-2xl fluid-glass-menu overflow-hidden max-h-80 overflow-y-auto z-[90]"
        >
          {isSearching && results.length === 0 ? (
            <div className="px-4 py-3 text-[13px] text-[#CBD5E1]">
              Searching colonies, sectors, streets &amp; cities…
            </div>
          ) : results.length === 0 ? (
            <div className="px-4 py-3 text-[13px] text-[#CBD5E1]">
              No matching places found. Try adding the city name or tapping directly on the Map tab.
            </div>
          ) : (
            results.map((place, idx) => {
              const isHighlighted = idx === activeIndex;
              return (
                <button
                  key={`${place.id}-${place.lat.toFixed(4)}-${place.lon.toFixed(4)}`}
                  role="option"
                  aria-selected={isHighlighted}
                  type="button"
                  onClick={() => handlePick(place)}
                  onMouseEnter={() => setActiveIndex(idx)}
                  className={`w-full flex items-start justify-between gap-3 px-4 py-3 text-left transition-colors cursor-pointer border-b border-white/[0.06] last:border-b-0 ${
                    isHighlighted ? 'bg-white/[0.12]' : 'hover:bg-white/[0.08]'
                  }`}
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <MapPin className="w-4 h-4 text-butter mt-0.5 shrink-0" aria-hidden="true" />
                    <div className="flex flex-col min-w-0">
                      <span className="text-[14px] font-medium text-[#F8FAFC] truncate">
                        {place.displayLabel}
                      </span>
                      <span className="text-[12px] text-[#94A3B8] truncate">{place.subtitle}</span>
                    </div>
                  </div>
                  <span className="font-mono text-[11px] text-[#94A3B8] shrink-0 pt-0.5 uppercase">
                    {place.countryCode}
                  </span>
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
