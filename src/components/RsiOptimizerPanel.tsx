import React, { useMemo } from 'react';
import { ArrowRight, Sparkles } from 'lucide-react';
import {
  generateRsiOptimizationReport,
  selectNextOptimalTaskId,
} from '../engine/loopOrchestrator';
import type {
  AccmWorldModel,
  NodeTask,
  ReceiptEntry,
  RsiRecommendationPriority,
  RsiSequenceSlot,
} from '../types/bizra';

interface RsiOptimizerPanelProps {
  model: AccmWorldModel;
  tasks: NodeTask[];
  receipts: ReceiptEntry[];
  selectedTaskId: string;
  onSelectTask: (taskId: string) => void;
}

function getPriorityColor(priority: RsiRecommendationPriority): string {
  switch (priority) {
    case 'CRITICAL':
      return 'text-[#C38787]';
    case 'HIGH':
      return 'text-[#D4A574]';
    case 'MEDIUM':
      return 'text-[#C9A962]';
    case 'LOW':
      return 'text-[#7BA098]';
  }
}

function getReadinessColor(readiness: RsiSequenceSlot['readiness']): string {
  switch (readiness) {
    case 'READY':
      return 'text-[#7BA098]';
    case 'NEEDS_EVIDENCE':
      return 'text-[#D4A574]';
    case 'BLOCKED':
      return 'text-[#C38787]';
    case 'VERIFIED':
      return 'text-[#AD914F]';
  }
}

