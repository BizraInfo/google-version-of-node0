import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  buildEpistemicPulseSeries,
  interpolatePulseSeries,
  type EpistemicPulsePoint,
  type EpistemicStabilitySummary,
} from '../engine/epistemicPulse';
import type { AccmWorldModel, ReceiptEntry } from '../types/bizra';

interface EpistemicStabilityPulseProps {
  model: AccmWorldModel;
  receipts: ReceiptEntry[];
}

type ProjectionMode = 'CONVERGE' | 'HOLD' | 'STRESS_DRIFT';

const PROJECTION_OPTIONS: { id: ProjectionMode; label: string }[] = [
  { id: 'CONVERGE', label: 'Converge Path' },
  { id: 'HOLD', label: 'Hold State' },
  { id: 'STRESS_DRIFT', label: 'Stress Drift' },
];

const TRANSITION_DURATION_MS = 520;

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{
    name?: string;
    value?: number;
    color?: string;
    payload?: EpistemicPulsePoint;
  }>;
  label?: string;
}

const PulseTooltip: React.FC<CustomTooltipProps> = ({
  active,
  payload,
  label,
}) => {
  if (!active || !payload || payload.length === 0) return null;
  const pt = payload[0]?.payload;
  if (!pt) return null;

  return (
    <div className="border border-[var(--rule)] bg-[#020408] px-3.5 py-2.5 text-xs shadow-xl">
      <div className="flex items-center justify-between gap-4 border-b border-[var(--rule)] pb-1.5">
        <span className="font-mono-tabular font-semibold text-[#F4EFE3]">
          {label}
        </span>
        <span className="font-mono-tabular text-[11px] text-[#AD914F]">
          {pt.phase}
        </span>
      </div>
      <div className="mt-2 space-y-1 font-mono-tabular">
        <div className="flex justify-between gap-5">
          <span className="text-[#C8BFA7]">Epistemic Stability</span>
          <span className="font-semibold text-[#C9A962]">
            {pt.stabilityPct.toFixed(1)}%
          </span>
        </div>
        <div className="flex justify-between gap-5">
          <span className="text-[#C8BFA7]">Target Floor</span>
          <span className="font-semibold text-[#7BA098]">
            {pt.targetStabilityPct.toFixed(1)}%
          </span>
        </div>
        <div className="flex justify-between gap-5">
          <span className="text-[#C8BFA7]">Drift Delta</span>
          <span className="font-semibold text-[#C38787]">
            {pt.driftPct > 0 ? `+${pt.driftPct.toFixed(1)}` : pt.driftPct.toFixed(1)}%
          </span>
        </div>
        <div className="flex justify-between gap-5">
          <span className="text-[#C8BFA7]">Zann Risk (A+U)</span>
          <span className="font-semibold text-[#D4A574]">
            {pt.zannRiskPct.toFixed(1)}%
          </span>
        </div>
      </div>
    </div>
  );
};

export const EpistemicStabilityPulse: React.FC<
  EpistemicStabilityPulseProps
