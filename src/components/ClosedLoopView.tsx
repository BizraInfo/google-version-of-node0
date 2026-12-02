import React from 'react';
import { Play, RotateCcw, StepForward } from 'lucide-react';
import { AutopoieticInvokePanel } from './AutopoieticInvokePanel';
import { RsiOptimizerPanel } from './RsiOptimizerPanel';
import { LOOP_STATIONS } from '../engine/loopOrchestrator';
import { getEpistemicLabel } from '../engine/fateGate';
import type {
  AccmWorldModel,
  FateEvaluationResult,
  NodeTask,
  ReceiptEntry,
} from '../types/bizra';

interface ClosedLoopViewProps {
  model: AccmWorldModel;
  tasks: NodeTask[];
  receipts: ReceiptEntry[];
  gateResult: FateEvaluationResult;
  onSelectTask: (taskId: string) => void;
  onStepStation: () => void;
  onRunFullPass: () => void;
  onResetLoop: () => void;
}

export const ClosedLoopView: React.FC<ClosedLoopViewProps> = ({
  model,
  tasks,
  receipts,
  gateResult,
  onSelectTask,
  onStepStation,
  onRunFullPass,
  onResetLoop,
}) => {
  const selectedTask =
    tasks.find((t) => t.id === model.selectedTaskId) ?? tasks[0];
  const activeStation = LOOP_STATIONS[model.activeStationIndex];

  // Coordinates for 7 stations arranged around a clean circle (radius 126, center 180,180)
  const radius = 126;
  const cx = 180;
  const cy = 180;

  return (
    <div className="mx-auto max-w-[1280px] space-y-8 px-4 py-8 sm:px-8">
      {/* Header & Controls */}
      <div className="flex flex-col justify-between gap-4 border-b border-[var(--rule)] pb-6 lg:flex-row lg:items-end">
        <div>
          <p className="font-mono-tabular text-xs text-[#AD914F]">
            PD-UMSC & Recursive Self-Improvement Harness
          </p>
          <h1 className="font-display mt-1 text-3xl font-semibold text-[#F4EFE3]">
            7-Station Closed-Loop Deliberation
          </h1>
          <p className="mt-1 text-sm text-[#C8BFA7]">
            Every micro-step passes Perceive, Recall, Reason, Plan, FATE Gate,
            Act, and Remember with bounded iterations.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 min-w-0 max-w-full">
          <div className="flex w-full min-w-0 items-center gap-2 sm:w-auto sm:max-w-[420px]">
            <label
              htmlFor="loop-task-select"
              className="text-xs font-medium text-[#C8BFA7] whitespace-nowrap shrink-0"
            >
              Mission Target
            </label>
            <select
              id="loop-task-select"
              value={selectedTask.id}
              onChange={(e) => onSelectTask(e.target.value)}
              className="w-full min-w-0 truncate border border-[var(--rule)] bg-[#0F1626] px-3 py-2 text-xs text-[#F4EFE3]"
            >
              {tasks.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.code} · {t.title}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={onStepStation}
            className="inline-flex items-center gap-1.5 border border-[var(--rule)] bg-[#0F1626] px-3.5 py-2 text-xs font-medium text-[#F4EFE3] whitespace-nowrap shrink-0 hover:border-[#C9A962]"
          >
            <StepForward className="h-3.5 w-3.5" aria-hidden="true" />
            Step Station
          </button>

          <button
            type="button"
            onClick={onRunFullPass}
            className="inline-flex items-center gap-1.5 border border-[#AD914F] bg-[#C9A962] px-4 py-2 text-xs font-semibold text-[#020408] whitespace-nowrap shrink-0 hover:bg-[#F4EFE3]"
          >
            <Play className="h-3.5 w-3.5" aria-hidden="true" />
            Run Full Pass
          </button>

          <button
            type="button"
            onClick={onResetLoop}
            className="inline-flex items-center gap-1.5 border border-[var(--rule)] bg-[#070C18] px-3.5 py-2 text-xs font-medium text-[#C8BFA7] whitespace-nowrap shrink-0 hover:text-[#F4EFE3]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset
          </button>
        </div>
      </div>

      {/* Main Split: Orbital Diagram + ACCM State */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* SVG Orbital Loop */}
        <div className="min-w-0 flex flex-col items-center justify-center border border-[var(--rule)] bg-[#070C18] p-6 lg:col-span-5">
          <svg
            viewBox="0 0 360 360"
            className="h-auto w-full max-w-[360px]"
            role="img"
            aria-label="7-station closed-loop deliberation cycle"
          >
            <circle
              cx={cx}
              cy={cy}
              r={radius}
              fill="none"
              stroke="rgba(244, 239, 227, 0.16)"
              strokeDasharray="3 4"
            />
            <circle
              cx={cx}
              cy={cy}
              r={50}
              fill="#0F1626"
              stroke="#C9A962"
              strokeWidth="1.2"
            />
            <text
              x={cx}
              y={cy - 6}
              textAnchor="middle"
              fill="#F4EFE3"
              fontSize="11.5"
              fontFamily="IBM Plex Mono, monospace"
              fontWeight="600"
            >
              PASS {model.iteration}/{model.maxIterations}
            </text>
            <text
              x={cx}
              y={cy + 12}
              textAnchor="middle"
              fill="#C9A962"
              fontSize="9.5"
              fontFamily="IBM Plex Mono, monospace"
            >
              {activeStation.title}
            </text>

            {LOOP_STATIONS.map((st, idx) => {
              const angle = ((idx * 360) / LOOP_STATIONS.length - 90) * (Math.PI / 180);
              const x = cx + radius * Math.cos(angle);
              const y = cy + radius * Math.sin(angle);
              const trace = model.traces[idx];
              const isCurrent = idx === model.activeStationIndex;

              let strokeColor = 'rgba(244,239,227,0.28)';
              let fillColor = '#020408';
              if (trace?.status === 'PASSED') {
                strokeColor = '#7BA098';
                fillColor = '#0A1916';
              } else if (trace?.status === 'BLOCKED') {
                strokeColor = '#C38787';
                fillColor = '#210F12';
              }
              if (isCurrent) {
                strokeColor = '#C9A962';
              }

              const shortLabel =
                st.station === 'ACT'
                  ? 'Act'
                  : st.station === 'GATE_CHECK'
                    ? 'Gate'
                    : st.title;

              return (
                <g key={st.station} transform={`translate(${x}, ${y})`}>
                  <circle
                    r={30}
                    fill={fillColor}
                    stroke={strokeColor}
                    strokeWidth={isCurrent ? 2 : 1.2}
                  />
                  <text
                    y={-3}
                    textAnchor="middle"
                    fill="#F4EFE3"
                    fontSize="8.5"
                    fontFamily="IBM Plex Mono, monospace"
                    fontWeight="600"
                  >
                    {st.agent}
                  </text>
                  <text
                    y={10}
                    textAnchor="middle"
                    fill="#C8BFA7"
                    fontSize="7.5"
                    fontFamily="IBM Plex Mono, monospace"
                  >
                    {shortLabel}
                  </text>
                </g>
              );
            })}
          </svg>

          <div className="mt-4 flex flex-wrap justify-center gap-4 text-xs text-[#C8BFA7]">
            <span>Gold ring: Active station</span>
            <span aria-hidden="true">·</span>
            <span className="text-[#7BA098]">Sage: Passed</span>
            <span aria-hidden="true">·</span>
            <span className="text-[#C38787]">Rose: Blocked</span>
          </div>
        </div>

        {/* ACCM Cognitive State & Policy Calibration */}
        <div className="min-w-0 space-y-6 lg:col-span-7">
          <div className="border border-[var(--rule)] bg-[#070C18] p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--rule)] pb-3">
              <h2 className="text-base font-semibold text-[#F4EFE3]">
                ACCM World Model & Epistemic Calibration
              </h2>
              <span className="font-mono-tabular text-xs text-[#C9A962]">
                Last Reflex: {model.lastReflex} · Converged:{' '}
                {model.converged ? 'YES' : 'NO'}
              </span>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div className="border border-[var(--rule)] bg-[#020408] p-3">
                <p className="text-xs text-[#9A927B]">Verified (V)</p>
                <p className="font-mono-tabular mt-1 text-xl font-semibold text-[#7BA098]">
                  {model.epistemicBeliefs.V}
                </p>
              </div>
              <div className="border border-[var(--rule)] bg-[#020408] p-3">
                <p className="text-xs text-[#9A927B]">Derived (D)</p>
                <p className="font-mono-tabular mt-1 text-xl font-semibold text-[#F4EFE3]">
                  {model.epistemicBeliefs.D}
                </p>
              </div>
              <div className="border border-[var(--rule)] bg-[#020408] p-3">
                <p className="text-xs text-[#9A927B]">Assumed (A)</p>
                <p className="font-mono-tabular mt-1 text-xl font-semibold text-[#D4A574]">
                  {model.epistemicBeliefs.A}
                </p>
              </div>
              <div className="border border-[var(--rule)] bg-[#020408] p-3">
                <p className="text-xs text-[#9A927B]">Unknown (U)</p>
                <p className="font-mono-tabular mt-1 text-xl font-semibold text-[#C38787]">
                  {model.epistemicBeliefs.U}
                </p>
              </div>
            </div>

            <div className="mt-5 grid gap-4 border-t border-[var(--rule)] pt-4 text-xs sm:grid-cols-3">
              <div>
                <span className="text-[#9A927B]">Target Mission</span>
                <p className="mt-1 font-medium text-[#F4EFE3]">
                  {selectedTask.code} · {selectedTask.title}
                </p>
                <p className="font-mono-tabular mt-0.5 text-[#C8BFA7]">
                  Epistemic: {getEpistemicLabel(selectedTask.epistemicState)}
                </p>
              </div>
              <div>
                <span className="text-[#9A927B]">Self-Consistency Score</span>
                <p className="font-mono-tabular mt-1 text-sm font-semibold text-[#7BA098]">
                  {(model.policyCalibration.selfConsistencyScore * 100).toFixed(
                    1
                  )}
                  %
                </p>
                <p className="mt-0.5 text-[#C8BFA7]">
                  Floor: {(model.policyCalibration.ihsanFloor * 100).toFixed(0)}
                  % Ihsān
                </p>
              </div>
              <div>
                <span className="text-[#9A927B]">FATE Pre-Check Status</span>
                <p
                  className={`font-mono-tabular mt-1 text-sm font-semibold ${
                    gateResult.canCrossBoundary
                      ? 'text-[#7BA098]'
                      : 'text-[#C38787]'
                  }`}
                >
                  {gateResult.verdict}
                </p>
                <p className="mt-0.5 text-[#C8BFA7]">
                  ZANN_ZERO:{' '}
                  {model.policyCalibration.zannZeroEnforced
                    ? 'ENFORCED'
                    : 'DISABLED'}
                </p>
              </div>
            </div>
          </div>

          {/* Station Contract Trace Table */}
          <div className="border border-[var(--rule)] bg-[#070C18]">
            <div className="border-b border-[var(--rule)] px-5 py-3">
              <h2 className="text-sm font-semibold text-[#F4EFE3]">
                Stage-to-Stage Contract Trace
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#0F1626] text-[#C9A962]">
                  <tr>
                    <th className="px-4 py-2.5 font-medium">Station</th>
                    <th className="px-4 py-2.5 font-medium">Agent</th>
                    <th className="px-4 py-2.5 font-medium">Input Contract</th>
                    <th className="px-4 py-2.5 font-medium">Output Contract</th>
                    <th className="px-4 py-2.5 text-right font-medium">
                      State
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--rule)]">
                  {model.traces.map((trace, idx) => (
                    <tr
                      key={trace.station}
                      className={
                        idx === model.activeStationIndex
                          ? 'bg-[#0F1626]/70'
                          : 'hover:bg-[#0F1626]/40'
                      }
                    >
                      <td className="font-mono-tabular px-4 py-2.5 font-medium text-[#F4EFE3]">
                        {trace.station}
                      </td>
                      <td className="font-mono-tabular px-4 py-2.5 text-[#C9A962]">
                        {trace.agent}
                      </td>
                      <td className="px-4 py-2.5 text-[#C8BFA7]">
                        {trace.inputContract}
                      </td>
                      <td className="px-4 py-2.5 text-[#C8BFA7]">
                        {trace.outputContract}
                      </td>
                      <td
                        className={`font-mono-tabular px-4 py-2.5 text-right font-medium ${
                          trace.status === 'PASSED'
                            ? 'text-[#7BA098]'
                            : trace.status === 'BLOCKED'
                              ? 'text-[#C38787]'
                              : 'text-[#9A927B]'
                        }`}
                      >
                        {trace.status}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      <RsiOptimizerPanel
        model={model}
        tasks={tasks}
        receipts={receipts}
        selectedTaskId={selectedTask.id}
        onSelectTask={onSelectTask}
      />

      <AutopoieticInvokePanel tasks={tasks} activeStation={activeStation.station} />
    </div>
  );
};
