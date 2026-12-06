import React, { useState } from 'react';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import { PAT_SEVEN_SHEETS, SAT_FIVE_SEATS } from '../data/node0SeedData';
import { GENESIS_ZERO_SHA256 } from '../engine/fateGate';
import { EpistemicStabilityPulse } from './EpistemicStabilityPulse';
import { HostSubstratePanel } from './HostSubstratePanel';
import { WorkbenchTabs } from './WorkbenchTabs';
import type {
  AccmWorldModel,
  BondedPersona,
  FateEvaluationResult,
  NodeTask,
  OnboardingState,
  ReceiptEntry,
} from '../types/bizra';
import type { AppView } from './TopBar';

interface OverviewViewProps {
  model: AccmWorldModel;
  tasks: NodeTask[];
  receipts: ReceiptEntry[];
  gateResult: FateEvaluationResult;
  persona: BondedPersona;
  onboarding: OnboardingState;
  serverHealthy: boolean | null;
  onNavigate: (view: AppView) => void;
  onRunLoopPass: () => void;
  onOpenCommandPalette: () => void;
}

const FINAL_RULES = [
  {
    code: '01 · Correct',
    vow: 'If it fails, we correct it.',
    action:
      'Capture failure preimage, isolate defect, add failing regression, repair, and re-verify.',
  },
  {
    code: '02 · Build',
    vow: 'If it proves, we build on it.',
    action:
      'Promote only verified scope. Bind version, unit tests, independent verdict, and receipt.',
  },
  {
    code: '03 · Share',
    vow: 'If it helps, we share it.',
    action:
      'Measure utility, audit privacy boundaries, admit candidate to UKE, then authorize URP sharing.',
  },
  {
    code: '04 · Stop',
    vow: 'If it harms, we stop it.',
    action:
      'Revoke or suspend authority, quarantine output, contain impact, and emit minimized incident receipt.',
  },
];

const GROWTH_STAGES = [
  {
    stage: 'Stage 1 · Seed',
    status: 'Current Target',
    detail:
      'Node0 origin: one verified mission, durable hash-chained receipt, and host restart replay.',
  },
  {
    stage: 'Stage 2 · Sprout',
    status: 'Planned',
    detail:
      'Node0 federates with Node1. Mutual verification and cross-node receipt trust proven.',
  },
  {
    stage: 'Stage 3 · Tree',
    status: 'Direction',
    detail:
      '3 to 5 distinct humans after onboarding; cross-node recovery and adversarial audit.',
  },
  {
    stage: 'Stage 4 · Forest',
    status: 'Direction',
    detail:
      'Scale only after legal, technical, security, and social validation are independently satisfied.',
  },
];

