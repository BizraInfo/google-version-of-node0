import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Lock,
  ShieldAlert,
  ShieldCheck,
  Thermometer,
} from 'lucide-react';
import {
  HOROLOGICAL_MOVEMENTS,
  RASL_TEN_PHASES,
  THERMAL_HARD_ABORT_CELSIUS,
  TRILOGY_PEAK_WISDOM,
  evaluateFiveRailConsistency,
  evaluateMicroPermitSequence,
  reconcileCrashRecovery,
} from '../engine/raslLifecycle';
import { verifyReceiptWalChain } from '../engine/auditHarness';
import type {
  AccmWorldModel,
  NodeTask,
  ReceiptEntry,
} from '../types/bizra';
import type { AppView } from './TopBar';
import { WorkbenchTabs } from './WorkbenchTabs';

interface RaslHorologyViewProps {
  model: AccmWorldModel;
  tasks: NodeTask[];
  receipts: ReceiptEntry[];
  onNavigate: (view: AppView) => void;
}

export const RaslHorologyView: React.FC<RaslHorologyViewProps> = ({
  model,
  tasks,
  receipts,
  onNavigate,
}) => {
  // Interactive K1–K7 + Belnap + Thermal + Contender Race Emulator
  const [wrongSubject, setWrongSubject] = useState(false);
  const [futureDated, setFutureDated] = useState(false);
  const [grantRevoked, setGrantRevoked] = useState(false);
  const [externalWriteLeak, setExternalWriteLeak] = useState(false);
  const [contradictorySignals, setContradictorySignals] = useState(false);
  const [pricedOut, setPricedOut] = useState(false);
  const [incidentHold, setIncidentHold] = useState(false);
  const [gpuTempCelsius, setGpuTempCelsius] = useState<number>(68);
  const [sensorNull, setSensorNull] = useState(false);
  const [contenderCount, setContenderCount] = useState<number>(8);
  const [crashPhase, setCrashPhase] = useState<'PRE_EFFECT' | 'POST_EFFECT'>('POST_EFFECT');
  const [crashMismatch, setCrashMismatch] = useState(false);

  const evalResult = useMemo(() => {
    const nowMs = Date.UTC(2026, 11, 6, 12, 0, 0);
    const obsIso = futureDated
      ? new Date(nowMs + 48 * 3600 * 1000).toISOString()
      : new Date(nowMs - 2 * 3600 * 1000).toISOString();

    return evaluateMicroPermitSequence({
      targetSubjectId: 'CUTOVER-118',
      observedSubjectId: wrongSubject ? 'UNRELATED-TASK-999' : 'CUTOVER-118',
      sourceCommit: '8f619f7e',
      contentHash:
        'sha256:8f619f7e8f619f7e8f619f7e8f619f7e8f619f7e8f619f7e8f619f7e8f619f7e',
      observationTimestamp: obsIso,
      nowTimestamp: new Date(nowMs).toISOString(),
      ttlHours: 24,
      observationPassed: true,
      contradictorySignals,
      consentGranted: true,
      grantRevoked,
      externalWriteLeakDetected: externalWriteLeak,
      requestedCostUsd: pricedOut ? 42 : 4,
      budgetCapUsd: 10,
      incidentActive: incidentHold,
      gpuTempCelsius: sensorNull ? null : gpuTempCelsius,
      contenderIds: Array.from(
        { length: contenderCount },
        (_, idx) => `worker-${String(idx + 1).padStart(2, '0')}`
      ),
    });
  }, [
    contenderCount,
    contradictorySignals,
    externalWriteLeak,
    futureDated,
    gpuTempCelsius,
    grantRevoked,
    incidentHold,
    pricedOut,
    sensorNull,
    wrongSubject,
  ]);

  const crashResult = useMemo(
    () =>
      reconcileCrashRecovery({
        phase: crashPhase,
        expectedArtifactHash:
          'sha256:8f619f7e8f619f7e8f619f7e8f619f7e8f619f7e8f619f7e8f619f7e8f619f7e',
        observedArtifactHash: crashMismatch
          ? 'sha256:0000mismatch'
          : 'sha256:8f619f7e8f619f7e8f619f7e8f619f7e8f619f7e8f619f7e8f619f7e8f619f7e',
      }),
    [crashMismatch, crashPhase]
  );

  const walStatus = useMemo(() => verifyReceiptWalChain(receipts), [receipts]);
  const fiveRail = useMemo(
    () =>
      evaluateFiveRailConsistency({
        model,
        tasks,
        receipts,
        walIntact: walStatus.intact,
      }),
    [model, receipts, tasks, walStatus.intact]
  );

  const dispositionColor =
    evalResult.orthogonalStatus.finalDisposition === 'VERIFIED_PERMIT'
      ? 'text-[#7BA098]'
      : evalResult.orthogonalStatus.finalDisposition === 'PURCHASE_OFFER'
        ? 'text-[#D4A574]'
        : 'text-[#C38787]';

  return (
    <div className="mx-auto max-w-[1280px] space-y-8 px-4 py-8 sm:px-8">
      <WorkbenchTabs activeView="rasl" onNavigate={onNavigate} />

      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-[var(--rule)] pb-6 lg:flex-row lg:items-end">
        <div className="min-w-0">
          <p className="font-mono-tabular text-xs text-[#AD914F]">
            Architecture Atlas Trilogy · MICRO/MACRO Seam · 10 Phases / 30 Stations · Belnap T/F/N/B
          </p>
          <h1 className="font-display mt-1 text-3xl font-semibold text-[#F4EFE3] sm:text-4xl">
            RASL K1–K7 &amp; Horological Emulation Lab
          </h1>
          <p className="mt-1 max-w-3xl text-sm text-[#C8BFA7]">
            Test non-circular K1–K7 atomic permit issuance, orthogonal 4-valued Belnap truth vs
            cost/consent, 90°C GPU hard stops, multi-contender atomic races, and crash recovery.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setWrongSubject(false);
            setFutureDated(false);
            setGrantRevoked(false);
            setExternalWriteLeak(false);
            setContradictorySignals(false);
            setPricedOut(false);
            setIncidentHold(false);
            setGpuTempCelsius(68);
            setSensorNull(false);
            setContenderCount(8);
            setCrashPhase('POST_EFFECT');
            setCrashMismatch(false);
          }}
          className="border border-[var(--rule)] bg-[#0F1626] px-4 py-2 font-mono-tabular text-xs font-medium text-[#C9A962] whitespace-nowrap shrink-0 hover:border-[#C9A962]"
        >
          Reset to Nominal K1–K7 Baseline
        </button>
      </div>

      {/* 6 Peak Wisdom Ontological Invariants */}
      <section aria-label="Architecture Atlas Trilogy Peak Invariants" className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-xl font-semibold text-[#F4EFE3]">
            Six Foundational Ontological Laws (Atlas Trilogy Distilled)
          </h2>
          <span className="font-mono-tabular text-xs text-[#9A927B]">
            Non-collapsing orthogonal invariants
          </span>
        </div>

        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {TRILOGY_PEAK_WISDOM.map((item) => (
            <div
              key={item.id}
              className="min-w-0 border border-[var(--rule)] bg-[#070C18] p-4 space-y-1.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 font-mono-tabular text-[11px] text-[#AD914F]">
                <span>{item.id}</span>
                <span>{item.title}</span>
              </div>
              <p className="break-words font-mono-tabular text-xs font-semibold text-[#F4EFE3]">
                {item.formula}
              </p>
              <p className="text-xs leading-relaxed text-[#C8BFA7]">{item.consequence}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Interactive K1–K7 Fault-Injection & Orthogonal Status Lab */}
      <section aria-label="Interactive K1-K7 Atomic Permit Lab" className="grid gap-6 lg:grid-cols-12">
        {/* Controls */}
        <div className="min-w-0 border border-[var(--rule)] bg-[#070C18] p-5 lg:col-span-5 space-y-5">
          <div className="flex items-center justify-between border-b border-[var(--rule)] pb-3">
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-[#C9A962]" aria-hidden="true" />
              <h2 className="text-base font-semibold text-[#F4EFE3]">
                MICRO K1–K7 Fault &amp; Contention Injector
              </h2>
            </div>
            <span className="font-mono-tabular text-[11px] text-[#9A927B]">BIZRA-RASL-1A</span>
          </div>

          <div className="space-y-2 text-xs text-[#F4EFE3]">
            <label className="flex cursor-pointer items-center justify-between border border-[var(--rule)] bg-[#020408] px-3 py-2">
              <span>K1 · Inject Cross-Subject Receipt Mismatch</span>
              <input
                type="checkbox"
                checked={wrongSubject}
                onChange={(e) => setWrongSubject(e.target.checked)}
                className="accent-[#C9A962]"
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between border border-[var(--rule)] bg-[#020408] px-3 py-2">
              <span>K2 · Inject Future-Dated Observation (+48h)</span>
              <input
                type="checkbox"
                checked={futureDated}
                onChange={(e) => setFutureDated(e.target.checked)}
                className="accent-[#C9A962]"
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between border border-[var(--rule)] bg-[#020408] px-3 py-2">
              <span>K3 · Inject Contradictory Evidence (Belnap B)</span>
              <input
                type="checkbox"
                checked={contradictorySignals}
                onChange={(e) => setContradictorySignals(e.target.checked)}
                className="accent-[#C9A962]"
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between border border-[var(--rule)] bg-[#020408] px-3 py-2">
              <span>K4 · Revoke Owner Grant Mid-Flight (TOCTOU)</span>
              <input
                type="checkbox"
                checked={grantRevoked}
                onChange={(e) => setGrantRevoked(e.target.checked)}
                className="accent-[#C9A962]"
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between border border-[var(--rule)] bg-[#020408] px-3 py-2">
              <span>K5 · External Write Leak (EXTERNAL_WRITE_PATH)</span>
              <input
                type="checkbox"
                checked={externalWriteLeak}
                onChange={(e) => setExternalWriteLeak(e.target.checked)}
                className="accent-[#C9A962]"
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between border border-[var(--rule)] bg-[#020408] px-3 py-2">
              <span>K6 · Priced-Out Budget (PURCHASE_OFFER)</span>
              <input
                type="checkbox"
                checked={pricedOut}
                onChange={(e) => setPricedOut(e.target.checked)}
                className="accent-[#C9A962]"
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between border border-[var(--rule)] bg-[#020408] px-3 py-2">
              <span>K6 · Active Operational Incident (INCIDENT_HOLD)</span>
              <input
                type="checkbox"
                checked={incidentHold}
                onChange={(e) => setIncidentHold(e.target.checked)}
                className="accent-[#C9A962]"
              />
            </label>
          </div>

          {/* btop Thermal Hard-Stop 90°C & K7 Contenders */}
          <div className="space-y-3 border border-[var(--rule)] bg-[#020408] p-3.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-mono-tabular text-[#C9A962]">
                <Thermometer className="h-3.5 w-3.5" aria-hidden="true" />
                GPU Thermal Hard-Stop ({THERMAL_HARD_ABORT_CELSIUS}°C)
              </span>
              <span
                className={`font-mono-tabular font-semibold ${
                  sensorNull || gpuTempCelsius >= THERMAL_HARD_ABORT_CELSIUS
                    ? 'text-[#C38787]'
                    : 'text-[#7BA098]'
                }`}
              >
                {sensorNull ? 'NULL SENSOR' : `${gpuTempCelsius}°C`}
              </span>
            </div>

            <input
              type="range"
              aria-label="Simulated RTX 4090 GPU Temperature Celsius"
              min={45}
              max={102}
              value={gpuTempCelsius}
              disabled={sensorNull}
              onChange={(e) => setGpuTempCelsius(Number(e.target.value))}
              className="w-full accent-[#C9A962]"
            />

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <label className="flex cursor-pointer items-center gap-2 text-[11px] text-[#C8BFA7]">
                <input
                  type="checkbox"
                  checked={sensorNull}
                  onChange={(e) => setSensorNull(e.target.checked)}
                  className="accent-[#C9A962]"
                />
                Simulate Missing Sensor (Fail-Closed)
              </label>

              <label className="flex items-center gap-2 font-mono-tabular text-[11px] text-[#C8BFA7]">
                <span>K7 Contenders:</span>
                <select
                  aria-label="K7 concurrent contenders count"
                  value={contenderCount}
                  onChange={(e) => setContenderCount(Number(e.target.value))}
                  className="border border-[var(--rule)] bg-[#070C18] px-2 py-0.5 text-[#F4EFE3]"
                >
                  <option value={1}>1</option>
                  <option value={4}>4</option>
                  <option value={8}>8</option>
                </select>
              </label>
            </div>
          </div>
        </div>

        {/* Live Orthogonal Status + K1-K7 Gate Output + Crash Reconciliation */}
        <div className="min-w-0 border border-[var(--rule)] bg-[#070C18] p-5 lg:col-span-7 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--rule)] pb-3">
            <div>
              <p className="font-mono-tabular text-[11px] text-[#9A927B]">
                ORTHOGONAL STATUS DISPOSITION
              </p>
              <p className={`font-mono-tabular text-xl font-semibold ${dispositionColor}`}>
                {evalResult.orthogonalStatus.finalDisposition}
              </p>
            </div>
            <div className="text-right font-mono-tabular text-[11px]">
              <div className="text-[#C9A962]">
                Belnap: {evalResult.orthogonalStatus.belnapTruth} ({evalResult.orthogonalStatus.belnapLabel})
              </div>
              <div className="text-[#9A927B]">{evalResult.receiptDigest.slice(0, 28)}...</div>
            </div>
          </div>

          {/* 6-Dim Orthogonal Grid */}
          <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-3">
            <div className="border border-[var(--rule)] bg-[#020408] p-2.5">
              <div className="font-mono-tabular text-[10px] text-[#9A927B]">BELNAP TRUTH</div>
              <div className="font-mono-tabular mt-0.5 font-semibold text-[#F4EFE3]">
                {evalResult.orthogonalStatus.belnapTruth} · {evalResult.orthogonalStatus.belnapLabel}
              </div>
            </div>
            <div className="border border-[var(--rule)] bg-[#020408] p-2.5">
              <div className="font-mono-tabular text-[10px] text-[#9A927B]">SUBJECT &amp; FRESHNESS</div>
              <div className="font-mono-tabular mt-0.5 font-semibold text-[#F4EFE3]">
                {evalResult.orthogonalStatus.subjectBinding} / {evalResult.orthogonalStatus.freshness}
              </div>
            </div>
            <div className="border border-[var(--rule)] bg-[#020408] p-2.5">
              <div className="font-mono-tabular text-[10px] text-[#9A927B]">AUTHORITY</div>
              <div className="font-mono-tabular mt-0.5 font-semibold text-[#F4EFE3]">
                {evalResult.orthogonalStatus.authority}
              </div>
            </div>
            <div className="border border-[var(--rule)] bg-[#020408] p-2.5">
              <div className="font-mono-tabular text-[10px] text-[#9A927B]">BUDGET TIER</div>
              <div className="font-mono-tabular mt-0.5 font-semibold text-[#D4A574]">
                {evalResult.orthogonalStatus.budgetState}
              </div>
            </div>
            <div className="border border-[var(--rule)] bg-[#020408] p-2.5">
              <div className="font-mono-tabular text-[10px] text-[#9A927B]">THERMAL &amp; FAULT</div>
              <div className="font-mono-tabular mt-0.5 font-semibold text-[#F4EFE3]">
                {evalResult.orthogonalStatus.thermalState} · {evalResult.orthogonalStatus.operationalFault}
              </div>
            </div>
            <div className="border border-[var(--rule)] bg-[#020408] p-2.5">
              <div className="font-mono-tabular text-[10px] text-[#9A927B]">K7 CONTENDERS</div>
              <div className="font-mono-tabular mt-0.5 font-semibold text-[#7BA098]">
                {evalResult.winnerContenderId
                  ? `1 Winner (${evalResult.blockedContenders.length} Blocked)`
                  : `0 Winners (${evalResult.blockedContenders.length} Halted)`}
              </div>
            </div>
          </div>

          {/* Sequential K1..K7 Table */}
          <div className="space-y-1.5">
            {evalResult.gates.map((g) => (
              <div
                key={g.gate}
                className="flex flex-wrap items-center justify-between gap-2 border border-[var(--rule)] bg-[#020408] px-3 py-2 text-xs"
              >
                <div className="flex items-center gap-2 font-mono-tabular">
                  {g.passed ? (
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#7BA098] shrink-0" aria-hidden="true" />
                  ) : (
                    <Lock className="h-3.5 w-3.5 text-[#C38787] shrink-0" aria-hidden="true" />
                  )}
                  <span className="font-semibold text-[#C9A962]">{g.gate}</span>
                  <span className="text-[#F4EFE3]">{g.label}</span>
                </div>
                <span
                  className={`font-mono-tabular text-[11px] ${
                    g.passed ? 'text-[#7BA098]' : 'text-[#C38787]'
                  }`}
                >
                  {g.reasonCode}
                </span>
              </div>
            ))}
          </div>

          {/* Crash Recovery Reconciler */}
          <div className="border border-[var(--rule)] bg-[#020408] p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono-tabular text-xs font-semibold text-[#C9A962]">
                Crash &amp; Interruption Reconciler (Zero Duplicate Dispatch)
              </span>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setCrashPhase('PRE_EFFECT')}
                  className={`border px-2.5 py-1 font-mono-tabular text-[11px] ${
                    crashPhase === 'PRE_EFFECT'
                      ? 'border-[#C9A962] bg-[#0F1626] text-[#C9A962]'
                      : 'border-[var(--rule)] text-[#9A927B]'
                  }`}
                >
                  PRE_EFFECT Crash
                </button>
                <button
                  type="button"
                  onClick={() => setCrashPhase('POST_EFFECT')}
                  className={`border px-2.5 py-1 font-mono-tabular text-[11px] ${
                    crashPhase === 'POST_EFFECT'
                      ? 'border-[#C9A962] bg-[#0F1626] text-[#C9A962]'
                      : 'border-[var(--rule)] text-[#9A927B]'
                  }`}
                >
                  POST_EFFECT Crash
                </button>
                <label className="flex cursor-pointer items-center gap-1.5 text-[11px] text-[#C8BFA7]">
                  <input
                    type="checkbox"
                    checked={crashMismatch}
                    onChange={(e) => setCrashMismatch(e.target.checked)}
                    className="accent-[#C9A962]"
                  />
                  Hash Mismatch
                </label>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 font-mono-tabular text-xs">
              <span
                className={`break-words ${
                  crashResult.recoveryVerdict === 'VERIFIED'
                    ? 'text-[#7BA098]'
                    : crashResult.recoveryVerdict === 'UNKNOWN'
                      ? 'text-[#D4A574]'
                      : 'text-[#C38787]'
                }`}
              >
                Verdict: {crashResult.recoveryVerdict} · autoRetryAllowed={String(crashResult.autoRetryAllowed)} · duplicateDispatches={crashResult.duplicateDispatches}
              </span>
            </div>
            <p className="break-all text-xs text-[#C8BFA7]">{crashResult.detail}</p>
          </div>
        </div>
      </section>

      {/* Horological 5 Nested Clockwork Movements & 5-Rail RLVR Gate */}
      <section aria-label="Horological 5 Nested Movements and 5-Rail RLVR" className="grid gap-6 lg:grid-cols-12">
        <div className="min-w-0 border border-[var(--rule)] bg-[#070C18] p-5 lg:col-span-7 space-y-4">
          <div className="flex items-center gap-2 border-b border-[var(--rule)] pb-3">
            <Activity className="h-4 w-4 text-[#C9A962]" aria-hidden="true" />
            <h2 className="text-base font-semibold text-[#F4EFE3]">
              Horological 5 Nested Movements (L1 Cognitive → L5 Regeneration)
            </h2>
          </div>

          <div className="space-y-2.5">
            {HOROLOGICAL_MOVEMENTS.map((mv) => (
              <div
                key={mv.id}
                className="border border-[var(--rule)] bg-[#020408] p-3.5 text-xs space-y-1"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono-tabular font-semibold text-[#C9A962]">
                    {mv.title}
                  </span>
                  <span className="font-mono-tabular text-[11px] text-[#7BA098]">
                    {mv.cadence}
                  </span>
                </div>
                <p className="font-mono-tabular text-[11px] text-[#F4EFE3]">{mv.contract}</p>
                <p className="text-[11px] text-[#9A927B]">{mv.failSafe}</p>
              </div>
            ))}
          </div>
        </div>

        {/* 5-Rail Self-Consistency & Binary RLVR */}
        <div className="min-w-0 border border-[var(--rule)] bg-[#070C18] p-5 lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between border-b border-[var(--rule)] pb-3">
            <div className="flex items-center gap-2">
              <Cpu className="h-4 w-4 text-[#C9A962]" aria-hidden="true" />
              <h2 className="text-base font-semibold text-[#F4EFE3]">
                5-Rail Self-Consistency &amp; RLVR Gate
              </h2>
            </div>
            <span
              className={`font-mono-tabular text-xs font-semibold ${
                fiveRail.rlvrBinaryGate === 1 ? 'text-[#7BA098]' : 'text-[#D4A574]'
              }`}
            >
              R_v = {fiveRail.rlvrBinaryGate} ({fiveRail.passedCount}/5)
            </span>
          </div>

          <p className="text-xs leading-relaxed text-[#C8BFA7]">
            Conjunction gate <code className="font-mono-tabular text-[#F4EFE3]">G_A ∧ G_F ∧ G_C ∧ G_E ∧ G_S</code> refuses model promotion unless all 5 rails pass cleanly on empirical zero-regression runtime state.
          </p>

          <div className="space-y-2 text-xs">
            {[
              { label: '01 · Ontological Rail (ZANN_ZERO)', ok: fiveRail.ontological },
              { label: '02 · Constitutional Rail (Ihsān >= 0.95 & Gini <= 0.35)', ok: fiveRail.constitutional },
              { label: '03 · Structural Rail (WAL Hash Continuity)', ok: fiveRail.structural },
              { label: '04 · Empirical Rail (Zero Regressions + Verified Proof)', ok: fiveRail.empirical },
              { label: '05 · Temporal Rail (Chronological Provenance)', ok: fiveRail.temporal },
            ].map((rail) => (
              <div
                key={rail.label}
                className="flex items-center justify-between border border-[var(--rule)] bg-[#020408] px-3 py-2"
              >
                <span className="text-[#F4EFE3]">{rail.label}</span>
                <span
                  className={`inline-flex items-center gap-1 font-mono-tabular font-semibold ${
                    rail.ok ? 'text-[#7BA098]' : 'text-[#D4A574]'
                  }`}
                >
                  {rail.ok ? (
                    <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  {rail.ok ? 'PASS' : 'OPEN'}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Complete 10-Phase / 30-Station RASL Atlas */}
      <section aria-label="RASL 10-Phase 30-Station Synthesis Atlas" className="border border-[var(--rule)] bg-[#070C18] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--rule)] pb-3">
          <h2 className="font-display text-xl font-semibold text-[#F4EFE3]">
            RASL 10-Phase · 30-Station Synthesis Map
          </h2>
          <span className="font-mono-tabular text-xs text-[#9A927B]">
            Proof-Bound Recursive Agentic Synthesis Lifecycle
          </span>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {RASL_TEN_PHASES.map((p) => (
            <div
              key={p.phase}
              className="border border-[var(--rule)] bg-[#020408] p-3 text-xs space-y-2"
            >
              <div className="flex items-center justify-between font-mono-tabular">
                <span className="font-semibold text-[#C9A962]">{p.phase}</span>
                <span className="text-[11px] text-[#7BA098]">{p.loop}</span>
              </div>
              <ul className="space-y-1 font-mono-tabular text-[11px] text-[#D8D0BE]">
                {p.stations.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
              <div className="border-t border-[var(--rule)] pt-1.5 font-mono-tabular text-[10px] text-[#9A927B]">
                Gate: {p.invariant}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