> = ({ model, receipts }) => {
  const [projectionMode, setProjectionMode] =
    useState<ProjectionMode>('CONVERGE');

  const targetSummary = useMemo(
    () =>
      buildEpistemicPulseSeries({
        model,
        receipts,
        projectionMode,
      }),
    [model, receipts, projectionMode]
  );

  const [displaySummary, setDisplaySummary] =
    useState<EpistemicStabilitySummary>(targetSummary);
  const currentRenderedRef = useRef<EpistemicStabilitySummary>(targetSummary);
  const rafRef = useRef<number | null>(null);
  const isFirstRenderRef = useRef(true);

  useEffect(() => {
    currentRenderedRef.current = displaySummary;
  }, [displaySummary]);

  useEffect(() => {
    if (isFirstRenderRef.current) {
      isFirstRenderRef.current = false;
      currentRenderedRef.current = targetSummary;
      setDisplaySummary(targetSummary);
      return;
    }

    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      currentRenderedRef.current = targetSummary;
      setDisplaySummary(targetSummary);
      return;
    }

    const fromSnapshot = currentRenderedRef.current;
    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / TRANSITION_DURATION_MS);
      const interpolated = interpolatePulseSeries(
        fromSnapshot,
        targetSummary,
        progress
      );
      currentRenderedRef.current = interpolated;
      setDisplaySummary(interpolated);

      if (progress < 1) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        rafRef.current = null;
      }
    };

    rafRef.current = requestAnimationFrame(tick);

    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [targetSummary]);

  return (
    <section
      aria-label="ACCM Epistemic Stability and Drift Pulse Graph"
      className="border border-[var(--rule)] bg-[#070C18] p-6 space-y-6"
    >
      {/* Header & Projection Controls */}
      <div className="flex flex-col justify-between gap-4 border-b border-[var(--rule)] pb-5 lg:flex-row lg:items-end">
        <div>
          <p className="font-mono-tabular text-xs text-[#AD914F]">
            ACCM Epistemic Telemetry · V/D/A/U Distribution vs. Constitutional Floor
          </p>
          <h2 className="font-display mt-1 text-2xl font-semibold text-[#F4EFE3] sm:text-3xl">
            Epistemic Stability &amp; Drift Pulse
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-[#C8BFA7]">
            Smoothly interpolates drift between{' '}
            <span className="font-mono-tabular text-[#F4EFE3]">
              AccmWorldModel.epistemicBeliefs
            </span>{' '}
            and the {displaySummary.targetPct.toFixed(0)}% Ihsān target floor across
            committed receipts and forward closed-loop projections.
          </p>
        </div>

        <div
          role="group"
          aria-label="Stability projection horizon"
          className="flex shrink-0 flex-wrap items-center gap-1 border border-[var(--rule)] bg-[#020408] p-1 sm:flex-nowrap"
        >
          {PROJECTION_OPTIONS.map((opt) => {
            const active = projectionMode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setProjectionMode(opt.id)}
                className={`px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-[#0F1626] text-[#C9A962]'
                    : 'text-[#9A927B] hover:text-[#F4EFE3]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 4-Column Drift Readout Strip */}
      <div className="grid grid-cols-2 border border-[var(--rule)] bg-[#020408] lg:grid-cols-4">
        <div className="border-b border-r border-[var(--rule)] p-4 lg:border-b-0">
          <p className="text-xs text-[#9A927B]">Current Stability</p>
          <p className="font-mono-tabular mt-1 text-xl font-semibold text-[#C9A962]">
            {displaySummary.stabilityPct.toFixed(1)}%
          </p>
          <p className="font-mono-tabular mt-1 text-xs text-[#C8BFA7]">
            V:{model.epistemicBeliefs.V} · D:{model.epistemicBeliefs.D} · A:
            {model.epistemicBeliefs.A} · U:{model.epistemicBeliefs.U}
          </p>
        </div>

        <div className="border-b border-[var(--rule)] p-4 lg:border-b-0 lg:border-r">
          <p className="text-xs text-[#9A927B]">Target Stability Floor</p>
          <p className="font-mono-tabular mt-1 text-xl font-semibold text-[#7BA098]">
            {displaySummary.targetPct.toFixed(1)}%
          </p>
          <p className="mt-1 text-xs text-[#C8BFA7]">
            Ihsān ≥ 0.95 &amp; ZANN_ZERO
          </p>
        </div>

        <div className="border-r border-[var(--rule)] p-4">
          <p className="text-xs text-[#9A927B]">Stability Drift Gap</p>
          <p
            className={`font-mono-tabular mt-1 text-xl font-semibold ${
              displaySummary.driftPct <= 0 ? 'text-[#7BA098]' : 'text-[#C38787]'
            }`}
          >
            {displaySummary.driftPct.toFixed(1)}%
          </p>
          <p className="mt-1 text-xs text-[#C8BFA7]">
            Target minus observed stability
          </p>
        </div>

        <div className="p-4">
          <p className="text-xs text-[#9A927B]">Regime Verdict</p>
          <p
            className={`font-mono-tabular mt-1 text-lg font-semibold ${
              displaySummary.status === 'CONVERGED'
                ? 'text-[#7BA098]'
                : displaySummary.status === 'DRIFT_ALERT'
                  ? 'text-[#C38787]'
                  : 'text-[#D4A574]'
            }`}
          >
            {displaySummary.status}
          </p>
          <p className="font-mono-tabular mt-1 text-xs text-[#C8BFA7]">
            {displaySummary.zannExposureCount} Assumed/Unknown claims open
          </p>
        </div>
      </div>

      {/* Recharts Pulse Visualization */}
      <div className="border border-[var(--rule)] bg-[#020408] p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-4 text-xs">
          <div className="flex flex-wrap items-center gap-5">
            <span className="inline-flex items-center gap-2 text-[#C8BFA7]">
              <span className="inline-block h-0.5 w-4 bg-[#C9A962]" aria-hidden="true" />
              Epistemic Stability (%)
            </span>
            <span className="inline-flex items-center gap-2 text-[#C8BFA7]">
              <span className="inline-block h-0.5 w-4 bg-[#7BA098]" aria-hidden="true" />
              Target Floor ({displaySummary.targetPct.toFixed(0)}%)
            </span>
            <span className="inline-flex items-center gap-2 text-[#C8BFA7]">
              <span className="inline-block h-0.5 w-4 bg-[#C38787]" aria-hidden="true" />
              Drift Delta (%)
            </span>
            <span className="inline-flex items-center gap-2 text-[#C8BFA7]">
              <span className="inline-block h-0.5 w-4 bg-[#D4A574]" aria-hidden="true" />
              Zann Exposure (A+U %)
            </span>
          </div>
          <span className="font-mono-tabular text-[11px] text-[#9A927B]">
            {displaySummary.series.length} observations · Smooth cubic-out interpolation
          </span>
        </div>

        <div className="h-[270px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart
              data={displaySummary.series}
              margin={{ top: 12, right: 32, left: -8, bottom: 4 }}
            >
              <defs>
                <linearGradient id="stabilityFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#C9A962" stopOpacity={0.28} />
                  <stop offset="95%" stopColor="#C9A962" stopOpacity={0.01} />
                </linearGradient>
              </defs>

              <CartesianGrid
                stroke="rgba(244, 239, 227, 0.08)"
                strokeDasharray="3 3"
                vertical={false}
              />

              <XAxis
                dataKey="step"
                stroke="#9A927B"
                tick={{ fill: '#9A927B', fontSize: 11, fontFamily: 'IBM Plex Mono, monospace' }}
                axisLine={{ stroke: 'rgba(244, 239, 227, 0.14)' }}
                tickLine={false}
              />

              <YAxis
                domain={[0, 100]}
                unit="%"
                stroke="#9A927B"
                tick={{ fill: '#9A927B', fontSize: 11, fontFamily: 'IBM Plex Mono, monospace' }}
                axisLine={false}
                tickLine={false}
              />

              <Tooltip content={<PulseTooltip />} />

              <ReferenceLine
                y={displaySummary.targetPct}
                stroke="#7BA098"
                strokeDasharray="5 4"
                strokeWidth={1.5}
              />

              <Area
                type="monotone"
                dataKey="stabilityPct"
                name="Epistemic Stability"
                stroke="#C9A962"
                strokeWidth={2.2}
                fillOpacity={1}
                fill="url(#stabilityFill)"
                isAnimationActive={true}
                animationDuration={420}
                animationEasing="ease-out"
              />

              <Line
                type="monotone"
                dataKey="driftPct"
                name="Drift Delta"
                stroke="#C38787"
                strokeWidth={2}
                dot={{ r: 3, fill: '#C38787', strokeWidth: 0 }}
                activeDot={{ r: 5 }}
                isAnimationActive={true}
                animationDuration={420}
                animationEasing="ease-out"
              />

              <Line
                type="monotone"
                dataKey="zannRiskPct"
                name="Zann Exposure"
                stroke="#D4A574"
                strokeWidth={1.5}
                strokeDasharray="4 4"
                dot={false}
                isAnimationActive={true}
                animationDuration={420}
                animationEasing="ease-out"
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>
    </section>
  );
};
