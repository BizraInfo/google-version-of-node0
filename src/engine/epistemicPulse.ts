import type {
  AccmWorldModel,
  EpistemicState,
  ReceiptEntry,
} from '../types/bizra.ts';

export interface EpistemicPulsePoint {
  step: string;
  phase: 'HISTORY' | 'LIVE' | 'PROJECTION';
  stabilityPct: number;
  targetStabilityPct: number;
  driftPct: number;
  zannRiskPct: number;
  ihsanPct: number;
}

export interface EpistemicStabilitySummary {
  stabilityPct: number;
  targetPct: number;
  driftPct: number;
  zannExposureCount: number;
  totalBeliefs: number;
  status: 'CONVERGED' | 'CONVERGING' | 'DRIFT_ALERT';
  series: EpistemicPulsePoint[];
}

const EPISTEMIC_WEIGHTS: Record<EpistemicState, number> = {
  V: 1.0,
  D: 0.72,
  A: 0.25,
  U: 0.0,
};

/**
 * Computes normalized epistemic stability percentage [0..100] from V/D/A/U distribution.
 */
export function computeStabilityPct(
  beliefs: Record<EpistemicState, number>
): {
  stabilityPct: number;
  zannRiskPct: number;
  zannExposureCount: number;
  totalBeliefs: number;
} {
  const totalBeliefs = Math.max(
    1,
    beliefs.V + beliefs.D + beliefs.A + beliefs.U
  );
  const weightedSum =
    beliefs.V * EPISTEMIC_WEIGHTS.V +
    beliefs.D * EPISTEMIC_WEIGHTS.D +
    beliefs.A * EPISTEMIC_WEIGHTS.A +
    beliefs.U * EPISTEMIC_WEIGHTS.U;

  const stabilityPct = Number(((weightedSum / totalBeliefs) * 100).toFixed(1));
  const zannExposureCount = beliefs.A + beliefs.U;
  const zannRiskPct = Number(((zannExposureCount / totalBeliefs) * 100).toFixed(1));

  return {
    stabilityPct,
    zannRiskPct,
    zannExposureCount,
    totalBeliefs,
  };
}

/**
 * Builds chronological pulse trajectory comparing current AccmWorldModel epistemic beliefs
 * against the constitutional target stability floor (policyCalibration.ihsanFloor * 100).
 */
