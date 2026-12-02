import React, { useState } from 'react';
import {
  ArrowRight,
  Check,
  Copy,
  Download,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import type {
  BondedPersona,
  FateEvaluationResult,
  NodeTask,
  OnboardingState,
  ReceiptEntry,
} from '../types/bizra';
import { FullSystemArchitectureCanvas } from './FullSystemArchitectureCanvas';
import type { AppView } from './TopBar';

interface LandingViewProps {
  persona: BondedPersona;
  onboarding: OnboardingState;
  tasks: NodeTask[];
  receipts: ReceiptEntry[];
  gateResult: FateEvaluationResult;
  onNavigate: (view: AppView) => void;
  onRunLoopPass: () => void;
}

const CUTOVER_PIPELINE = [
  { step: '01', title: 'Verify 5,977 SHA256SUMS', code: '8f619f7e' },
  { step: '02', title: 'Pin Titan VRAM & cgroup', code: '15.0 GB cap' },
  { step: '03', title: 'Atomic Symlink Cutover', code: '60a8bd8f -> 8f619f7e' },
  { step: '04', title: 'TASK-075.26 Live Replay', code: 'PAT -> SAT -> WAL' },
];

export const LandingView: React.FC<LandingViewProps> = ({
  persona,
  onboarding,
  tasks,
  receipts,
  gateResult,
  onNavigate,
  onRunLoopPass,
}) => {
  const [copiedCmd, setCopiedCmd] = useState(false);

  const origin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'http://localhost:3000';
  const installSnippet = `curl -fsSL ${origin}/api/download/installer.sh | bash -s -- --verify-sha256`;

  const handleCopyInstall = () => {
    navigator.clipboard?.writeText(installSnippet).catch(() => {});
    setCopiedCmd(true);
    window.setTimeout(() => setCopiedCmd(false), 1800);
  };

  return (
    <div className="mx-auto max-w-[1360px] space-y-12 px-4 py-10 sm:px-8">
      {/* Unique Architectural Hero */}
      <header className="mx-auto max-w-[960px] space-y-6 text-center">
        <p className="font-mono-tabular text-xs tracking-wider text-[#AD914F]">
          BIZRA Node0 · Candidate 8f619f7e · Local Sovereign Substrate
        </p>

        <h1 className="font-display text-4xl font-semibold tracking-tight text-[#F4EFE3] sm:text-6xl [text-wrap:balance]">
          Bounded agency, brought to life.
        </h1>

        <p className="mx-auto max-w-2xl text-sm leading-relaxed text-[#C8BFA7] sm:text-base">
          Seven local specialist shards, non-circular SAT-3 verification, and
          Haru-4B full-duplex voice—running in a visual closed loop on hardware
          you physically control.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
          <button
            type="button"
            onClick={() => onNavigate('dema')}
            className="inline-flex items-center gap-2 border border-[#C9A962] bg-[#C9A962] px-6 py-3 text-sm font-semibold text-[#020408] whitespace-nowrap shrink-0 transition-colors hover:bg-[#F4EFE3]"
          >
            {onboarding.completed
              ? 'Open Bonded Wizard & Persona'
              : 'Start Bonded Onboarding'}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate('install')}
            className="inline-flex items-center gap-2 border border-[var(--rule)] bg-[#070C18] px-5 py-3 text-sm font-medium text-[#F4EFE3] whitespace-nowrap shrink-0 transition-colors hover:border-[#C9A962]"
          >
            <Download className="h-4 w-4 text-[#C9A962]" aria-hidden="true" />
            Install &amp; Download Node0
          </button>

          <button
            type="button"
            onClick={() => onNavigate('blueprint')}
            className="px-3 py-2 text-sm font-medium text-[#C8BFA7] underline underline-offset-4 whitespace-nowrap shrink-0 hover:text-[#C9A962]"
          >
            Read Interactive Atlas
          </button>
        </div>
      </header>

      {/* Complete Live Animated Architecture Stage */}
      <FullSystemArchitectureCanvas
        persona={persona}
        tasks={tasks}
        receipts={receipts}
        gateResult={gateResult}
      />

      {/* 4-Column Quantified Proof Strip */}
      <section aria-label="Verified Candidate Release Proofs">
        <div className="grid grid-cols-2 border border-[var(--rule)] bg-[#070C18] lg:grid-cols-4">
          <div className="border-b border-r border-[var(--rule)] p-5 lg:border-b-0">
            <p className="font-mono-tabular text-[11px] text-[#9A927B]">
              QUALIFICATION GATE
            </p>
            <p className="font-mono-tabular mt-1.5 text-2xl font-semibold text-[#F4EFE3]">
              10,886
            </p>
            <p className="mt-1 text-xs text-[#C8BFA7]">
              Aggregate G8 checks passed (0 fail)
            </p>
          </div>

          <div className="border-b border-[var(--rule)] p-5 lg:border-b-0 lg:border-r">
            <p className="font-mono-tabular text-[11px] text-[#9A927B]">
              COVERAGE &amp; MANIFEST
            </p>
            <p className="font-mono-tabular mt-1.5 text-2xl font-semibold text-[#C9A962]">
              95.49%
            </p>
            <p className="mt-1 text-xs text-[#C8BFA7]">
              Lines covered across 5,977 hashed files
            </p>
          </div>

          <div className="border-r border-[var(--rule)] p-5">
            <p className="font-mono-tabular text-[11px] text-[#9A927B]">
              ACOUSTIC &amp; GPU CAP
            </p>
            <p className="font-mono-tabular mt-1.5 text-2xl font-semibold text-[#7BA098]">
              133 ms
            </p>
            <p className="mt-1 text-xs text-[#C8BFA7]">
              Haru-4B 7.5 Hz inside 15.0 GB VRAM ceiling
            </p>
          </div>

          <div className="p-5">
            <p className="font-mono-tabular text-[11px] text-[#9A927B]">
              CONSTITUTIONAL FLOOR
            </p>
            <p className="font-mono-tabular mt-1.5 text-2xl font-semibold text-[#F4EFE3]">
              Ihsān ≥ 0.95
            </p>
            <p className="mt-1 text-xs text-[#C8BFA7]">
              ZANN_ZERO epistemic lock ({receipts.length} receipts)
            </p>
          </div>
        </div>
      </section>

      {/* Asymmetric Conversion Split: Install & Cutover (7 cols) + Onboarding Bond Wizard (5 cols) */}
      <section className="grid gap-6 lg:grid-cols-12 items-stretch">
        {/* Left: Visual Install & Atomic Cutover */}
        <div className="min-w-0 flex flex-col justify-between border border-[var(--rule)] bg-[#070C18] p-6 lg:col-span-7 space-y-6">
          <div className="space-y-2">
            <p className="font-mono-tabular text-xs text-[#AD914F]">
              Install &amp; Release Artifacts · Full-Stack Node0 Runtime
            </p>
            <h2 className="font-display text-2xl font-semibold text-[#F4EFE3]">
              Stage Candidate 8f619f7e with Atomic Rollback
            </h2>
            <p className="text-xs leading-relaxed text-[#C8BFA7]">
              Pull the verified Git-less bootstrapper, validate host VRAM/RAM
              limits against the Express backend, and stage cutover without
              interrupting your active 60a8bd8f fallback.
            </p>
          </div>

          {/* Visual 4-Step Horizontal Cutover Diagram */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {CUTOVER_PIPELINE.map((item) => (
              <div
                key={item.step}
                className="border border-[var(--rule)] bg-[#020408] p-3"
              >
                <span className="font-mono-tabular text-[11px] text-[#C9A962]">
                  {item.step}
                </span>
                <p className="mt-1 text-xs font-medium text-[#F4EFE3]">
                  {item.title}
                </p>
                <p className="font-mono-tabular mt-1 text-[11px] text-[#7BA098]">
                  {item.code}
                </p>
              </div>
            ))}
          </div>

          {/* One-Command Snippet & Primary Link */}
          <div className="space-y-3 border-t border-[var(--rule)] pt-4">
            <div className="flex min-w-0 items-center justify-between gap-2 border border-[var(--rule)] bg-[#020408] px-3 py-2.5">
              <code className="min-w-0 flex-1 font-mono-tabular truncate text-xs text-[#F4EFE3]">
                {installSnippet}
              </code>
              <button
                type="button"
                onClick={handleCopyInstall}
                aria-label="Copy Node0 install command"
                className="inline-flex items-center gap-1 border border-[var(--rule)] bg-[#0F1626] px-2.5 py-1 font-mono-tabular text-[11px] text-[#C8BFA7] whitespace-nowrap shrink-0 hover:border-[#C9A962] hover:text-[#F4EFE3]"
              >
                {copiedCmd ? (
                  <Check className="h-3 w-3 text-[#7BA098]" aria-hidden="true" />
                ) : (
                  <Copy className="h-3 w-3 text-[#C9A962]" aria-hidden="true" />
                )}
                {copiedCmd ? 'Copied' : 'Copy'}
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => onNavigate('install')}
                className="inline-flex items-center gap-2 border border-[#AD914F] bg-[#C9A962] px-4 py-2 text-xs font-semibold text-[#020408] whitespace-nowrap hover:bg-[#F4EFE3]"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Open Install &amp; Download Center
              </button>

              <button
                type="button"
                onClick={onRunLoopPass}
                className="text-xs font-medium text-[#C8BFA7] underline underline-offset-4 hover:text-[#F4EFE3]"
              >
                Run Closed-Loop Pass in Workbench
              </button>
            </div>
          </div>
        </div>

        {/* Right: Sovereign Bonded Wizard Entry */}
        <div className="min-w-0 flex flex-col justify-between border border-[var(--rule)] bg-[#070C18] p-6 lg:col-span-5 space-y-6">
          <div className="space-y-2">
            <p className="font-mono-tabular text-xs text-[#7BA098]">
              Commissioning Ceremony · 4-Step Persona &amp; Custody Seal
            </p>
            <h2 className="font-display text-2xl font-semibold text-[#F4EFE3]">
              Onboarding &amp; Bonded Wizard
            </h2>
            <p className="text-xs leading-relaxed text-[#C8BFA7]">
              Bind human owner custody, pair your DEMA companion temperament and
              Haru-4B acoustic duplexer, sign the Four Rules covenant, and mint
              a deterministic genesis receipt.
            </p>
          </div>

          {/* Visual Bond Readiness Box */}
          <div className="space-y-3 border border-[var(--rule)] bg-[#020408] p-4">
            <div className="flex items-center justify-between font-mono-tabular text-xs">
              <span className="text-[#9A927B]">ACTIVE PERSONA</span>
              <span
                className={
                  persona.bondStatus === 'BONDED'
                    ? 'text-[#7BA098] font-semibold'
                    : 'text-[#D4A574] font-semibold'
                }
              >
                {persona.name} · {persona.bondStatus}
              </span>
            </div>

            <div className="grid grid-cols-4 gap-1.5 text-center font-mono-tabular text-[11px]">
              {[
                { n: '01', name: 'Identity', done: onboarding.checklist.identityBound },
                { n: '02', name: 'Persona', done: onboarding.checklist.personaCalibrated },
                { n: '03', name: 'Covenant', done: onboarding.checklist.covenantSigned },
                { n: '04', name: 'Sealed', done: onboarding.completed },
              ].map((st) => (
                <div
                  key={st.n}
                  className={`border py-2 ${
                    st.done
                      ? 'border-[#7BA098]/60 bg-[#0A1916] text-[#7BA098]'
                      : 'border-[var(--rule)] bg-[#070C18] text-[#9A927B]'
                  }`}
                >
                  <div>{st.n}</div>
                  <div className="mt-0.5 text-[10px]">{st.name}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--rule)] pt-4">
            <button
              type="button"
              onClick={() => onNavigate('dema')}
              className="inline-flex items-center gap-2 border border-[#AD914F] bg-[#C9A962] px-4 py-2 text-xs font-semibold text-[#020408] whitespace-nowrap hover:bg-[#F4EFE3]"
            >
              <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
              {onboarding.completed
                ? 'Inspect Bond & Ask Terminal'
                : 'Launch Bonded Wizard'}
            </button>

            <span className="inline-flex items-center gap-1 font-mono-tabular text-[11px] text-[#9A927B]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#7BA098]" aria-hidden="true" />
              WAL Persisted
            </span>
          </div>
        </div>
      </section>
    </div>
  );
};
