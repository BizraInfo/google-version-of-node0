import React, { useEffect, useMemo, useState } from 'react';
import { Command, CornerDownLeft, Search, X } from 'lucide-react';
import type { AppView } from './TopBar';

export interface PaletteCommand {
  id: string;
  label: string;
  group: string;
  shortcut: string;
  onExecute: () => void;
}

interface CommandPaletteModalProps {
  open: boolean;
  onClose: () => void;
  onNavigate: (view: AppView) => void;
  onRunLoopPass: () => void;
  onFocusTopRsi: () => void;
}

export const CommandPaletteModal: React.FC<CommandPaletteModalProps> = ({
  open,
  onClose,
  onNavigate,
  onRunLoopPass,
  onFocusTopRsi,
}) => {
  const [query, setQuery] = useState('');

  const commands = useMemo<PaletteCommand[]>(
    () => [
      {
        id: 'nav-landing',
        label: 'Go to Sovereign Landing Hero & Live Architecture',
        group: 'Navigation',
        shortcut: '0',
        onExecute: () => onNavigate('landing'),
      },
      {
        id: 'nav-overview',
        label: 'Go to Overview & Pulse Telemetry',
        group: 'Navigation',
        shortcut: '1',
        onExecute: () => onNavigate('overview'),
      },
      {
        id: 'nav-dema',
        label: 'Go to Talk, Bond & Sovereign Model Router',
        group: 'Navigation',
        shortcut: '2',
        onExecute: () => onNavigate('dema'),
      },
      {
        id: 'nav-memory',
        label: 'Go to Personal Memory Vault & Staged Outbox',
        group: 'Navigation',
        shortcut: 'M',
        onExecute: () => onNavigate('memory'),
      },
      {
        id: 'nav-loop',
        label: 'Go to 7-Station Closed Loop & RSI Optimizer',
        group: 'Navigation',
        shortcut: '3',
        onExecute: () => onNavigate('loop'),
      },
      {
        id: 'nav-tasks',
        label: 'Go to Task & Definition of Done Matrix',
        group: 'Navigation',
        shortcut: '4',
        onExecute: () => onNavigate('tasks'),
      },
      {
        id: 'nav-gate',
        label: 'Go to FATE Gate & Durable Receipt Ledger',
        group: 'Navigation',
        shortcut: '5',
        onExecute: () => onNavigate('gate'),
      },
      {
        id: 'nav-blueprint',
        label: 'Go to Living Architecture Atlas (Monograph)',
        group: 'Navigation',
        shortcut: '6',
        onExecute: () => onNavigate('blueprint'),
      },
      {
        id: 'nav-install',
        label: 'Go to Node0 Install & Release Downloads',
        group: 'Navigation',
        shortcut: '7',
        onExecute: () => onNavigate('install'),
      },
      {
        id: 'nav-audit',
        label: 'Go to Multi-Lens Health & Red-Team Audit',
        group: 'Navigation',
        shortcut: '8',
        onExecute: () => onNavigate('audit'),
      },
      {
        id: 'nav-genesis',
        label: 'Go to Genesis Block Zero & Singular URP Canon',
        group: 'Navigation',
        shortcut: '9',
        onExecute: () => onNavigate('genesis'),
      },
      {
        id: 'nav-rasl',
        label: 'Go to RASL K1–K7, Belnap & Horological Lab',
        group: 'Navigation',
        shortcut: 'K',
        onExecute: () => onNavigate('rasl'),
      },
      {
        id: 'act-run-pass',
        label: 'Execute Bounded Closed-Loop Spearpoint Pass',
        group: 'Execution',
        shortcut: 'P',
        onExecute: onRunLoopPass,
      },
      {
        id: 'act-focus-rsi',
        label: 'Focus Top RSI Recommended NodeTask Target',
        group: 'Optimization',
        shortcut: 'R',
        onExecute: () => {
          onFocusTopRsi();
          onNavigate('loop');
        },
      },
    ],
    [onFocusTopRsi, onNavigate, onRunLoopPass]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return commands;
    return commands.filter(
      (c) =>
        c.label.toLowerCase().includes(q) ||
        c.group.toLowerCase().includes(q)
    );
  }, [commands, query]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="AwesomeTUI Keyboard Command Palette"
      className="fixed inset-0 z-50 flex items-start justify-center bg-[#020408]/85 px-4 pt-20 backdrop-blur-sm"
    >
      <div className="w-full max-w-2xl border border-[#C9A962] bg-[#070C18] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--rule)] px-4 py-3">
          <div className="flex items-center gap-2 font-mono-tabular text-xs text-[#C9A962]">
            <Command className="h-4 w-4" aria-hidden="true" />
            <span>BIZRA Node0 · Command Deck</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close command palette"
            className="text-[#9A927B] hover:text-[#F4EFE3]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="relative border-b border-[var(--rule)] bg-[#020408]">
          <Search
            className="pointer-events-none absolute left-4 top-3.5 h-4 w-4 text-[#9A927B]"
            aria-hidden="true"
          />
          <input
            type="search"
            autoFocus
            aria-label="Filter Node0 commands"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Type a view, task action, or optimization command..."
            className="font-mono-tabular w-full bg-transparent py-3 pl-11 pr-4 text-xs text-[#F4EFE3] placeholder:text-[#9A927B] focus:outline-none"
          />
        </div>

        <div className="max-h-80 divide-y divide-[var(--rule)] overflow-y-auto">
          {filtered.length === 0 ? (
            <p className="px-4 py-6 text-center text-xs text-[#9A927B]">
              No matching commands.
            </p>
          ) : (
            filtered.map((cmd) => (
              <button
                key={cmd.id}
                type="button"
                onClick={() => {
                  cmd.onExecute();
                  onClose();
                }}
                className="flex w-full items-center justify-between gap-4 px-4 py-3 text-left text-xs transition-colors hover:bg-[#0F1626]"
              >
                <div>
                  <span className="font-mono-tabular text-[11px] text-[#AD914F]">
                    {cmd.group} ·{' '}
                  </span>
                  <span className="font-medium text-[#F4EFE3]">{cmd.label}</span>
                </div>
                <span className="inline-flex items-center gap-1.5 font-mono-tabular text-[11px] text-[#9A927B]">
                  [{cmd.shortcut}]
                  <CornerDownLeft className="h-3 w-3 text-[#C9A962]" aria-hidden="true" />
                </span>
              </button>
            ))
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--rule)] bg-[#020408] px-4 py-2 font-mono-tabular text-[11px] text-[#9A927B]">
          <span>[Esc] Close · [Ctrl+K] Toggle Deck</span>
          <span>Keyboard-first UX &amp; AX</span>
        </div>
      </div>
    </div>
  );
};