export const OverviewView: React.FC<OverviewViewProps> = ({
  model,
  tasks,
  receipts,
  gateResult,
  persona,
  onboarding,
  serverHealthy,
  onNavigate,
  onRunLoopPass,
  onOpenCommandPalette,
}) => {
  const [selectedActorId, setSelectedActorId] = useState<string>('P7');

  const verifiedCount = tasks.filter((t) => t.status === 'VERIFIED').length;
  const spearpointTask = tasks.find((t) => t.spearpoint) ?? tasks[0];
  const selectedPat = PAT_SEVEN_SHEETS.find((p) => p.id === selectedActorId);
  const selectedSat = SAT_FIVE_SEATS.find((s) => s.code === selectedActorId);

  return (
    <div className="mx-auto max-w-[1280px] space-y-12 px-4 py-8 sm:px-8">
      <WorkbenchTabs activeView="overview" onNavigate={onNavigate} />

      {/* Focal Hero Anchor */}
      <section className="border border-[var(--rule)] bg-[#070C18] p-6 sm:p-10">
        <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
          <div className="space-y-4 lg:col-span-8">
            <p className="font-mono-tabular text-xs tracking-wider text-[#AD914F]">
              Stage 1 Seed · Candidate 8f619f7e Qualified · NODE0_CLOSED = false
            </p>
            <h1 className="font-display text-3xl font-semibold tracking-tight text-[#F4EFE3] sm:text-5xl [text-wrap:balance]">
              Candidate 8f619f7e is qualified. Approve cutover and prove TASK-075.26.
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-[#C8BFA7] sm:text-base">
              TASK-117 and TASK-118 passed 10,769 unit tests and 10,886 aggregate
              checks (95.49% lines), with 5,977 files staged cleanly. Installed{' '}
              <span className="font-mono-tabular text-[#F4EFE3]">~/.local/bin/dema</span>{' '}
              still resolves to{' '}
              <span className="font-mono-tabular text-[#D4A574]">60a8bd8f</span>
              . Complete launcher cutover, run TASK-075.26 through real PAT,
              independent SAT, and FATE with crash replay, then seal the 72h soak.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                type="button"
                onClick={onRunLoopPass}
                className="inline-flex items-center gap-2 border border-[#C9A962] bg-[#C9A962] px-5 py-2.5 text-sm font-semibold text-[#020408] whitespace-nowrap shrink-0 transition-colors hover:bg-[#F4EFE3]"
              >
                Execute Spearpoint Pass
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('tasks')}
                className="border border-[var(--rule)] bg-[#0F1626] px-5 py-2.5 text-sm font-medium text-[#F4EFE3] whitespace-nowrap shrink-0 transition-colors hover:border-[#C9A962]"
              >
                Inspect Task & DoD Ledger
              </button>
            </div>
          </div>

          <div className="border border-[var(--rule)] bg-[#020408] p-5 lg:col-span-4">
            <div className="flex items-center justify-between border-b border-[var(--rule)] pb-3">
              <span className="font-mono-tabular text-xs text-[#AD914F]">
                Next Mission Spearpoint
              </span>
              <span className="font-mono-tabular text-xs text-[#7BA098]">
                {spearpointTask.code} · {spearpointTask.status}
              </span>
            </div>
            <h2 className="mt-3 text-base font-semibold text-[#F4EFE3]">
              {spearpointTask.title}
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-[#9A927B]">
              Launcher:{' '}
              <span className="font-mono-tabular text-[#D4A574]">60a8bd8f</span>{' '}
              →{' '}
              <span className="font-mono-tabular text-[#7BA098]">8f619f7e</span>{' '}
              · Owner: {spearpointTask.ownerAgent} · State:{' '}
              {spearpointTask.epistemicState}
            </p>
            <div className="mt-4 flex items-center justify-between border-t border-[var(--rule)] pt-3 text-xs text-[#C8BFA7]">
              <span>DoD Criteria Passed</span>
              <span className="font-mono-tabular font-semibold text-[#C9A962]">
                {spearpointTask.criteria.filter((c) => c.passed).length} /{' '}
                {spearpointTask.criteria.length}
              </span>
            </div>
          </div>
        </div>

        {/* Bonded DEMA Persona & AwesomeTUI Command Deck Strip */}
        <div className="mt-8 flex flex-col justify-between gap-4 border-t border-[var(--rule)] pt-5 lg:flex-row lg:items-center">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#C8BFA7]">
            <span className="font-mono-tabular font-semibold text-[#C9A962]">
              {persona.name} · {persona.bondStatus}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular text-[#F4EFE3]">
              {persona.ownerHandle}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular">
              {onboarding.completed ? 'Sealed (4/4)' : 'Pending Seal'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular text-[#7BA098]">
              {serverHealthy ? 'WAL Healthy' : 'Local Cache'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('dema')}
              className="border border-[var(--rule)] bg-[#020408] px-3.5 py-1.5 text-xs font-medium text-[#C9A962] whitespace-nowrap shrink-0 hover:border-[#C9A962]"
            >
              {onboarding.completed
                ? 'DEMA Persona & Ask'
                : 'Complete Onboarding & Bond'}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('genesis')}
              className="border border-[var(--rule)] bg-[#020408] px-3.5 py-1.5 text-xs font-medium text-[#7BA098] whitespace-nowrap shrink-0 hover:border-[#7BA098]"
            >
              Genesis &amp; URP Canon
            </button>
            <button
              type="button"
              onClick={() => onNavigate('blueprint')}
              className="border border-[var(--rule)] bg-[#020408] px-3.5 py-1.5 text-xs font-medium text-[#C8BFA7] whitespace-nowrap shrink-0 hover:text-[#F4EFE3]"
            >
              BOK Blueprint
            </button>
            <button
              type="button"
              onClick={onOpenCommandPalette}
              className="font-mono-tabular border border-[var(--rule)] bg-[#0F1626] px-3.5 py-1.5 text-xs text-[#F4EFE3] whitespace-nowrap shrink-0 hover:border-[#C9A962]"
            >
              Command Deck [Ctrl+K]
            </button>
          </div>
        </div>
      </section>

      {/* 4-Column Operational KPI Strip */}
      <section aria-label="Node0 Operational Metrics">
        <div className="grid grid-cols-2 border border-[var(--rule)] bg-[#070C18] lg:grid-cols-4">
          <div className="border-b border-r border-[var(--rule)] p-5 lg:border-b-0">
            <p className="text-xs text-[#9A927B]">Closed-Loop Passes</p>
            <p className="font-mono-tabular mt-2 text-2xl font-semibold text-[#F4EFE3]">
              {model.iteration} / {model.maxIterations}
            </p>
            <p className="mt-1 text-xs text-[#C8BFA7]">
              Self-consistency{' '}
              <span className="font-mono-tabular text-[#7BA098]">
                {(model.policyCalibration.selfConsistencyScore * 100).toFixed(1)}%
              </span>
            </p>
          </div>

          <div className="border-b border-[var(--rule)] p-5 lg:border-b-0 lg:border-r">
            <p className="text-xs text-[#9A927B]">Verified DoD Tasks</p>
            <p className="font-mono-tabular mt-2 text-2xl font-semibold text-[#F4EFE3]">
              {verifiedCount} / {tasks.length}
            </p>
            <p className="mt-1 text-xs text-[#C8BFA7]">
              Stage 1 Seed progression
            </p>
          </div>

          <div className="border-r border-[var(--rule)] p-5">
            <p className="text-xs text-[#9A927B]">FATE Boundary Verdict</p>
            <p
              className={`font-mono-tabular mt-2 text-lg font-semibold ${
                gateResult.verdict === 'PERMIT'
                  ? 'text-[#7BA098]'
                  : 'text-[#C38787]'
              }`}
            >
              {gateResult.verdict}
            </p>
            <p className="mt-1 text-xs text-[#C8BFA7]">
              Reflex rule · {gateResult.reflexRule}
            </p>
          </div>

          <div className="p-5">
            <p className="text-xs text-[#9A927B]">Durable Receipt Chain</p>
            <p className="font-mono-tabular mt-2 text-2xl font-semibold text-[#C9A962]">
              {receipts.length}
            </p>
            <p className="font-mono-tabular mt-1 truncate text-xs text-[#C8BFA7]">
              Head: {receipts[0]?.receiptHash ?? GENESIS_ZERO_SHA256}
            </p>
          </div>
        </div>
      </section>

      <EpistemicStabilityPulse model={model} receipts={receipts} />

      {/* Two Designs · One Boundary Interactive Topology */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono-tabular text-xs text-[#AD914F]">
              Section 01 · Sovereign Topology & Boundary
            </p>
            <h2 className="font-display mt-1 text-2xl font-semibold text-[#F4EFE3] sm:text-3xl">
              The human owns intent. The membrane owns crossing.
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('gate')}
            className="text-xs font-medium text-[#C9A962] underline underline-offset-4 hover:text-[#F4EFE3]"
          >
            Test FATE Boundary Rules
          </button>
        </div>

        <div className="grid gap-4 lg:grid-cols-12">
          {/* Design A: Sovereign Local Node */}
          <div className="border border-[var(--rule)] bg-[#070C18] p-5 lg:col-span-5">
            <p className="font-mono-tabular text-xs text-[#C9A962]">
              Design A · Sovereign Node0 (PAT-7 + BAT Swarm)
            </p>
            <p className="mt-1 text-xs text-[#C8BFA7]">
              Human + Galaxy Z Fold6 Companion → DEMA → PAT-7 (Archivist..Scribe) &amp;
              BAT Swarm. PRIVATE_LOCAL memory never crosses without consent.
            </p>
            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-2">
              {PAT_SEVEN_SHEETS.map((agent) => {
                const active = selectedActorId === agent.id;
                return (
                  <button
                    key={agent.id}
                    type="button"
                    onClick={() => setSelectedActorId(agent.id)}
                    className={`border px-3 py-2 text-left transition-colors ${
                      active
                        ? 'border-[#C9A962] bg-[#0F1626] text-[#F4EFE3]'
                        : 'border-[var(--rule)] bg-[#020408] text-[#C8BFA7] hover:border-[#AD914F]'
                    }`}
                  >
                    <div className="font-mono-tabular text-xs font-medium text-[#C9A962]">
                      {agent.id} · {agent.alias}
                    </div>
                    <div className="mt-0.5 truncate text-xs text-[#9A927B]">
                      {agent.role}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* FATE Membrane */}
          <div className="flex flex-col items-center justify-center border border-dashed border-[#C38787]/60 bg-[#0F1626]/60 p-5 text-center lg:col-span-2">
            <ShieldCheck className="h-6 w-6 text-[#C38787]" aria-hidden="true" />
            <p className="font-mono-tabular mt-2 text-sm font-semibold tracking-wider text-[#C38787]">
              FATE GATE
            </p>
            <p className="mt-2 text-xs leading-relaxed text-[#C8BFA7]">
              CLAIM_MUST_BIND · ZANN_ZERO · RIBA_ZERO · CONSENT · Ihsān ≥ 0.95
            </p>
            <p className="font-mono-tabular mt-3 text-xs text-[#9A927B]">
              Default: BLOCKED
            </p>
          </div>

          {/* Design B: One Singular URP */}
          <div className="border border-[var(--rule)] bg-[#070C18] p-5 lg:col-span-5">
            <p className="font-mono-tabular text-xs text-[#7BA098]">
              Design B · One Singular URP · SAT-5 × N (LOCAL at Node0)
            </p>
            <p className="mt-1 text-xs text-[#C8BFA7]">
              Five SAT governance lanes (strictly LOCAL until Node1 cross-reproduction)
              enforcing Zero-P2P Law and quarantined economy.
            </p>
            <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {SAT_FIVE_SEATS.map((seat) => {
                const active = selectedActorId === seat.code;
                return (
                  <button
                    key={seat.code}
                    type="button"
                    onClick={() => setSelectedActorId(seat.code)}
                    className={`border px-3 py-2 text-left transition-colors ${
                      active
                        ? 'border-[#7BA098] bg-[#0F1626] text-[#F4EFE3]'
                        : 'border-[var(--rule)] bg-[#020408] text-[#C8BFA7] hover:border-[#7BA098]'
                    }`}
                  >
                    <div className="font-mono-tabular text-xs font-medium text-[#7BA098]">
                      {seat.code} · {seat.alias}
                    </div>
                    <div className="mt-1 text-xs leading-snug text-[#9A927B]">
                      {seat.scope}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Selected Actor Detail Bar */}
        <div className="border border-[var(--rule)] bg-[#070C18] p-5">
          {selectedPat ? (
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
              <div className="space-y-1">
                <p className="font-mono-tabular text-xs text-[#C9A962]">
                  Personal Council Sheet · {selectedPat.id} {selectedPat.alias} ·{' '}
                  {selectedPat.role}
                </p>
                <p className="text-sm text-[#F4EFE3]">
                  {selectedPat.responsibility}
                </p>
                <p className="font-mono-tabular text-xs text-[#9A927B]">
                  Memory: {selectedPat.memoryPath} · Tools:{' '}
                  {selectedPat.tools.join(' · ')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('loop')}
                className="border border-[var(--rule)] bg-[#0F1626] px-4 py-2 text-xs font-medium text-[#F4EFE3] whitespace-nowrap shrink-0 hover:border-[#C9A962]"
              >
                View in Deliberation Loop
              </button>
            </div>
          ) : selectedSat ? (
            <div className="space-y-1">
              <p className="font-mono-tabular text-xs text-[#7BA098]">
                System Commons Seat · {selectedSat.code} {selectedSat.alias}
              </p>
              <p className="text-sm text-[#F4EFE3]">{selectedSat.scope}</p>
              <p className="font-mono-tabular text-xs text-[#9A927B]">
                Boundary rule: Independent system verification; user cannot
                command SAT verdicts.
              </p>
            </div>
          ) : null}
        </div>
      </section>

      {/* Four Constitutional Reflex Rules & Stage Ladder */}
      <section className="grid gap-8 lg:grid-cols-2">
        <div className="space-y-4">
          <h2 className="font-display text-2xl font-semibold text-[#F4EFE3]">
            Four Rules. One Living Discipline.
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {FINAL_RULES.map((rule) => (
              <div
                key={rule.code}
                className="border border-[var(--rule)] bg-[#070C18] p-4"
              >
                <p className="font-mono-tabular text-xs text-[#C9A962]">
                  {rule.code}
                </p>
                <h3 className="mt-1 text-sm font-semibold text-[#F4EFE3]">
                  {rule.vow}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#C8BFA7]">
                  {rule.action}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          <h2 className="font-display text-2xl font-semibold text-[#F4EFE3]">
            Validation Ladder · Seed to Forest
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {GROWTH_STAGES.map((item) => (
              <div
                key={item.stage}
                className="border border-[var(--rule)] bg-[#070C18] p-4"
              >
                <p className="font-mono-tabular text-xs text-[#9A927B]">
                  {item.stage} ·{' '}
                  <span className="text-[#C9A962]">{item.status}</span>
                </p>
                <p className="mt-2 text-xs leading-relaxed text-[#C8BFA7]">
                  {item.detail}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <HostSubstratePanel />
    </div>
  );
};
