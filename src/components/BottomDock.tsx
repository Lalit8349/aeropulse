import { CloudSun, Home, Map, Plane, Users } from 'lucide-react';
import type { PageId } from '../data/weatherData';

interface BottomDockProps {
  activePage: PageId;
  onSelectPage: (page: PageId) => void;
  unreadAlertsCount?: number;
}

const DOCK_ITEMS: { id: PageId; label: string; Icon: typeof Home }[] = [
  { id: 'home', label: 'Home', Icon: Home },
  { id: 'weather', label: 'Weather', Icon: CloudSun },
  { id: 'map', label: 'Map', Icon: Map },
  { id: 'travel', label: 'Travel', Icon: Plane },
  { id: 'hub', label: 'Hub', Icon: Users },
];

export function BottomDock({
  activePage,
  onSelectPage,
  unreadAlertsCount = 0,
}: BottomDockProps) {
  function handleKeyDown(e: React.KeyboardEvent, idx: number) {
    let next = idx;
    if (e.key === 'ArrowRight') next = (idx + 1) % DOCK_ITEMS.length;
    else if (e.key === 'ArrowLeft') next = (idx - 1 + DOCK_ITEMS.length) % DOCK_ITEMS.length;
    else return;
    e.preventDefault();
    const target = DOCK_ITEMS[next];
    onSelectPage(target.id);
    document.getElementById(`dock-tab-${target.id}`)?.focus();
  }

  return (
    <div className="fixed bottom-3 left-0 right-0 z-40 flex justify-center px-3 pointer-events-none">
      <nav
        aria-label="Primary navigation"
        className="pointer-events-auto flex items-center gap-1 sm:gap-1.5 p-1.5 rounded-full fluid-glass-dock"
      >
        <div role="tablist" aria-label="App views" className="flex items-center gap-1 sm:gap-1.5">
          {DOCK_ITEMS.map(({ id, label, Icon }, idx) => {
            const isActive = activePage === id;
            const showAlertDot = id === 'hub' && unreadAlertsCount > 0;
            return (
              <button
                key={id}
                id={`dock-tab-${id}`}
                role="tab"
                type="button"
                aria-selected={isActive}
                aria-controls={`panel-${id}`}
                tabIndex={isActive ? 0 : -1}
                onClick={() => onSelectPage(id)}
                onKeyDown={(e) => handleKeyDown(e, idx)}
                className={`relative w-[54px] h-[52px] sm:w-[62px] sm:h-[54px] rounded-full flex flex-col items-center justify-center gap-0.5 transition-all duration-150 cursor-pointer shrink-0 ${
                  isActive
                    ? 'fluid-glass-pearl scale-[1.04]'
                    : 'text-[#CBD5E1] hover:text-white hover:bg-white/[0.08]'
                }`}
              >
                {showAlertDot && (
                  <span
                    className="absolute top-2 right-2.5 w-2.5 h-2.5 rounded-full bg-[#FB923C] ring-2 ring-[#0B0F17]"
                    aria-label={`${unreadAlertsCount} unread alerts`}
                  />
                )}
                <Icon
                  className={`w-[17px] h-[17px] sm:w-[19px] sm:h-[19px] ${
                    isActive ? 'stroke-[2.2] text-[#0F172A]' : 'stroke-[1.75]'
                  }`}
                  aria-hidden="true"
                />
                <span
                  className={`text-[10px] leading-none font-medium whitespace-nowrap ${
                    isActive ? 'text-[#0F172A]' : 'text-[#CBD5E1]'
                  }`}
                >
                  {label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
