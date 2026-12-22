import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { ASSETS } from '../data/assets';
import { CALENDAR_DAYS, type CalendarEvent } from '../data/weatherData';

interface AddEventModalProps {
  cityId: string;
  cityName: string;
  initialDay: number;
  initialTitle?: string;
  initialLocation?: string;
  initialCategory?: 'trail' | 'activity' | 'trip';
  initialThumb?: string;
  onClose: () => void;
  onSave: (event: CalendarEvent) => void;
}

const THUMB_BY_CATEGORY = {
  trail: ASSETS.mountainLake,
  activity: ASSETS.parkOutdoorTip,
  trip: ASSETS.heroClouds,
};

export function AddEventModal({
  cityId,
  cityName,
  initialDay,
  initialTitle = '',
  initialLocation = '',
  initialCategory = 'trail',
  initialThumb,
  onClose,
  onSave,
}: AddEventModalProps) {
  const [title, setTitle] = useState(initialTitle);
  const [day, setDay] = useState(initialDay);
  const [time, setTime] = useState('7:00 AM');
  const [location, setLocation] = useState(initialLocation || cityName);
  const [category, setCategory] = useState<'trail' | 'activity' | 'trip'>(initialCategory);

  useEffect(() => {
    function handleEsc(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [onClose]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle) return;
    const slot = CALENDAR_DAYS.find((d) => d.day === day) ?? CALENDAR_DAYS[1];
    onSave({
      id: `evt-${Date.now()}`,
      cityId,
      day,
      weekday: slot.weekday,
      title: trimmedTitle,
      time: time.trim() || '8:00 AM',
      location: location.trim() || cityName,
      category,
      thumb: initialThumb || THUMB_BY_CATEGORY[category],
    });
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/65 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-event-title"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md rounded-t-[32px] sm:rounded-[32px] fluid-glass-menu p-6 flex flex-col gap-5 animate-view-enter"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 id="add-event-title" className="font-display text-[22px] font-medium text-white">
            Add event
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-9 h-9 rounded-full fluid-glass-pill text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="text-[12px] text-[#94A3B8]">Event title</span>
            <input
              type="text"
              required
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Morning lake walk"
              className="h-11 px-4 rounded-2xl fluid-glass-inset text-[#F8FAFC] text-[14px] placeholder:text-[#94A3B8] focus:border-butter/80 focus:outline-none"
            />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1.5">
              <span className="text-[12px] text-[#CBD5E1]">Day</span>
              <select
                value={day}
                onChange={(e) => setDay(Number(e.target.value))}
                className="h-11 px-3 rounded-2xl fluid-glass-inset text-[#F8FAFC] text-[14px] focus:border-butter/80 focus:outline-none"
              >
                {CALENDAR_DAYS.map((slot) => (
                  <option key={`${slot.weekday}-${slot.day}`} value={slot.day}>
                    {slot.weekday} {slot.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-[12px] text-[#CBD5E1]">Time</span>
              <input
                type="text"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                placeholder="7:00 AM"
                className="h-11 px-4 rounded-2xl fluid-glass-inset text-[#F8FAFC] text-[14px] placeholder:text-[#94A3B8] focus:border-butter/80 focus:outline-none"
              />
            </label>
          </div>

          <label className="flex flex-col gap-1.5">
            <span className="text-[12px] text-[#CBD5E1]">Location</span>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder={`Place in ${cityName}`}
              className="h-11 px-4 rounded-2xl fluid-glass-inset text-[#F8FAFC] text-[14px] placeholder:text-[#94A3B8] focus:border-butter/80 focus:outline-none"
            />
          </label>

          <div className="flex flex-col gap-1.5">
            <span className="text-[12px] text-[#94A3B8]">Category</span>
            <div className="grid grid-cols-3 gap-2">
              {(['trail', 'activity', 'trip'] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`h-10 rounded-full text-[13px] font-medium capitalize transition-all cursor-pointer ${
                    category === cat
                      ? 'fluid-glass-pearl'
                      : 'fluid-glass-pill text-white/85'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 h-11 rounded-full fluid-glass-pill text-white/90 text-[14px] font-medium cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 h-11 rounded-full fluid-glass-butter text-[14px] font-semibold cursor-pointer"
            >
              Save event
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
