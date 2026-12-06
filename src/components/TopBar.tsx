import React from 'react';

export type AppView =
  | 'landing'
  | 'install'
  | 'overview'
  | 'dema'
  | 'memory'
  | 'loop'
  | 'tasks'
  | 'gate'
  | 'audit'
  | 'genesis'
  | 'rasl'
  | 'blueprint';

interface TopBarProps {
  activeView: AppView;
  onSelectView: (view: AppView) => void;
  onRunPrimaryPass: () => void;
}

const NAV_ITEMS: { id: AppView; label: string; groupMatch?: AppView[] }[] = [
  { id: 'landing', label: 'Home' },
  { id: 'dema', label: 'Talk' },
  { id: 'memory', label: 'Memory' },
  {
    id: 'overview',
    label: 'Workshop',
    groupMatch: ['overview', 'loop', 'tasks', 'gate', 'audit', 'genesis', 'rasl', 'blueprint'],
  },
  { id: 'install', label: 'Install' },
];

export const SeedOfLifeMark: React.FC<{ className?: string }> = ({
  className = 'h-7 w-7',
}) => (
  <svg
    viewBox="0 0 64 64"
    fill="none"
    aria-hidden="true"
    className={className}
  >
    <circle
      cx="32"
      cy="32"
      r="28"
      stroke="#C9A962"
      strokeOpacity="0.45"
      strokeWidth="1"
    />
    <circle
      cx="32"
      cy="32"
      r="11.5"
      stroke="#C9A962"
      strokeWidth="1.2"
    />
    <circle cx="32" cy="20.5" r="11.5" stroke="#C9A962" strokeOpacity="0.82" strokeWidth="1" />
    <circle cx="41.96" cy="26.25" r="11.5" stroke="#C9A962" strokeOpacity="0.82" strokeWidth="1" />
    <circle cx="41.96" cy="37.75" r="11.5" stroke="#C9A962" strokeOpacity="0.82" strokeWidth="1" />
    <circle cx="32" cy="43.5" r="11.5" stroke="#C9A962" strokeOpacity="0.82" strokeWidth="1" />
    <circle cx="22.04" cy="37.75" r="11.5" stroke="#C9A962" strokeOpacity="0.82" strokeWidth="1" />
    <circle cx="22.04" cy="26.25" r="11.5" stroke="#C9A962" strokeOpacity="0.82" strokeWidth="1" />
    <circle cx="32" cy="32" r="2.2" fill="#C9A962" />
  </svg>
);

export const TopBar: React.FC<TopBarProps> = ({
  activeView,
  onSelectView,
  onRunPrimaryPass,
}) => {
  return (
    <header className="sticky top-0 z-40 border-b border-[var(--rule)] bg-[#020408]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-x-8 gap-y-2 px-4 py-2.5 sm:flex-nowrap sm:px-8 sm:py-3">
        <button
          type="button"
          onClick={() => onSelectView('landing')}
          className="inline-flex items-center gap-2.5 font-display text-xl font-semibold tracking-tight text-[#C9A962] whitespace-nowrap shrink-0 hover:text-[#F4EFE3] transition-colors"
        >
          <SeedOfLifeMark className="h-6 w-6 shrink-0" />
          <span>BIZRA Node0</span>
        </button>

        <nav
          aria-label="Primary workspace sections"
          className="order-3 flex w-full items-center justify-between gap-2 overflow-x-auto border-t border-[var(--rule)] pt-1.5 sm:order-none sm:w-auto sm:justify-start sm:gap-7 sm:border-t-0 sm:pt-0"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = item.groupMatch
              ? item.groupMatch.includes(activeView)
              : activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectView(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`border-b-2 py-1 text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                  isActive
                    ? 'border-[#C9A962] text-[#F4EFE3]'
                    : 'border-transparent text-[#9A927B] hover:text-[#F4EFE3]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="shrink-0">
          <button
            type="button"
            onClick={onRunPrimaryPass}
            className="border border-[#AD914F] bg-[#C9A962] px-4 py-2 text-xs font-semibold text-[#020408] whitespace-nowrap shrink-0 transition-colors hover:bg-[#F4EFE3]"
          >
            Run Loop Pass
          </button>
        </div>
      </div>
    </header>
  );
};
