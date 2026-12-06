import React from 'react';
import type { AppView } from './TopBar';

interface WorkbenchTabsProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
}

const WORKBENCH_ITEMS: { id: AppView; label: string }[] = [
  { id: 'overview', label: 'Telemetry Overview' },
  { id: 'loop', label: 'Closed Loop' },
  { id: 'tasks', label: 'Task & DoD Ledger' },
  { id: 'gate', label: 'FATE Boundary Gate' },
  { id: 'audit', label: 'Health & Audit' },
  { id: 'genesis', label: 'Genesis & URP Canon' },
  { id: 'rasl', label: 'RASL & K1–K7 Lab' },
  { id: 'blueprint', label: 'Interactive Atlas' },
];

export const WorkbenchTabs: React.FC<WorkbenchTabsProps> = ({
  activeView,
  onNavigate,
}) => {
  return (
    <div
      role="navigation"
      aria-label="Operational Workbench Views"
      className="flex flex-wrap items-center justify-between gap-3 border border-[var(--rule)] bg-[#070C18] px-3 py-2 text-xs"
    >
      <div className="flex flex-wrap items-center gap-1.5">
        {WORKBENCH_ITEMS.map((item) => {
          const active = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`px-3 py-1.5 font-medium whitespace-nowrap transition-colors ${
                active
                  ? 'bg-[#0F1626] text-[#C9A962]'
                  : 'text-[#9A927B] hover:text-[#F4EFE3]'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      <span className="font-mono-tabular text-[11px] text-[#9A927B]">
        Node0 Operational Workbench · [Ctrl+K] Command Deck
      </span>
    </div>
  );
};
