import React, { useMemo, useState } from 'react';
import { GitBranch, Play, ShieldAlert, ShieldCheck, Zap } from 'lucide-react';
import {
  DEFAULT_INVOKE_MEMO,
  NODE0_HYPERGRAPH_EDGES,
  StateHashTable,
  extractMinimumProvableSpearpoint,
  inferHhmmState,
  invokeAutopoieticKernel,
  runDiffusionGotSnr,
} from '../engine/autopoieticKernel';
import type { InvokeResult, NodeTask } from '../types/bizra';

interface AutopoieticInvokePanelProps {
  tasks: NodeTask[];
  activeStation: string;
}

const PRESET_INTENTS = [
  {
    id: 'CUTOVER-118',
    label: 'Approve Cutover 60a8bd8f -> 8f619f7e',
    targetCommitOrRef: '8f619f7e',
    statement:
      'Atomically swap ~/.local/bin/dema symlink to staged 8f619f7e release and run isolated smoke verification.',
  },
  {
    id: 'TASK-075.26',
    label: 'Execute TASK-075.26 Status Brief (PROD-05/06)',
    targetCommitOrRef: '2026-10-02-dema-status-brief-mission-design.md',
    statement:
      'Execute source-cited Node0 status brief through live PAT, independent SAT, FATE lease, and crash/replay check.',
  },
  {
    id: 'MARATHON-3326',
    label: 'Stack DAY-MARATHON (fa2727fd..33261c72)',
    targetCommitOrRef: '33261c72',
    statement:
      'Rebase S3* SNR scorer, ACCM hysteresis, 173 review gates, and stand.js onto 8f619f7e and re-run G8.',
  },
];

