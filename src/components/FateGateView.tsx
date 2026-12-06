import React from 'react';
import { Download, RotateCcw, ShieldAlert, ShieldCheck } from 'lucide-react';
import { getEpistemicLabel } from '../engine/fateGate';
import type {
  EpistemicState,
  FateEvaluationInput,
  FateEvaluationResult,
  ReceiptEntry,
} from '../types/bizra';
import type { AppView } from './TopBar';
import { WorkbenchTabs } from './WorkbenchTabs';

interface FateGateViewProps {
  gateInput: FateEvaluationInput;
  gateResult: FateEvaluationResult;
  receipts: ReceiptEntry[];
  onUpdateGateInput: (patch: Partial<FateEvaluationInput>) => void;
  onCommitReceipt: () => void;
  onResetLedger: () => void;
  onNavigate?: (view: AppView) => void;
}

export const FateGateView: React.FC<FateGateViewProps> = ({
  gateInput,
  gateResult,
  receipts,
  onUpdateGateInput,
  onCommitReceipt,
  onResetLedger,
  onNavigate,
}) => {
  const handleExportJson = () => {
    const bundle = {
      exportedAt: new Date().toISOString(),
      gateInput,
      gateResult,
      receipts,
    };
    const blob = new Blob([JSON.stringify(bundle, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'bizra-node0-receipt-ledger.json';
    anchor.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto max-w-[1280px] space-y-8 px-4 py-8 sm:px-8">
      {onNavigate && <WorkbenchTabs activeView="gate" onNavigate={onNavigate} />}

      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-[var(--rule)] pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="font-mono-tabular text-xs text-[#AD914F]">
            Constitutional Membrane & Law of Assumption Evaluator
          </p>
          <h1 className="font-display mt-1 text-3xl font-semibold text-[#F4EFE3]">
            FATE Gate & Durable Receipt Ledger
          </h1>
          <p className="mt-1 text-sm text-[#C8BFA7]">
            No governed effect without authorization. Default state is
            BLOCKED_BY_UNCERTAINTY until evidence, consent, and quality floors
            bind.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-1.5 border border-[var(--rule)] bg-[#0F1626] px-3.5 py-2 text-xs font-medium text-[#F4EFE3] whitespace-nowrap shrink-0 hover:border-[#C9A962]"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Export Ledger JSON
          </button>
          <button
            type="button"
            onClick={onResetLedger}
            className="inline-flex items-center gap-1.5 border border-[var(--rule)] bg-[#070C18] px-3.5 py-2 text-xs font-medium text-[#C8BFA7] whitespace-nowrap shrink-0 hover:text-[#F4EFE3]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset Ledger
          </button>
        </div>
      </div>

      {/* Interactive Gate Evaluator Split */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Input Controls */}
        <div className="border border-[var(--rule)] bg-[#070C18] p-6 lg:col-span-6">
          <h2 className="border-b border-[var(--rule)] pb-3 text-base font-semibold text-[#F4EFE3]">
            Pre-Effect Invariant Inputs
          </h2>

          <div className="mt-4 space-y-3">
            <label className="flex cursor-pointer items-center justify-between border border-[var(--rule)] bg-[#020408] px-3.5 py-2.5 text-xs text-[#F4EFE3]">
              <span>CLAIM_MUST_BIND · Bound to current evidence</span>
              <input
                type="checkbox"
                checked={gateInput.claimBound}
                onChange={(e) =>
                  onUpdateGateInput({ claimBound: e.target.checked })
                }
                className="h-4 w-4 accent-[#C9A962]"
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between border border-[var(--rule)] bg-[#020408] px-3.5 py-2.5 text-xs text-[#F4EFE3]">
              <span>HUMAN_CONSENT · Explicit revocable approval</span>
              <input
                type="checkbox"
                checked={gateInput.consentGranted}
                onChange={(e) =>
                  onUpdateGateInput({ consentGranted: e.target.checked })
                }
                className="h-4 w-4 accent-[#C9A962]"
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between border border-[var(--rule)] bg-[#020408] px-3.5 py-2.5 text-xs text-[#F4EFE3]">
              <span>PRE_EFFECT_PROOF · Independent check & hash</span>
              <input
                type="checkbox"
                checked={gateInput.proofAttached}
                onChange={(e) =>
                  onUpdateGateInput({ proofAttached: e.target.checked })
                }
                className="h-4 w-4 accent-[#C9A962]"
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between border border-[var(--rule)] bg-[#020408] px-3.5 py-2.5 text-xs text-[#F4EFE3]">
              <span>ZANN_ZERO · Assumptions remain explicitly labeled</span>
              <input
                type="checkbox"
                checked={gateInput.zannZero}
                onChange={(e) =>
                  onUpdateGateInput({ zannZero: e.target.checked })
                }
                className="h-4 w-4 accent-[#C9A962]"
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between border border-[var(--rule)] bg-[#020408] px-3.5 py-2.5 text-xs text-[#F4EFE3]">
              <span>RIBA_ZERO · No interest-based extraction mechanics</span>
              <input
                type="checkbox"
                checked={gateInput.ribaZero}
                onChange={(e) =>
                  onUpdateGateInput({ ribaZero: e.target.checked })
                }
                className="h-4 w-4 accent-[#C9A962]"
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between border border-[var(--rule)] bg-[#020408] px-3.5 py-2.5 text-xs text-[#C38787]">
              <span>Simulate Harm Signal (Triggers Rule 04 STOP)</span>
              <input
                type="checkbox"
                checked={gateInput.harmDetected}
                onChange={(e) =>
                  onUpdateGateInput({ harmDetected: e.target.checked })
                }
                className="h-4 w-4 accent-[#C38787]"
              />
            </label>

            <div className="grid gap-4 pt-2 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="epistemic-select"
                  className="block text-xs font-medium text-[#C8BFA7]"
                >
                  Law of Assumption State
                </label>
                <select
                  id="epistemic-select"
                  value={gateInput.epistemicState}
                  onChange={(e) =>
                    onUpdateGateInput({
                      epistemicState: e.target.value as EpistemicState,
                    })
                  }
                  className="mt-1 w-full border border-[var(--rule)] bg-[#020408] px-3 py-2 text-xs text-[#F4EFE3]"
                >
                  <option value="V">V · VERIFIED (Observed)</option>
                  <option value="D">D · DERIVED (Reasoned)</option>
                  <option value="A">A · ASSUMED WITH IHSĀN</option>
                  <option value="U">U · UNKNOWN (Unresolved)</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="ihsan-slider"
                  className="flex justify-between text-xs font-medium text-[#C8BFA7]"
                >
                  <span>Ihsān Score (Floor 0.95)</span>
                  <span className="font-mono-tabular text-[#C9A962]">
                    {gateInput.ihsanScore.toFixed(2)}
                  </span>
                </label>
                <input
                  id="ihsan-slider"
                  type="range"
                  min={0.75}
                  max={1.0}
                  step={0.01}
                  value={gateInput.ihsanScore}
                  onChange={(e) =>
                    onUpdateGateInput({ ihsanScore: Number(e.target.value) })
                  }
                  className="mt-2.5 w-full accent-[#C9A962]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="gini-slider"
                className="flex justify-between text-xs font-medium text-[#C8BFA7]"
              >
                <span>Gini Distribution Index (Cap 0.35)</span>
                <span className="font-mono-tabular text-[#C9A962]">
                  {gateInput.giniScore.toFixed(2)}
                </span>
              </label>
              <input
                id="gini-slider"
                type="range"
                min={0.05}
                max={0.6}
                step={0.01}
                value={gateInput.giniScore}
                onChange={(e) =>
                  onUpdateGateInput({ giniScore: Number(e.target.value) })
                }
                className="mt-2 w-full accent-[#C9A962]"
              />
            </div>
          </div>
        </div>

        {/* Verdict Readout */}
        <div className="flex flex-col justify-between border border-[var(--rule)] bg-[#070C18] p-6 lg:col-span-6">
          <div className="space-y-5">
            <div className="flex items-start justify-between gap-4 border-b border-[var(--rule)] pb-4">
              <div>
                <p className="font-mono-tabular text-xs text-[#9A927B]">
                  Deterministic Gate Verdict
                </p>
                <h2
                  className={`font-mono-tabular mt-1 text-2xl font-semibold ${
                    gateResult.verdict === 'PERMIT'
                      ? 'text-[#7BA098]'
                      : 'text-[#C38787]'
                  }`}
                >
                  {gateResult.verdict}
                </h2>
              </div>
              {gateResult.canCrossBoundary ? (
                <ShieldCheck
                  className="h-7 w-7 text-[#7BA098]"
                  aria-hidden="true"
                />
              ) : (
                <ShieldAlert
                  className="h-7 w-7 text-[#C38787]"
                  aria-hidden="true"
                />
              )}
            </div>

            <p className="text-sm leading-relaxed text-[#F4EFE3]">
              {gateResult.reason}
            </p>

            <div className="grid grid-cols-2 gap-4 border border-[var(--rule)] bg-[#020408] p-4 text-xs">
              <div>
                <span className="text-[#9A927B]">Constitutional Reflex</span>
                <p className="font-mono-tabular mt-1 font-semibold text-[#C9A962]">
                  {gateResult.reflexRule}
                </p>
              </div>
              <div>
                <span className="text-[#9A927B]">Epistemic Classification</span>
                <p className="font-mono-tabular mt-1 font-semibold text-[#F4EFE3]">
                  {getEpistemicLabel(gateInput.epistemicState)}
                </p>
              </div>
            </div>

            {gateResult.failedInvariants.length > 0 && (
              <div className="border border-[#C38787]/50 bg-[#210F12] p-4">
                <p className="font-mono-tabular text-xs font-semibold text-[#C38787]">
                  Blocked Constraints ({gateResult.failedInvariants.length})
                </p>
                <ul className="font-mono-tabular mt-2 space-y-1 text-xs text-[#F4EFE3]">
                  {gateResult.failedInvariants.map((inv) => (
                    <li key={inv}>· {inv}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div className="mt-6 border-t border-[var(--rule)] pt-4">
            <button
              type="button"
              onClick={onCommitReceipt}
              className="w-full border border-[#AD914F] bg-[#C9A962] px-4 py-2.5 text-xs font-semibold text-[#020408] transition-colors hover:bg-[#F4EFE3]"
            >
              Commit Gate Decision to Receipt Ledger
            </button>
          </div>
        </div>
      </div>

      {/* Receipt Ledger Table */}
      <section className="border border-[var(--rule)] bg-[#070C18]">
        <div className="flex items-center justify-between border-b border-[var(--rule)] px-5 py-3.5">
          <h2 className="text-base font-semibold text-[#F4EFE3]">
            Chained Receipt Ledger
          </h2>
          <span className="font-mono-tabular text-xs text-[#9A927B]">
            {receipts.length} committed transitions
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#0F1626] text-[#C9A962]">
              <tr>
                <th className="px-4 py-3 font-medium">Seq</th>
                <th className="px-4 py-3 font-medium">Task</th>
                <th className="px-4 py-3 font-medium">Station</th>
                <th className="px-4 py-3 font-medium">Verdict</th>
                <th className="px-4 py-3 font-medium">Locality / Alg</th>
                <th className="px-4 py-3 text-right font-medium">Ihsān</th>
                <th className="px-4 py-3 font-medium">Prev Hash</th>
                <th className="px-4 py-3 font-medium">Receipt Hash</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--rule)]">
              {receipts.map((entry) => (
                <tr key={entry.id} className="h-11 hover:bg-[#0F1626]/40">
                  <td className="font-mono-tabular px-4 py-2 text-[#C9A962] whitespace-nowrap">
                    #{String(entry.sequence).padStart(4, '0')}
                  </td>
                  <td className="font-mono-tabular px-4 py-2 text-[#F4EFE3] whitespace-nowrap">
                    {entry.taskId}
                  </td>
                  <td className="font-mono-tabular px-4 py-2 text-[#C8BFA7] whitespace-nowrap">
                    {entry.station}
                  </td>
                  <td
                    className={`font-mono-tabular px-4 py-2 font-medium whitespace-nowrap ${
                      entry.verdict === 'PERMIT'
                        ? 'text-[#7BA098]'
                        : 'text-[#C38787]'
                    }`}
                  >
                    {entry.verdict}
                  </td>
                  <td className="font-mono-tabular px-4 py-2 text-[11px] text-[#C8BFA7] whitespace-nowrap">
                    {entry.evidenceLocality ?? 'LOCAL'} · {entry.sigAlg ?? 'ed25519-sim-v0.2'}
                  </td>
                  <td className="font-mono-tabular px-4 py-2 text-right text-[#F4EFE3] whitespace-nowrap">
                    {entry.ihsanScore.toFixed(2)}
                  </td>
                  <td
                    className="font-mono-tabular max-w-[140px] truncate px-4 py-2 text-[#9A927B]"
                    title={entry.prevHash}
                  >
                    {entry.prevHash}
                  </td>
                  <td
                    className="font-mono-tabular max-w-[160px] truncate px-4 py-2 text-[#C9A962]"
                    title={entry.receiptHash}
                  >
                    {entry.receiptHash}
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
