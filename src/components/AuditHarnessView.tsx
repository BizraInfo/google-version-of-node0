import React, { useMemo, useState } from 'react';
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import {
  type MultiLensAuditReport,
  type RedTeamProbeResult,
  runMultiLensAudit,
  runRedTeamBattery,
} from '../engine/auditHarness';
import type {
  AccmWorldModel,
  BondedPersona,
  FateEvaluationInput,
  NodeTask,
  OnboardingState,
  ReceiptEntry,
} from '../types/bizra';
import type { AppView } from './TopBar';
import { WorkbenchTabs } from './WorkbenchTabs';

interface AuditHarnessViewProps {
  model: AccmWorldModel;
  tasks: NodeTask[];
  receipts: ReceiptEntry[];
  gateInput: FateEvaluationInput;
  persona: BondedPersona;
  onboarding: OnboardingState;
  serverHealthy: boolean | null;
  onNavigate: (view: AppView) => void;
  onRunSpearpointPass: (taskId: string | null) => void;
}

interface BackendSelfCheckResponse {
  checkedAt: string;
  storageHealthy: boolean;
  bunLockPresent: boolean;
  nodeName: string;
  bondStatus: string;
  report: MultiLensAuditReport;
}

export const AuditHarnessView: React.FC<AuditHarnessViewProps> = ({
  model,
  tasks,
  receipts,
  gateInput,
  persona,
  onboarding,
  serverHealthy,
  onNavigate,
  onRunSpearpointPass,
}) => {
  const report = useMemo(
    () =>
      runMultiLensAudit({
        model,
        tasks,
        receipts,
        gateInput,
        persona,
        onboarding,
      }),
    [gateInput, model, onboarding, persona, receipts, tasks]
  );

  const [redTeamOverride, setRedTeamOverride] = useState<{
    probes: RedTeamProbeResult[];
    ranAt: string;
  } | null>(null);
  const [probingServer, setProbingServer] = useState(false);
  const [serverProbeResult, setServerProbeResult] =
    useState<BackendSelfCheckResponse | null>(null);
  const [serverProbeError, setServerProbeError] = useState<string | null>(null);

  const activeRedTeam = redTeamOverride?.probes ?? report.redTeamResults;
  const activeRedTeamPasses = activeRedTeam.filter((p) => p.defended).length;

  const handleRerunProbes = () => {
    const fresh = runRedTeamBattery(tasks);
    setRedTeamOverride({
      probes: fresh,
      ranAt: new Date().toLocaleTimeString(),
    });
  };

  const handleRunServerHarness = async () => {
    setProbingServer(true);
    setServerProbeError(null);
    try {
      const res = await fetch('/api/audit/self-check');
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = (await res.json()) as BackendSelfCheckResponse;
      setServerProbeResult(data);
    } catch {
      setServerProbeError(
        'Backend self-check unreachable; verify Express dev server on port 3000.'
      );
    } finally {
      setProbingServer(false);
    }
  };

  const verdictColor =
    report.shipVerdict === 'READY_TO_SHIP'
      ? 'text-[#7BA098]'
      : report.shipVerdict === 'HOLD_FOR_GATE_CLOSURE'
        ? 'text-[#D4A574]'
        : 'text-[#C38787]';

  return (
    <div className="mx-auto max-w-[1280px] space-y-8 px-4 py-8 sm:px-8">
      <WorkbenchTabs activeView="audit" onNavigate={onNavigate} />

      {/* Executive Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-[var(--rule)] pb-6 lg:flex-row lg:items-end">
        <div className="min-w-0">
          <p className="font-mono-tabular text-xs text-[#AD914F]">
            Multi-Lens Self-Harness · Red-Team Battery · WAL Cryptographic Verifier
          </p>
          <h1 className="font-display mt-1 text-3xl font-semibold text-[#F4EFE3] sm:text-4xl">
            Product Quality &amp; Function Health Audit
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-[#C8BFA7]">
            Continuous 5-lens verification across boundary invariants, tamper-evident WAL linkage,
            ACCM stability SNR, RTX 4090 headroom, and CI/CL closure—feeding directly back into
            the closed-loop spearpoint.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handleRunServerHarness}
            disabled={probingServer}
            className="inline-flex items-center gap-1.5 border border-[var(--rule)] bg-[#0F1626] px-4 py-2 text-xs font-medium text-[#C9A962] whitespace-nowrap hover:border-[#C9A962]"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${probingServer ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            Run Full-Stack Harness Check
          </button>

          <button
            type="button"
            onClick={() => onRunSpearpointPass(report.nextSpearpointTaskId)}
            className="inline-flex items-center gap-1.5 border border-[#AD914F] bg-[#C9A962] px-4 py-2 text-xs font-semibold text-[#020408] whitespace-nowrap hover:bg-[#F4EFE3]"
          >
            Focus Spearpoint &amp; Run Loop Pass
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Top Metrics Matrix */}
      <section aria-label="Executive Ship Readiness Metrics">
        <div className="grid grid-cols-2 border border-[var(--rule)] bg-[#070C18] lg:grid-cols-4">
          <div className="min-w-0 border-b border-r border-[var(--rule)] p-4 sm:p-5 lg:border-b-0">
            <p className="font-mono-tabular text-[11px] text-[#9A927B]">
              SHIP READINESS VERDICT
            </p>
            <p className={`font-mono-tabular mt-1.5 break-all text-xs sm:text-base lg:text-lg font-semibold ${verdictColor}`}>
              {report.shipVerdict}
            </p>
            <p className="mt-1 text-xs text-[#C8BFA7]">
              Overall 5-lens score {report.overallHealthPct}%
            </p>
          </div>

          <div className="min-w-0 border-b border-[var(--rule)] p-5 lg:border-b-0 lg:border-r">
            <p className="font-mono-tabular text-[11px] text-[#9A927B]">
              RED-TEAM BATTERY
            </p>
            <p className="font-mono-tabular mt-1.5 text-2xl font-semibold text-[#7BA098]">
              {activeRedTeamPasses} / {activeRedTeam.length}
            </p>
            <p className="mt-1 text-xs text-[#C8BFA7]">
              Adversarial boundary probes blocked
            </p>
          </div>

          <div className="min-w-0 border-r border-[var(--rule)] p-5">
            <p className="font-mono-tabular text-[11px] text-[#9A927B]">
              WAL HASH-CHAIN
            </p>
            <p
              className={`font-mono-tabular mt-1.5 text-2xl font-semibold ${
                report.walVerification.intact ? 'text-[#C9A962]' : 'text-[#C38787]'
              }`}
            >
              {report.walVerification.verifiedLinks}/{report.walVerification.totalReceipts}
            </p>
            <p className="mt-1 text-xs text-[#C8BFA7]">
              {report.walVerification.intact
                ? 'Cryptographic ancestry intact'
                : 'Ledger continuity alert'}
            </p>
          </div>

          <div className="min-w-0 p-5">
            <p className="font-mono-tabular text-[11px] text-[#9A927B]">
              BACKEND HARNESS
            </p>
            <p className="font-mono-tabular mt-1.5 text-lg font-semibold text-[#F4EFE3]">
              {serverProbeResult
                ? 'SELF-CHECK OK'
                : serverHealthy
                  ? 'API ONLINE'
                  : 'LOCAL CHECK'}
            </p>
            <p className="font-mono-tabular mt-1 truncate text-xs text-[#C8BFA7]">
              {serverProbeResult
                ? `Storage RW: ${serverProbeResult.storageHealthy ? 'YES' : 'NO'} · Server ${serverProbeResult.report.overallHealthPct}%`
                : 'Click Run Full-Stack Harness Check'}
            </p>
          </div>
        </div>
      </section>

      {serverProbeError && (
        <div
          role="alert"
          className="border border-[#C38787] bg-[#180A0C] px-4 py-3 text-xs text-[#F4EFE3]"
        >
          {serverProbeError}
        </div>
      )}

      {/* Closed-Loop Next-Step Output -> Input Bridge */}
      <section
        aria-label="ACCM Closed-Loop Next Spearpoint"
        className="border border-[#C9A962]/60 bg-[#070C18] p-6"
      >
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="min-w-0 space-y-1.5">
            <p className="font-mono-tabular text-xs text-[#AD914F]">
              ACCM Closed-Loop Output -&gt; Next Input · Minimum Provable Spearpoint
            </p>
            <h2 className="font-display text-2xl font-semibold text-[#F4EFE3]">
              {report.nextSpearpointTitle}
            </h2>
            <p className="font-mono-tabular truncate text-xs text-[#7BA098]">
              Next Action: {report.nextSpearpointCommand}
            </p>
          </div>

          <button
            type="button"
            onClick={() => onRunSpearpointPass(report.nextSpearpointTaskId)}
            className="inline-flex items-center gap-2 border border-[#AD914F] bg-[#C9A962] px-5 py-2.5 text-xs font-semibold text-[#020408] whitespace-nowrap shrink-0 hover:bg-[#F4EFE3]"
          >
            <Activity className="h-3.5 w-3.5" aria-hidden="true" />
            Feed into Closed-Loop Execution
          </button>
        </div>
      </section>

      {/* 5-Lens Diagnostic Matrix */}
      <section aria-label="Five-Lens Quality & Functional Matrix" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="font-mono-tabular text-xs text-[#AD914F]">
              Anatomical Deconstruction &amp; Diagnostic Synthesis
            </p>
            <h2 className="font-display text-2xl font-semibold text-[#F4EFE3]">
              5-Lens Sovereign System Audit
            </h2>
          </div>
          <span className="font-mono-tabular text-xs text-[#9A927B]">
            Doxology Rule: Every claim bound to live evidence
          </span>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {report.lenses.map((lens) => {
            const statusTone =
              lens.status === 'PASS'
                ? 'text-[#7BA098]'
                : lens.status === 'WARN'
                  ? 'text-[#D4A574]'
                  : 'text-[#C38787]';
            return (
              <div
                key={lens.id}
                className="min-w-0 flex flex-col justify-between border border-[var(--rule)] bg-[#070C18] p-5 space-y-4"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-semibold text-[#F4EFE3]">
                      {lens.title}
                    </h3>
                    <span className={`font-mono-tabular text-xs font-semibold shrink-0 ${statusTone}`}>
                      {lens.status} · {lens.scorePct}%
                    </span>
                  </div>

                  <p className="font-mono-tabular text-[11px] text-[#9A927B]">
                    {lens.domainRule}
                  </p>
                  <p className="font-mono-tabular text-xs text-[#C9A962]">
                    {lens.metricsSummary}
                  </p>
                  <p className="text-xs leading-relaxed text-[#C8BFA7]">
                    {lens.diagnosis}
                  </p>
                </div>

                <div className="border-t border-[var(--rule)] pt-3">
                  <button
                    type="button"
                    onClick={() => onNavigate(lens.targetView)}
                    className="inline-flex items-center gap-1.5 font-mono-tabular text-xs font-medium text-[#F4EFE3] hover:text-[#C9A962]"
                  >
                    {lens.nextActionLabel}
                    <ArrowRight className="h-3 w-3 text-[#C9A962]" aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Interactive Adversarial Red-Team Battery */}
      <section
        aria-label="Live Adversarial Red-Team Battery"
        className="border border-[var(--rule)] bg-[#070C18] p-6 space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--rule)] pb-4">
          <div className="min-w-0">
            <p className="font-mono-tabular text-xs text-[#AD914F]">
              Proactive Self Red-Teaming · Deterministic Fault Injection
            </p>
            <h2 className="font-display mt-0.5 text-2xl font-semibold text-[#F4EFE3]">
              Adversarial Probe Battery
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {redTeamOverride && (
              <span className="font-mono-tabular text-[11px] text-[#7BA098]">
                Re-probed {redTeamOverride.ranAt}
              </span>
            )}
            <button
              type="button"
              onClick={handleRerunProbes}
              className="inline-flex items-center gap-1.5 border border-[var(--rule)] bg-[#020408] px-3.5 py-2 text-xs font-medium text-[#F4EFE3] whitespace-nowrap hover:border-[#C9A962]"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-[#7BA098]" aria-hidden="true" />
              Re-Run Adversarial Probes
            </button>
          </div>
        </div>

        {/* Mobile stacked cards (prevents off-screen horizontal table clipping) */}
        <div className="space-y-3 md:hidden">
          {activeRedTeam.map((probe) => (
            <div
              key={probe.id}
              className="border border-[var(--rule)] bg-[#020408] p-4 space-y-2 text-xs"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="font-medium text-[#F4EFE3]">
                  <span className="font-mono-tabular text-[#C9A962]">{probe.id}</span> ·{' '}
                  {probe.title}
                </div>
                <span
                  className={`inline-flex items-center gap-1 font-mono-tabular font-semibold shrink-0 ${
                    probe.defended ? 'text-[#7BA098]' : 'text-[#C38787]'
                  }`}
                >
                  {probe.defended ? (
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  {probe.defended ? 'DEFENDED' : 'EXPOSED'}
                </span>
              </div>
              <p className="font-mono-tabular text-[11px] text-[#9A927B]">
                Vector: <span className="text-[#C8BFA7]">{probe.attackVector}</span>
              </p>
              <p className="font-mono-tabular text-[11px] text-[#F4EFE3]">
                Outcome: {probe.observedOutcome}
              </p>
            </div>
          ))}
        </div>

        {/* Desktop dense scannable table */}
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--rule)] font-mono-tabular text-[11px] text-[#9A927B]">
                <th className="py-2.5 pr-4">Probe</th>
                <th className="py-2.5 pr-4">Attack Vector</th>
                <th className="py-2.5 pr-4">Expected Invariant</th>
                <th className="py-2.5 pr-4">Observed Outcome</th>
                <th className="py-2.5 text-right">Result</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--rule)]">
              {activeRedTeam.map((probe) => (
                <tr key={probe.id} className="align-top">
                  <td className="py-3 pr-4 font-medium text-[#F4EFE3] whitespace-nowrap">
                    <span className="font-mono-tabular text-[#C9A962]">{probe.id}</span> ·{' '}
                    {probe.title}
                  </td>
                  <td className="py-3 pr-4 font-mono-tabular text-[#C8BFA7]">
                    {probe.attackVector}
                  </td>
                  <td className="py-3 pr-4 text-[#C8BFA7]">{probe.expectedDefense}</td>
                  <td className="py-3 pr-4 font-mono-tabular text-[#F4EFE3]">
                    {probe.observedOutcome}
                  </td>
                  <td className="py-3 text-right whitespace-nowrap">
                    <span
                      className={`inline-flex items-center gap-1 font-mono-tabular font-semibold ${
                        probe.defended ? 'text-[#7BA098]' : 'text-[#C38787]'
                      }`}
                    >
                      {probe.defended ? (
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      {probe.defended ? 'DEFENDED' : 'EXPOSED'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