export const AutopoieticInvokePanel: React.FC<AutopoieticInvokePanelProps> = ({
  tasks,
  activeStation,
}) => {
  const [memo] = useState<StateHashTable>(() => {
    const table = new StateHashTable();
    for (const [k, v] of (
      DEFAULT_INVOKE_MEMO as unknown as {
        table?: Map<string, { receiptHash: string; verdict: InvokeResult['verdict']; count: number }>;
      }
    ).table ?? []) {
      table.commit(k, v.receiptHash, v.verdict);
    }
    return table;
  });

  const [selectedIntentIdx, setSelectedIntentIdx] = useState(0);
  const [consentLeaseBound, setConsentLeaseBound] = useState(true);
  const [simulateOverclaim, setSimulateOverclaim] = useState(false);
  const [forceReplayTest, setForceReplayTest] = useState(false);
  const [invokeCount, setInvokeCount] = useState(0);
  const [lastResult, setLastResult] = useState<InvokeResult>(() =>
    invokeAutopoieticKernel({
      request: {
        intentId: PRESET_INTENTS[0].id,
        intentStatement: PRESET_INTENTS[0].statement,
        targetCommitOrRef: PRESET_INTENTS[0].targetCommitOrRef,
        consentLeaseBound: false,
      },
      tasks,
      memo: new StateHashTable(),
    })
  );

  const preset = PRESET_INTENTS[selectedIntentIdx];

  const hhmm = useMemo(
    () =>
      inferHhmmState({
        tasks,
        activeStation: activeStation as InvokeResult['hhmm']['microStation'],
      }),
    [tasks, activeStation]
  );

  const diffusion = useMemo(
    () =>
      runDiffusionGotSnr({
        edges: NODE0_HYPERGRAPH_EDGES,
        diffusionSteps: 4,
        simulateNoiseInjection: simulateOverclaim,
      }),
    [simulateOverclaim]
  );

  const spearpoint = useMemo(
    () => extractMinimumProvableSpearpoint(tasks),
    [tasks]
  );

  const handleRunInvoke = () => {
    const result = invokeAutopoieticKernel({
      request: {
        intentId: preset.id,
        intentStatement: preset.statement,
        targetCommitOrRef: preset.targetCommitOrRef,
        consentLeaseBound,
        simulateOverclaim,
        forceReplayTest,
      },
      tasks,
      memo,
    });
    setLastResult(result);
    setInvokeCount((c) => c + 1);
  };

  return (
    <section
      aria-label="Autopoietic invoke() Loop, HHMM, and Diffusion Graph-of-Thoughts SNR Amplifier"
      className="space-y-6 border border-[var(--rule)] bg-[#070C18] p-6"
    >
      <div className="flex flex-col justify-between gap-4 border-b border-[var(--rule)] pb-4 lg:flex-row lg:items-end">
        <div>
          <p className="font-mono-tabular text-xs text-[#AD914F]">
            AX Primordial Activation Protocol · Minimalist invoke() Loop · HHMM + GoT SNR
          </p>
          <h2 className="font-display mt-1 text-2xl font-semibold text-[#F4EFE3]">
            Autopoietic Kernel, Diffusion SNR & Process Spearpoint
          </h2>
        </div>

        <button
          type="button"
          onClick={handleRunInvoke}
          className="inline-flex items-center gap-2 border border-[#AD914F] bg-[#C9A962] px-4 py-2 text-xs font-semibold text-[#020408] whitespace-nowrap shrink-0 hover:bg-[#F4EFE3]"
        >
          <Play className="h-3.5 w-3.5" aria-hidden="true" />
          Execute invoke() Cycle
        </button>
      </div>

      {/* 3-Column Telemetry Strip: HHMM Regime | Diffusion GoT SNR | Minimum Provable Spearpoint */}
      <div className="grid gap-4 lg:grid-cols-3">
        {/* HHMM + ACCM Hysteresis */}
        <div className="border border-[var(--rule)] bg-[#020408] p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="font-mono-tabular text-xs text-[#C9A962]">
              HHMM Macro Regime
            </span>
            <span className="font-mono-tabular text-xs text-[#7BA098]">
              Quorum {hhmm.quorumVotes}/{hhmm.quorumRequired}
            </span>
          </div>
          <p className="font-mono-tabular text-sm font-semibold text-[#F4EFE3]">
            {hhmm.macroState}
          </p>
          <div className="space-y-1 text-xs text-[#C8BFA7]">
            {Object.entries(hhmm.macroProbabilities).map(([state, prob]) => (
              <div key={state} className="flex justify-between font-mono-tabular">
                <span className={state === hhmm.macroState ? 'text-[#C9A962]' : 'text-[#9A927B]'}>
                  {state}
                </span>
                <span>{(prob * 100).toFixed(0)}%</span>
              </div>
            ))}
          </div>
        </div>

        {/* Diffusion-Guided Graph-of-Thoughts SNR Trajectory */}
        <div className="border border-[var(--rule)] bg-[#020408] p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="font-mono-tabular text-xs text-[#C9A962]">
              Diffusion GoT SNR Trajectory
            </span>
            <span
              className={`font-mono-tabular text-xs font-semibold ${
                diffusion.s3VetoTriggered ? 'text-[#C38787]' : 'text-[#7BA098]'
              }`}
            >
              {(diffusion.finalSnrRatio * 100).toFixed(1)}% · {diffusion.finalSnrDb} dB
            </span>
          </div>
          <div className="space-y-1.5 text-xs">
            {diffusion.steps.map((s) => (
              <div
                key={s.step}
                className="flex items-center justify-between border-b border-[var(--rule)]/60 pb-1 font-mono-tabular"
              >
                <span className="text-[#9A927B]">Step t={s.step}</span>
                <span className="text-[#C8BFA7]">
                  {s.retainedEdges} kept / {s.prunedNoiseEdges} pruned
                </span>
                <span className={s.snrRatio >= 0.85 ? 'text-[#7BA098]' : 'text-[#C38787]'}>
                  {(s.snrRatio * 100).toFixed(1)}%
                </span>
              </div>
            ))}
          </div>
          <p className="text-xs text-[#9A927B]">
            {diffusion.s3VetoTriggered
              ? 'S3* Veto Active: overclaim noise breached 85% signal floor.'
              : 'S3* Clean: denoised HyperGraph converged on verified causal path.'}
          </p>
        </div>

        {/* True Ultra-Micro Next Spearpoint Step */}
        <div className="border border-[var(--rule)] bg-[#020408] p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="font-mono-tabular text-xs text-[#C9A962]">
              Minimum Provable Spearpoint
            </span>
            <span className="font-mono-tabular text-xs text-[#7BA098]">
              SNR {(spearpoint.snrScore * 100).toFixed(1)}%
            </span>
          </div>
          <p className="text-sm font-semibold text-[#F4EFE3]">
            {spearpoint.title}
          </p>
          <p className="text-xs leading-relaxed text-[#C8BFA7]">
            {spearpoint.minimumProvableCase}
          </p>
          <p className="font-mono-tabular border border-[var(--rule)] bg-[#070C18] p-2 text-[11px] text-[#AD914F] break-all">
            {spearpoint.exactCommandOrAction}
          </p>
          <p className="font-mono-tabular text-[11px] text-[#9A927B]">
            Idempotency Key: {spearpoint.idempotencyKey}
          </p>
        </div>
      </div>

      {/* Interactive invoke() Self-Harness Controls & 5-Gate Trace */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-3 border border-[var(--rule)] bg-[#020408] p-5 lg:col-span-5">
          <div className="flex items-center gap-2 border-b border-[var(--rule)] pb-2.5">
            <Zap className="h-4 w-4 text-[#C9A962]" aria-hidden="true" />
            <h3 className="text-sm font-semibold text-[#F4EFE3]">
              invoke() Harness Inputs
            </h3>
          </div>

          <div>
            <label
              htmlFor="invoke-intent-select"
              className="block text-xs font-medium text-[#C8BFA7]"
            >
              Mission Intent Target
            </label>
            <select
              id="invoke-intent-select"
              value={selectedIntentIdx}
              onChange={(e) => setSelectedIntentIdx(Number(e.target.value))}
              className="mt-1 w-full border border-[var(--rule)] bg-[#070C18] px-3 py-2 text-xs text-[#F4EFE3]"
            >
              {PRESET_INTENTS.map((item, idx) => (
                <option key={item.id} value={idx}>
                  {item.id} · {item.label}
                </option>
              ))}
            </select>
          </div>

          <label className="flex cursor-pointer items-center justify-between border border-[var(--rule)] bg-[#070C18] px-3 py-2 text-xs text-[#F4EFE3]">
            <span>Self-Consent: Bind explicit revocable human lease</span>
            <input
              type="checkbox"
              checked={consentLeaseBound}
              onChange={(e) => setConsentLeaseBound(e.target.checked)}
              className="h-4 w-4 accent-[#C9A962]"
            />
          </label>

          <label className="flex cursor-pointer items-center justify-between border border-[var(--rule)] bg-[#070C18] px-3 py-2 text-xs text-[#C38787]">
            <span>Inject Epistemic Overclaim (triggers S3* + Zann veto)</span>
            <input
              type="checkbox"
              checked={simulateOverclaim}
              onChange={(e) => setSimulateOverclaim(e.target.checked)}
              className="h-4 w-4 accent-[#C38787]"
            />
          </label>

          <label className="flex cursor-pointer items-center justify-between border border-[var(--rule)] bg-[#070C18] px-3 py-2 text-xs text-[#C8BFA7]">
            <span>Simulate Crash/Replay Duplicate (O(1) Hash Memo Hit)</span>
            <input
              type="checkbox"
              checked={forceReplayTest}
              onChange={(e) => setForceReplayTest(e.target.checked)}
              className="h-4 w-4 accent-[#C9A962]"
            />
          </label>

          <div className="flex items-center justify-between border-t border-[var(--rule)] pt-2 text-xs text-[#9A927B]">
            <span className="font-mono-tabular">Invocations: {invokeCount}</span>
            <span className="font-mono-tabular text-[#C9A962]">
              Memo Slots: {memo.size()}
            </span>
          </div>
        </div>

        {/* 5-Phase Autopoietic Output */}
        <div className="space-y-4 border border-[var(--rule)] bg-[#020408] p-5 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--rule)] pb-3">
            <div className="flex items-center gap-2">
              {lastResult.verdict === 'PERMIT' ? (
                <ShieldCheck className="h-4 w-4 text-[#7BA098]" aria-hidden="true" />
              ) : (
                <ShieldAlert className="h-4 w-4 text-[#C38787]" aria-hidden="true" />
              )}
              <span className="font-mono-tabular text-sm font-semibold text-[#F4EFE3]">
                Verdict: {lastResult.verdict}
              </span>
            </div>

            <div className="flex items-center gap-3 font-mono-tabular text-xs">
              <span className={lastResult.cacheHit ? 'text-[#D4A574]' : 'text-[#7BA098]'}>
                {lastResult.cacheHit ? 'REPLAY_HIT (NOOP)' : 'FRESH_SLOT'}
              </span>
              <span className="text-[#C9A962]">
                Receipt: {lastResult.receiptHash}
              </span>
            </div>
          </div>

          <div className="space-y-2">
            {lastResult.checks.map((chk) => (
              <div
                key={chk.phase}
                className="flex flex-col justify-between gap-2 border border-[var(--rule)] bg-[#070C18] px-3.5 py-2.5 sm:flex-row sm:items-center"
              >
                <div className="flex items-center gap-2.5">
                  <GitBranch className="h-3.5 w-3.5 text-[#AD914F]" aria-hidden="true" />
                  <span className="font-mono-tabular text-xs font-semibold text-[#C9A962]">
                    {chk.phase}
                  </span>
                </div>
                <p className="flex-1 text-xs text-[#C8BFA7]">{chk.detail}</p>
                <span
                  className={`font-mono-tabular text-xs font-medium whitespace-nowrap ${
                    chk.passed ? 'text-[#7BA098]' : 'text-[#C38787]'
                  }`}
                >
                  {chk.passed ? 'PASS' : 'BLOCKED'}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