export function buildEpistemicPulseSeries(params: {
  model: AccmWorldModel;
  receipts: ReceiptEntry[];
  projectionMode?: 'CONVERGE' | 'HOLD' | 'STRESS_DRIFT';
}): EpistemicStabilitySummary {
  const { model, receipts, projectionMode = 'CONVERGE' } = params;
  const targetPct = Number((model.policyCalibration.ihsanFloor * 100).toFixed(1));
  const currentMetrics = computeStabilityPct(model.epistemicBeliefs);
  const currentDrift = Number((targetPct - currentMetrics.stabilityPct).toFixed(1));

  const series: EpistemicPulsePoint[] = [];

  // 1. Chronological historical trajectory reconstructed from committed receipts
  const chronological = [...receipts].sort((a, b) => a.sequence - b.sequence);
  let runningBeliefs: Record<EpistemicState, number> = {
    V: 0,
    D: 1,
    A: 2,
    U: 3,
  };

  // Genesis baseline point prior to T1
  const t0 = computeStabilityPct(runningBeliefs);
  series.push({
    step: 'T0 · Init',
    phase: 'HISTORY',
    stabilityPct: t0.stabilityPct,
    targetStabilityPct: targetPct,
    driftPct: Number((targetPct - t0.stabilityPct).toFixed(1)),
    zannRiskPct: t0.zannRiskPct,
    ihsanPct: 89.0,
  });

  chronological.forEach((rcpt, idx) => {
    // Adjust running belief reconstruction cleanly per receipt verdict
    if (rcpt.verdict === 'PERMIT') {
      if (runningBeliefs.U > 0) {
        runningBeliefs = {
          ...runningBeliefs,
          U: runningBeliefs.U - 1,
          D: runningBeliefs.D + 1,
        };
      } else if (runningBeliefs.D > 0) {
        runningBeliefs = {
          ...runningBeliefs,
          D: runningBeliefs.D - 1,
          V: runningBeliefs.V + 1,
        };
      } else {
        runningBeliefs = {
          ...runningBeliefs,
          V: runningBeliefs.V + 1,
        };
      }
    } else if (rcpt.verdict === 'BLOCKED_BY_UNCERTAINTY') {
      // Blocked transitions expose residual Assumed/Unknown pressure without silent promotion
      runningBeliefs = {
        ...runningBeliefs,
        A: runningBeliefs.A,
      };
    }

    const stepStats = computeStabilityPct(runningBeliefs);
    series.push({
      step: `#${rcpt.sequence} · ${rcpt.taskId.slice(0, 10)}`,
      phase: 'HISTORY',
      stabilityPct: stepStats.stabilityPct,
      targetStabilityPct: targetPct,
      driftPct: Number((targetPct - stepStats.stabilityPct).toFixed(1)),
      zannRiskPct: stepStats.zannRiskPct,
      ihsanPct: Number((rcpt.ihsanScore * 100).toFixed(1)),
    });

    // Keep chart compact if user accumulates many receipts
    if (idx > 6 && series.length > 8) {
      series.shift();
    }
  });

  // 2. Current live state from AccmWorldModel.epistemicBeliefs
  series.push({
    step: `Live · Pass ${model.iteration}`,
    phase: 'LIVE',
    stabilityPct: currentMetrics.stabilityPct,
    targetStabilityPct: targetPct,
    driftPct: currentDrift,
    zannRiskPct: currentMetrics.zannRiskPct,
    ihsanPct: Number((model.policyCalibration.selfConsistencyScore * 100).toFixed(1)),
  });

  // 3. Forward projection steps (Pass +1, Pass +2) under selected scenario
  let projected = { ...model.epistemicBeliefs };
  for (let p = 1; p <= 2; p++) {
    if (projectionMode === 'CONVERGE') {
      if (projected.U > 0) {
        projected.U -= 1;
        projected.D += 1;
      } else if (projected.A > 0) {
        projected.A -= 1;
        projected.V += 1;
      } else if (projected.D > 0) {
        projected.D -= 1;
        projected.V += 1;
      }
    } else if (projectionMode === 'STRESS_DRIFT') {
      if (projected.V > 0) {
        projected.V -= 1;
        projected.A += 1;
      } else {
        projected.U += 1;
      }
    }

    const projStats = computeStabilityPct(projected);
    series.push({
      step: `Proj +${p}`,
      phase: 'PROJECTION',
      stabilityPct: projStats.stabilityPct,
      targetStabilityPct: targetPct,
      driftPct: Number((targetPct - projStats.stabilityPct).toFixed(1)),
      zannRiskPct: projStats.zannRiskPct,
      ihsanPct: Number(
        Math.min(100, Math.max(70, targetPct - (targetPct - projStats.stabilityPct) * 0.4)).toFixed(1)
      ),
    });
  }

  let status: EpistemicStabilitySummary['status'] = 'CONVERGING';
  if (currentDrift <= 0 && currentMetrics.zannExposureCount === 0) {
    status = 'CONVERGED';
  } else if (currentDrift > 25 || currentMetrics.zannExposureCount >= 3) {
    status = 'DRIFT_ALERT';
  }

  return {
    stabilityPct: currentMetrics.stabilityPct,
    targetPct,
    driftPct: currentDrift,
    zannExposureCount: currentMetrics.zannExposureCount,
    totalBeliefs: currentMetrics.totalBeliefs,
    status,
    series,
  };
}

export function easeOutCubic(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  return 1 - (1 - clamped) ** 3;
}

function lerpNum(a: number, b: number, t: number): number {
  return Number((a + (b - a) * t).toFixed(1));
}

/**
 * Smoothly interpolates every point of an EpistemicStabilitySummary series
 * from `from` to `to` given normalized linear progress [0..1].
 */
export function interpolatePulseSeries(
  from: EpistemicStabilitySummary,
  to: EpistemicStabilitySummary,
  rawProgress: number
): EpistemicStabilitySummary {
  const eased = easeOutCubic(rawProgress);
  if (eased >= 1) {
    return to;
  }

  const targetLen = to.series.length;
  const fromSeries = from.series;

  const series: EpistemicPulsePoint[] = to.series.map((toPt, idx) => {
    const matchedFrom =
      fromSeries.find((p) => p.step === toPt.step) ??
      fromSeries[Math.min(idx, Math.max(0, fromSeries.length - 1))] ??
      toPt;

    return {
      step: toPt.step,
      phase: toPt.phase,
      stabilityPct: lerpNum(matchedFrom.stabilityPct, toPt.stabilityPct, eased),
      targetStabilityPct: lerpNum(
        matchedFrom.targetStabilityPct,
        toPt.targetStabilityPct,
        eased
      ),
      driftPct: lerpNum(matchedFrom.driftPct, toPt.driftPct, eased),
      zannRiskPct: lerpNum(matchedFrom.zannRiskPct, toPt.zannRiskPct, eased),
      ihsanPct: lerpNum(matchedFrom.ihsanPct, toPt.ihsanPct, eased),
    };
  });

  if (targetLen === 0) {
    return to;
  }

  return {
    stabilityPct: lerpNum(from.stabilityPct, to.stabilityPct, eased),
    targetPct: lerpNum(from.targetPct, to.targetPct, eased),
    driftPct: lerpNum(from.driftPct, to.driftPct, eased),
    zannExposureCount:
      eased < 0.5 ? from.zannExposureCount : to.zannExposureCount,
    totalBeliefs: to.totalBeliefs,
    status: to.status,
    series,
  };
}