export const RsiOptimizerPanel: React.FC<RsiOptimizerPanelProps> = ({
  model,
  tasks,
  receipts,
  selectedTaskId,
  onSelectTask,
}) => {
  const report = useMemo(
    () => generateRsiOptimizationReport({ model, tasks, receipts }),
    [model, tasks, receipts]
  );

  const optimalTaskId = selectNextOptimalTaskId(report);
  const optimalSlot = report.recommendedSequence.find(
    (s) => s.taskId === optimalTaskId
  );

  return (
    <section
      aria-label="RSI Recursive Self-Improvement Optimization Engine"
      className="border border-[var(--rule)] bg-[#070C18] p-6 space-y-6"
    >
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-[var(--rule)] pb-5 lg:flex-row lg:items-end">
        <div>
          <p className="font-mono-tabular text-xs text-[#AD914F]">
            Recursive Self-Improvement (RSI) · Past Receipt &amp; Epistemic Feedback
          </p>
          <h2 className="font-display mt-1 text-2xl font-semibold text-[#F4EFE3]">
            Next-Iteration NodeTask Sequence &amp; Evidence Optimizer
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-[#C8BFA7]">
            Evaluates committed FATE receipts, blocked stations, regression flags, and{' '}
            <span className="font-mono-tabular text-[#F4EFE3]">V/D/A/U</span> epistemic
            entropy to reorder the next{' '}
            <span className="font-mono-tabular text-[#F4EFE3]">NodeTask</span> pass
            deterministically.
          </p>
        </div>

        {optimalSlot && (
          <button
            type="button"
            onClick={() => onSelectTask(optimalSlot.taskId)}
            disabled={selectedTaskId === optimalSlot.taskId}
            className={`inline-flex items-center gap-2 border px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
              selectedTaskId === optimalSlot.taskId
                ? 'border-[var(--rule)] bg-[#020408] text-[#7BA098]'
                : 'border-[#AD914F] bg-[#C9A962] text-[#020408] hover:bg-[#F4EFE3]'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            {selectedTaskId === optimalSlot.taskId
              ? `Optimal Target Active (${optimalSlot.taskCode})`
              : `Focus Top RSI Target (${optimalSlot.taskCode})`}
          </button>
        )}
      </div>

      {/* 4-Column Evidence Quality Readout */}
      <div className="grid grid-cols-2 border border-[var(--rule)] bg-[#020408] lg:grid-cols-4">
        <div className="border-b border-r border-[var(--rule)] p-4 lg:border-b-0">
          <p className="text-xs text-[#9A927B]">Evidence Quality Index</p>
          <p className="font-mono-tabular mt-1 text-xl font-semibold text-[#C9A962]">
            {report.evidenceQualityIndex.toFixed(1)}%
          </p>
          <p className="font-mono-tabular mt-1 text-xs text-[#C8BFA7]">
            {report.receiptCount} receipts · {report.permitRatePct.toFixed(1)}% PERMIT
          </p>
        </div>

        <div className="border-b border-[var(--rule)] p-4 lg:border-b-0 lg:border-r">
          <p className="text-xs text-[#9A927B]">Epistemic Entropy</p>
          <p className="font-mono-tabular mt-1 text-xl font-semibold text-[#D4A574]">
            {report.epistemicEntropyScore.toFixed(3)}
          </p>
          <p className="mt-1 text-xs text-[#C8BFA7]">
            0.000 = full Verified (V) certainty
          </p>
        </div>

        <div className="border-r border-[var(--rule)] p-4">
          <p className="text-xs text-[#9A927B]">Dominant Bottleneck</p>
          <p className="font-mono-tabular mt-1 text-xl font-semibold text-[#C38787]">
            {report.dominantBottleneckStation}
          </p>
          <p className="font-mono-tabular mt-1 text-xs text-[#C8BFA7]">
            Mean receipt Ihsān {report.meanReceiptIhsan.toFixed(3)}
          </p>
        </div>

        <div className="p-4">
          <p className="text-xs text-[#9A927B]">Consistency Trend</p>
          <p
            className={`font-mono-tabular mt-1 text-xl font-semibold ${
              report.selfConsistencyTrend === 'IMPROVING'
                ? 'text-[#7BA098]'
                : report.selfConsistencyTrend === 'DEGRADING'
                  ? 'text-[#C38787]'
                  : 'text-[#F4EFE3]'
            }`}
          >
            {report.selfConsistencyTrend}
          </p>
          <p className="font-mono-tabular mt-1 text-xs text-[#C8BFA7]">
            Evaluated at Loop Pass #{report.analyzedAtIteration}
          </p>
        </div>
      </div>

      {/* 8-Dimensional Verified-Reward Episode (bizra.verified_reward_episode.v1) */}
      {report.verifiedRewardEpisode && (
        <div className="border border-[var(--rule)] bg-[#020408] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--rule)] pb-2.5 font-mono-tabular text-[11px]">
            <span className="text-[#C9A962] font-semibold">
              {report.verifiedRewardEpisode.schema} · {report.verifiedRewardEpisode.episode_id}
            </span>
            <div className="flex flex-wrap items-center gap-3 text-[#C8BFA7]">
              <span>
                calibration:{' '}
                <strong className="text-[#D4A574]">
                  {report.verifiedRewardEpisode.calibration}
                </strong>
              </span>
              <span>
                human_promotion_required:{' '}
                <strong className="text-[#7BA098]">
                  {String(report.verifiedRewardEpisode.human_promotion_required)}
                </strong>
              </span>
              <span>
                promotion_allowed:{' '}
                <strong className="text-[#C38787]">
                  {String(report.verifiedRewardEpisode.promotion_allowed)}
                </strong>
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-8">
            {Object.entries(report.verifiedRewardEpisode.dimensions).map(
              ([dimKey, dimVal]) => (
                <div
                  key={dimKey}
                  className="border border-[var(--rule)] bg-[#070C18] px-2.5 py-2"
                >
                  <div className="font-mono-tabular truncate text-[10px] uppercase text-[#9A927B]">
                    {dimKey.replace('_', ' ')}
                  </div>
                  <div className="font-mono-tabular mt-0.5 text-sm font-semibold text-[#F4EFE3]">
                    {dimVal.toFixed(2)}
                  </div>
                </div>
              )
            )}
          </div>
        </div>
      )}

      {/* Main Split: Optimized Sequence + Actionable Recommendations */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Recommended Execution Sequence */}
        <div className="border border-[var(--rule)] bg-[#020408] p-5 lg:col-span-5 space-y-3">
          <div className="flex items-center justify-between border-b border-[var(--rule)] pb-2.5">
            <h3 className="text-sm font-semibold text-[#F4EFE3]">
              Recommended NodeTask Sequence
            </h3>
            <span className="font-mono-tabular text-[11px] text-[#9A927B]">
              {report.recommendedSequence.length} tasks ordered
            </span>
          </div>

          <div className="divide-y divide-[var(--rule)]">
            {report.recommendedSequence.map((slot) => {
              const isSelected = slot.taskId === selectedTaskId;
              return (
                <div
                  key={slot.taskId}
                  className={`py-3 first:pt-1 last:pb-1 ${
                    isSelected ? 'bg-[#0F1626]/60 px-2.5 -mx-2.5' : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono-tabular text-xs font-semibold text-[#C9A962]">
                        #{slot.order}
                      </span>
                      <span className="font-mono-tabular text-xs font-semibold text-[#F4EFE3] truncate">
                        {slot.taskCode}
                      </span>
                      <span className="font-mono-tabular text-[11px] text-[#9A927B]">
                        [{slot.currentEpistemicState}]
                      </span>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      <span className="font-mono-tabular text-[11px] text-[#C8BFA7]">
                        {(slot.evidenceScore * 100).toFixed(0)}% ev
                      </span>
                      <span
                        className={`font-mono-tabular text-[11px] font-semibold ${getReadinessColor(
                          slot.readiness
                        )}`}
                      >
                        {slot.readiness}
                      </span>
                    </div>
                  </div>

                  <p className="mt-1 text-xs leading-relaxed text-[#C8BFA7]">
                    {slot.reason}
                  </p>

                  {slot.readiness !== 'VERIFIED' && !isSelected && (
                    <button
                      type="button"
                      onClick={() => onSelectTask(slot.taskId)}
                      className="mt-1.5 inline-flex items-center gap-1 font-mono-tabular text-[11px] text-[#C9A962] hover:text-[#F4EFE3]"
                    >
                      Select as Mission Target
                      <ArrowRight className="h-3 w-3" aria-hidden="true" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Concrete Optimization Recommendations */}
        <div className="border border-[var(--rule)] bg-[#020408] p-5 lg:col-span-7 space-y-3">
          <div className="flex items-center justify-between border-b border-[var(--rule)] pb-2.5">
            <h3 className="text-sm font-semibold text-[#F4EFE3]">
              Evidence &amp; Policy Optimization Suggestions
            </h3>
            <span className="font-mono-tabular text-[11px] text-[#9A927B]">
              {report.recommendations.length} active findings
            </span>
          </div>

          <div className="space-y-3">
            {report.recommendations.map((rec) => {
              const isSelected = rec.targetTaskId === selectedTaskId;
              return (
                <div
                  key={rec.id}
                  className="border border-[var(--rule)] bg-[#070C18] p-4 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 font-mono-tabular text-[11px]">
                      <span className={`font-semibold ${getPriorityColor(rec.priority)}`}>
                        {rec.priority}
                      </span>
                      <span className="text-[#9A927B]">·</span>
                      <span className="text-[#F4EFE3]">{rec.targetTaskCode}</span>
                      <span className="text-[#9A927B]">·</span>
                      <span className="text-[#C9A962]">
                        {rec.recommendedAgent} @ {rec.recommendedStation}
                      </span>
                      <span className="text-[#9A927B]">·</span>
                      <span className="text-[#7BA098]">Rule: {rec.reflexRule}</span>
                    </div>

                    <span className="font-mono-tabular text-[11px] text-[#C8BFA7]">
                      +{rec.expectedStabilityGainPct.toFixed(1)}% stability ·{' '}
                      {(rec.confidence * 100).toFixed(0)}% conf
                    </span>
                  </div>

                  <h4 className="text-sm font-semibold text-[#F4EFE3]">
                    {rec.title}
                  </h4>

                  <p className="text-xs leading-relaxed text-[#C8BFA7]">
                    {rec.rationale}
                  </p>

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--rule)] pt-2.5">
                    <p className="text-xs text-[#F4EFE3]">
                      <span className="font-mono-tabular text-[#AD914F]">Next Action: </span>
                      {rec.suggestedAction}
                    </p>

                    {!isSelected && (
                      <button
                        type="button"
                        onClick={() => onSelectTask(rec.targetTaskId)}
                        className="border border-[var(--rule)] bg-[#0F1626] px-2.5 py-1 text-[11px] font-medium text-[#C9A962] whitespace-nowrap shrink-0 hover:border-[#C9A962]"
                      >
                        Target {rec.targetTaskCode}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
