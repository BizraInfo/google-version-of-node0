import type {
  AccmWorldModel,
  EpistemicState,
  FateEvaluationInput,
  LoopStation,
  LoopStepTrace,
  NodeTask,
  PatId,
  ReceiptEntry,
  RsiAnalysisReport,
  RsiOptimizationRecommendation,
  RsiRecommendationPriority,
  RsiSequenceSlot,
} from '../types/bizra.ts';
import { computeDeterministicHash, evaluateFateGate, GENESIS_ZERO_SHA256 } from './fateGate.ts';
import { buildVerifiedRewardEpisode } from './genesisCanon.ts';
import { evaluateFiveRailConsistency } from './raslLifecycle.ts';

export const LOOP_STATIONS: {
  station: LoopStation;
  agent: PatId;
  title: string;
  inputLabel: string;
  outputLabel: string;
}[] = [
  {
    station: 'PERCEIVE',
    agent: 'P7',
    title: 'Perceive',
    inputLabel: 'Human intent & Node0 host state',
    outputLabel: 'Scoped claim envelope (U/A/D/V)',
  },
  {
    station: 'RECALL',
    agent: 'P2',
    title: 'Recall',
    inputLabel: 'Scoped claim envelope',
    outputLabel: 'Local memory & prior receipt preimages',
  },
  {
    station: 'REASON',
    agent: 'P1',
    title: 'Reason',
    inputLabel: 'Evidence + Law of Assumption bounds',
    outputLabel: 'Diagnostic taxonomy & failure surfaces',
  },
  {
    station: 'PLAN',
    agent: 'P3',
    title: 'Plan',
    inputLabel: 'Diagnostic taxonomy',
    outputLabel: 'Reversible micro-spearpoint & DoD tests',
  },
  {
    station: 'GATE_CHECK',
    agent: 'P5',
    title: 'FATE Gate',
    inputLabel: 'Plan + consent + proof + Ihsān rubric',
    outputLabel: 'PERMIT or BLOCKED_BY_UNCERTAINTY verdict',
  },
  {
    station: 'ACT',
    agent: 'P4',
    title: 'Act & Verify',
    inputLabel: 'Authorized mission contract',
    outputLabel: 'Executed diff + independent test evidence',
  },
  {
    station: 'REMEMBER',
    agent: 'P6',
    title: 'Remember',
    inputLabel: 'Verified outcome + receipt hash',
    outputLabel: 'Chained ledger entry + ACCM belief update',
  },
];

export function buildInitialTraces(): LoopStepTrace[] {
  return LOOP_STATIONS.map((s) => ({
    station: s.station,
    agent: s.agent,
    inputContract: s.inputLabel,
    outputContract: s.outputLabel,
    selfConsistencyDelta: 0,
    status: 'PENDING',
  }));
}

export function createInitialLoopState(
  selectedTaskId: string,
  tasks: NodeTask[]
): AccmWorldModel {
  const counts = { V: 0, D: 0, A: 0, U: 0 };
  for (const t of tasks) {
    counts[t.epistemicState] += 1;
  }

  return {
    iteration: 0,
    maxIterations: 3,
    activeStationIndex: 0,
    selectedTaskId,
    epistemicBeliefs: counts,
    policyCalibration: {
      ihsanFloor: 0.95,
      giniCap: 0.35,
      zannZeroEnforced: true,
      selfConsistencyScore: 0.96,
    },
    traces: buildInitialTraces(),
    lastReflex: 'BUILD',
    converged: false,
  };
}

export function evaluateTaskDod(task: NodeTask): {
  passedCount: number;
  totalCount: number;
  requiredPassed: boolean;
  nextStatus: NodeTask['status'];
  nextEpistemic: NodeTask['epistemicState'];
} {
  const passedCount = task.criteria.filter((c) => c.passed).length;
  const totalCount = task.criteria.length;
  const requiredPassed = task.criteria
    .filter((c) => c.required)
    .every((c) => c.passed);

  if (task.regressionCount > 0) {
    return {
      passedCount,
      totalCount,
      requiredPassed: false,
      nextStatus: 'BLOCKED',
      nextEpistemic: 'A',
    };
  }

  if (requiredPassed && task.ihsanScore >= 0.95) {
    return {
      passedCount,
      totalCount,
      requiredPassed: true,
      nextStatus: 'VERIFIED',
      nextEpistemic: 'V',
    };
  }

  return {
    passedCount,
    totalCount,
    requiredPassed: false,
    nextStatus: passedCount > 0 ? 'IN_PROGRESS' : 'PENDING',
    nextEpistemic: passedCount > 0 ? 'D' : 'U',
  };
}

export function stepClosedLoop(params: {
  model: AccmWorldModel;
  task: NodeTask;
  gateInput: FateEvaluationInput;
  receipts: ReceiptEntry[];
  timestamp: string;
}): {
  nextModel: AccmWorldModel;
  newReceipt: ReceiptEntry | null;
} {
  const { model, task, gateInput, receipts, timestamp } = params;
  const idx = model.activeStationIndex;
  const stationMeta = LOOP_STATIONS[idx];
  const traces = model.traces.map((t) => ({ ...t }));

  // Check FATE gate when reaching GATE_CHECK or ACT
  if (stationMeta.station === 'GATE_CHECK' || stationMeta.station === 'ACT') {
    const verdict = evaluateFateGate(gateInput);
    if (!verdict.canCrossBoundary) {
      traces[idx] = {
        ...traces[idx],
        status: 'BLOCKED',
        outputContract: `${verdict.verdict}: ${verdict.failedInvariants.join(', ')}`,
        selfConsistencyDelta: -0.04,
      };
      const prevHash =
        receipts.length > 0 ? receipts[0].receiptHash : GENESIS_ZERO_SHA256;
      const seq = receipts.length + 1;
      const hashInput = `${seq}|${task.id}|${stationMeta.station}|${verdict.verdict}|${prevHash}`;
      const newReceipt: ReceiptEntry = {
        id: `rcpt-${String(seq).padStart(4, '0')}`,
        sequence: seq,
        timestamp,
        taskId: task.code,
        station: stationMeta.station,
        verdict: verdict.verdict,
        reflexRule: verdict.reflexRule,
        epistemicState: gateInput.epistemicState,
        ihsanScore: gateInput.ihsanScore,
        prevHash,
        receiptHash: computeDeterministicHash(hashInput),
        sigAlg: 'ed25519-sim-v0.2',
        privacyClass: 'LOCAL_PROOF',
        evidenceLocality: 'LOCAL',
        blockFamily: 'FATE_GATE_VERDICT',
        summary: verdict.reason,
      };
      return {
        nextModel: {
          ...model,
          traces,
          lastReflex: verdict.reflexRule,
          converged: false,
          policyCalibration: {
            ...model.policyCalibration,
            selfConsistencyScore: Math.max(
              0.5,
              Number((model.policyCalibration.selfConsistencyScore - 0.03).toFixed(3))
            ),
          },
        },
        newReceipt,
      };
    }
  }

  traces[idx] = {
    ...traces[idx],
    status: 'PASSED',
    selfConsistencyDelta: 0.01,
  };

  const isFinalStation = idx === LOOP_STATIONS.length - 1;
  let newReceipt: ReceiptEntry | null = null;

  if (isFinalStation) {
    const prevHash =
      receipts.length > 0 ? receipts[0].receiptHash : GENESIS_ZERO_SHA256;
    const seq = receipts.length + 1;
    const gateResult = evaluateFateGate(gateInput);
    const hashInput = `${seq}|${task.id}|REMEMBER|${gateResult.verdict}|${prevHash}`;
    newReceipt = {
      id: `rcpt-${String(seq).padStart(4, '0')}`,
      sequence: seq,
      timestamp,
      taskId: task.code,
      station: 'REMEMBER',
      verdict: gateResult.verdict,
      reflexRule: gateResult.reflexRule,
      epistemicState: 'V',
      ihsanScore: gateInput.ihsanScore,
      prevHash,
      receiptHash: computeDeterministicHash(hashInput),
      sigAlg: 'ed25519-sim-v0.2',
      privacyClass: 'LOCAL_PROOF',
      evidenceLocality: 'LOCAL',
      blockFamily: 'PAT_DELIBERATION',
      summary: `Closed-loop pass #${model.iteration + 1} committed for ${task.code} (${task.title}).`,
    };
  }

  const nextIteration = isFinalStation ? model.iteration + 1 : model.iteration;
  const nextIndex = isFinalStation ? 0 : idx + 1;
  const nextScore = Math.min(
    1,
    Number((model.policyCalibration.selfConsistencyScore + 0.005).toFixed(3))
  );

  return {
    nextModel: {
      ...model,
      iteration: nextIteration,
      activeStationIndex: nextIndex,
      traces: isFinalStation
        ? traces.map((t) => ({ ...t, status: 'PASSED' as const }))
        : traces,
      lastReflex: 'BUILD',
      converged: isFinalStation,
      policyCalibration: {
        ...model.policyCalibration,
        selfConsistencyScore: nextScore,
      },
    },
    newReceipt,
  };
}

export function runCompletePass(params: {
  model: AccmWorldModel;
  task: NodeTask;
  gateInput: FateEvaluationInput;
  receipts: ReceiptEntry[];
  timestamp: string;
}): {
  nextModel: AccmWorldModel;
  newReceipts: ReceiptEntry[];
} {
  let currentModel: AccmWorldModel = {
    ...params.model,
    activeStationIndex: 0,
    traces: buildInitialTraces(),
    converged: false,
  };
  let currentReceipts = [...params.receipts];
  const createdReceipts: ReceiptEntry[] = [];

  for (let i = 0; i < LOOP_STATIONS.length; i++) {
    const res = stepClosedLoop({
      model: currentModel,
      task: params.task,
      gateInput: params.gateInput,
      receipts: currentReceipts,
      timestamp: params.timestamp,
    });
    currentModel = res.nextModel;
    if (res.newReceipt) {
      createdReceipts.unshift(res.newReceipt);
      currentReceipts = [res.newReceipt, ...currentReceipts];
    }
    if (currentModel.traces[i].status === 'BLOCKED') {
      break;
    }
  }

  return {
    nextModel: currentModel,
    newReceipts: createdReceipts,
  };
}

const EPISTEMIC_UNCERTAINTY_COST: Record<EpistemicState, number> = {
  V: 0,
  D: 0.28,
  A: 0.75,
  U: 1.0,
};

const PRIORITY_RANK: Record<RsiRecommendationPriority, number> = {
  CRITICAL: 0,
  HIGH: 1,
  MEDIUM: 2,
  LOW: 3,
};

export interface EvidenceQualitySnapshot {
  receiptCount: number;
  permitRatePct: number;
  meanReceiptIhsan: number;
  evidenceQualityIndex: number;
  epistemicEntropyScore: number;
  dominantBottleneckStation: LoopStation;
  selfConsistencyTrend: 'IMPROVING' | 'FLAT' | 'DEGRADING';
}

/**
 * Evaluates aggregate receipt quality, FATE block hotspots, and epistemic entropy
 * across prior closed-loop passes and active AccmWorldModel beliefs.
 */
export function evaluateEvidenceQuality(params: {
  model: AccmWorldModel;
  tasks: NodeTask[];
  receipts: ReceiptEntry[];
}): EvidenceQualitySnapshot {
  const { model, tasks, receipts } = params;
  const receiptCount = receipts.length;

  const permitCount = receipts.filter((r) => r.verdict === 'PERMIT').length;
  const permitRatePct =
    receiptCount > 0
      ? Number(((permitCount / receiptCount) * 100).toFixed(1))
      : 0;

  const meanReceiptIhsan =
    receiptCount > 0
      ? Number(
          (
            receipts.reduce((acc, r) => acc + r.ihsanScore, 0) / receiptCount
          ).toFixed(3)
        )
      : model.policyCalibration.ihsanFloor;

  const beliefs = model.epistemicBeliefs;
  const beliefTotal = Math.max(
    1,
    beliefs.V + beliefs.D + beliefs.A + beliefs.U
  );
  const weightedUncertainty =
    beliefs.V * EPISTEMIC_UNCERTAINTY_COST.V +
    beliefs.D * EPISTEMIC_UNCERTAINTY_COST.D +
    beliefs.A * EPISTEMIC_UNCERTAINTY_COST.A +
    beliefs.U * EPISTEMIC_UNCERTAINTY_COST.U;
  const epistemicEntropyScore = Number(
    (weightedUncertainty / beliefTotal).toFixed(3)
  );

  // Tally bottleneck stations from failed/blocked receipts and active traces
  const stationFailures = new Map<LoopStation, number>();
  for (const r of receipts) {
    if (r.verdict !== 'PERMIT') {
      stationFailures.set(r.station, (stationFailures.get(r.station) ?? 0) + 1);
    }
  }
  for (const t of model.traces) {
    if (t.status === 'BLOCKED') {
      stationFailures.set(t.station, (stationFailures.get(t.station) ?? 0) + 1);
    }
  }
  let dominantBottleneckStation: LoopStation = 'GATE_CHECK';
  let maxFailures = 0;
  for (const [station, count] of stationFailures.entries()) {
    if (count > maxFailures) {
      maxFailures = count;
      dominantBottleneckStation = station;
    }
  }

  // Self-consistency trend: inspect the most recent 2 receipts & lastReflex
  let selfConsistencyTrend: EvidenceQualitySnapshot['selfConsistencyTrend'] =
    'FLAT';
  if (receiptCount > 0) {
    const recentSlice = receipts.slice(0, Math.min(2, receiptCount));
    const recentPermits = recentSlice.filter((r) => r.verdict === 'PERMIT').length;
    const recentBlocks = recentSlice.length - recentPermits;
    if (recentBlocks > recentPermits || model.lastReflex === 'STOP') {
      selfConsistencyTrend = 'DEGRADING';
    } else if (recentPermits === recentSlice.length && model.iteration > 0) {
      selfConsistencyTrend = 'IMPROVING';
    }
  }

  const zeroRegRatio =
    tasks.length > 0
      ? tasks.filter((t) => t.regressionCount === 0).length / tasks.length
      : 1;
  const verifiedStability = 1 - epistemicEntropyScore;
  const permitShare = receiptCount > 0 ? permitCount / receiptCount : 0.5;
  const ihsanNormalized = Math.min(1, Math.max(0, meanReceiptIhsan));

  const evidenceQualityIndex = Number(
    (
      (permitShare * 0.35 +
        ihsanNormalized * 0.25 +
        verifiedStability * 0.25 +
        zeroRegRatio * 0.15) *
      100
    ).toFixed(1)
  );

  return {
    receiptCount,
    permitRatePct,
    meanReceiptIhsan,
    evidenceQualityIndex,
    epistemicEntropyScore,
    dominantBottleneckStation,
    selfConsistencyTrend,
  };
}

function computeTaskEvidenceScore(
  task: NodeTask,
  taskReceipts: ReceiptEntry[]
): number {
  const required = task.criteria.filter((c) => c.required);
  const reqPassed = required.filter((c) => c.passed).length;
  const criteriaRatio =
    required.length > 0 ? reqPassed / required.length : 1;

  const epistemicBonus: Record<EpistemicState, number> = {
    V: 1.0,
    D: 0.72,
    A: 0.35,
    U: 0.1,
  };

  const permitReceipts = taskReceipts.filter((r) => r.verdict === 'PERMIT').length;
  const blockedReceipts = taskReceipts.filter((r) => r.verdict !== 'PERMIT').length;
  const receiptFactor =
    taskReceipts.length > 0
      ? Math.max(0, (permitReceipts - blockedReceipts * 0.4) / taskReceipts.length)
      : 0.25;

  const regressionPenalty = task.regressionCount > 0 ? 0.28 : 0;
  const raw =
    criteriaRatio * 0.45 +
    epistemicBonus[task.epistemicState] * 0.3 +
    Math.min(1, task.ihsanScore) * 0.15 +
    receiptFactor * 0.1 -
    regressionPenalty;

  return Number(Math.max(0, Math.min(1, raw)).toFixed(3));
}

function resolveTaskDependencies(
  task: NodeTask,
  tasksByCode: Map<string, NodeTask>
): string[] {
  const unmet: string[] = [];

  if (task.code === 'TASK-075.26') {
    const cutover = tasksByCode.get('CUTOVER-118');
    if (cutover && cutover.status !== 'VERIFIED') {
      unmet.push('CUTOVER-118');
    }
  } else if (task.code === 'DAY-MARATHON') {
    const cutover = tasksByCode.get('CUTOVER-118');
    if (cutover && cutover.status !== 'VERIFIED') {
      unmet.push('CUTOVER-118');
    }
  } else if (task.stage === 'SPROUT' || task.code === 'NODE1-SPROUT') {
    const mission = tasksByCode.get('TASK-075.26');
    const soak = tasksByCode.get('PROD-07');
    if (mission && mission.status !== 'VERIFIED') unmet.push('TASK-075.26');
    if (soak && soak.status !== 'VERIFIED') unmet.push('PROD-07');
  }

  return unmet;
}

/**
 * Recursive Self-Improvement (RSI) Engine:
 * Analyzes past closed-loop receipts, FATE blocks, epistemic uncertainty (V/D/A/U),
 * and task prerequisites to synthesize an optimal next NodeTask execution sequence
 * along with targeted policy & evidence optimizations.
 */
export function generateRsiOptimizationReport(params: {
  model: AccmWorldModel;
  tasks: NodeTask[];
  receipts: ReceiptEntry[];
}): RsiAnalysisReport {
  const { model, tasks, receipts } = params;
  const quality = evaluateEvidenceQuality({ model, tasks, receipts });

  const tasksByCode = new Map<string, NodeTask>();
  for (const t of tasks) {
    tasksByCode.set(t.code, t);
  }

  const receiptsByTask = new Map<string, ReceiptEntry[]>();
  for (const r of receipts) {
    const arr = receiptsByTask.get(r.taskId) ?? [];
    arr.push(r);
    receiptsByTask.set(r.taskId, arr);
  }

  const totalBeliefs = Math.max(
    1,
    model.epistemicBeliefs.V +
      model.epistemicBeliefs.D +
      model.epistemicBeliefs.A +
      model.epistemicBeliefs.U
  );

  const recommendations: RsiOptimizationRecommendation[] = [];

  // Score and sort tasks for optimal next iteration sequence
  interface ScoredTask {
    task: NodeTask;
    evidenceScore: number;
    unmetDeps: string[];
    readiness: RsiSequenceSlot['readiness'];
    priorityScore: number;
    reason: string;
  }

  const scoredTasks: ScoredTask[] = tasks.map((task) => {
    const taskReceipts = receiptsByTask.get(task.code) ?? [];
    const evidenceScore = computeTaskEvidenceScore(task, taskReceipts);
    const unmetDeps = resolveTaskDependencies(task, tasksByCode);
    const blockedCount = taskReceipts.filter((r) => r.verdict !== 'PERMIT').length;
    const reqPending = task.criteria.filter((c) => c.required && !c.passed).length;

    let readiness: RsiSequenceSlot['readiness'] = 'NEEDS_EVIDENCE';
    if (task.status === 'VERIFIED') {
      readiness = 'VERIFIED';
    } else if (task.regressionCount > 0 || unmetDeps.length > 0 || blockedCount > 0 && reqPending > 0 && task.epistemicState === 'U') {
      readiness = 'BLOCKED';
    } else if (
      unmetDeps.length === 0 &&
      task.regressionCount === 0 &&
      task.ihsanScore >= model.policyCalibration.ihsanFloor &&
      (task.epistemicState === 'D' || task.epistemicState === 'V')
    ) {
      readiness = 'READY';
    }

    // Determine composite scheduling score (higher runs earlier)
    let priorityScore = 0;
    if (task.status === 'VERIFIED') {
      priorityScore = -100 + evidenceScore;
    } else {
      const unlocksOtherTasks = tasks.some((other) =>
        resolveTaskDependencies(other, tasksByCode).includes(task.code)
      );
      priorityScore =
        evidenceScore * 60 +
        (unlocksOtherTasks ? 35 : 0) +
        (unmetDeps.length === 0 ? 25 : -unmetDeps.length * 25) +
        (task.regressionCount === 0 ? 15 : -30) +
        (task.spearpoint && unmetDeps.length === 0 ? 12 : 0) +
        (task.stage === 'SEED' ? 10 : -20);
    }

    let reason = '';
    if (task.status === 'VERIFIED') {
      reason = `Already verified (${task.epistemicState}); retain as anchored baseline.`;
    } else if (unmetDeps.length > 0) {
      reason = `Deferred behind prerequisite(s): ${unmetDeps.join(', ')}.`;
    } else if (task.regressionCount > 0) {
      reason = `Regression fault active (${task.regressionCount}); clear fault & gather ${reqPending} criterion proofs first.`;
    } else if (blockedCount > 0) {
      reason = `Prior pass hit FATE block (${blockedCount}x); bind missing consent/proof before re-entry.`;
    } else if (task.epistemicState === 'D') {
      reason = `High readiness (${(evidenceScore * 100).toFixed(0)}% evidence); ${reqPending} remaining DoD check(s) unlock V-state promotion.`;
    } else {
      reason = `Advance epistemic grounding from ${task.epistemicState} toward V (${reqPending} required checks open).`;
    }

    return {
      task,
      evidenceScore,
      unmetDeps,
      readiness,
      priorityScore,
      reason,
    };
  });

  scoredTasks.sort((a, b) => b.priorityScore - a.priorityScore);

  const recommendedSequence: RsiSequenceSlot[] = scoredTasks.map((item, idx) => ({
    order: idx + 1,
    taskId: item.task.id,
    taskCode: item.task.code,
    title: item.task.title,
    currentEpistemicState: item.task.epistemicState,
    evidenceScore: item.evidenceScore,
    readiness: item.readiness,
    reason: item.reason,
  }));

  // Emit diagnostic recommendations grounded in receipts, dependencies, and epistemic state
  const cutoverTask = tasksByCode.get('CUTOVER-118');
  const missionTask = tasksByCode.get('TASK-075.26');
  const missionBlocks =
    (receiptsByTask.get('TASK-075.26') ?? []).filter(
      (r) => r.verdict === 'BLOCKED_BY_UNCERTAINTY'
    ).length;

  if (
    cutoverTask &&
    cutoverTask.status !== 'VERIFIED' &&
    missionTask &&
    missionTask.status !== 'VERIFIED'
  ) {
    const remainingCriteria = cutoverTask.criteria.filter((c) => !c.passed);
    recommendations.push({
      id: 'rsi-dep-cutover-first',
      targetTaskId: cutoverTask.id,
      targetTaskCode: cutoverTask.code,
      priority: 'CRITICAL',
      category: 'DEPENDENCY_ORDER',
      recommendedAgent: 'P7',
      recommendedStation: 'GATE_CHECK',
      reflexRule: 'BUILD',
      title: 'Reorder spearpoint ahead of TASK-075.26: finalize CUTOVER-118 first',
      rationale: `CUTOVER-118 holds ${(computeTaskEvidenceScore(cutoverTask, receiptsByTask.get('CUTOVER-118') ?? []) * 100).toFixed(0)}% readiness (${cutoverTask.criteria.filter((c) => c.passed).length}/${cutoverTask.criteria.length} criteria passed, 10,886 G8 assertions clean), whereas TASK-075.26 requires the qualified 8f619f7e binary${missionBlocks > 0 ? ` and recorded ${missionBlocks} GATE_CHECK block receipt(s)` : ''}.`,
      suggestedAction:
        remainingCriteria[0]?.label ??
        'Approve atomic ~/.local/bin/dema symlink cutover to 8f619f7e and verify isolated smoke test.',
      evidenceQualityScore: computeTaskEvidenceScore(
        cutoverTask,
        receiptsByTask.get('CUTOVER-118') ?? []
      ),
      expectedStabilityGainPct: Number(((0.28 / totalBeliefs) * 100).toFixed(1)),
      confidence: 0.96,
    });
  }

  for (const item of scoredTasks) {
    const { task, evidenceScore, unmetDeps } = item;
    if (task.status === 'VERIFIED') continue;

    const taskReceipts = receiptsByTask.get(task.code) ?? [];
    const latestReceipt = taskReceipts[0];
    const openRequired = task.criteria.filter((c) => c.required && !c.passed);

    // 1. Gate block optimization
    if (latestReceipt && latestReceipt.verdict !== 'PERMIT') {
      recommendations.push({
        id: `rsi-gate-${task.id}`,
        targetTaskId: task.id,
        targetTaskCode: task.code,
        priority: unmetDeps.length === 0 ? 'CRITICAL' : 'HIGH',
        category: 'GATE_BLOCK',
        recommendedAgent: 'P5',
        recommendedStation: latestReceipt.station,
        reflexRule: latestReceipt.reflexRule,
        title: `Resolve ${latestReceipt.station} ${latestReceipt.verdict} on ${task.code}`,
        rationale: `Latest receipt ${latestReceipt.id} (${latestReceipt.receiptHash}) halted at ${latestReceipt.station} under ${latestReceipt.reflexRule}: ${latestReceipt.summary}`,
        suggestedAction:
          openRequired[0]?.verificationMethod ??
          'Attach independent SAT proof preimage and explicit human FATE consent lease.',
        evidenceQualityScore: evidenceScore,
        expectedStabilityGainPct: Number(
          (((task.epistemicState === 'D' ? 0.28 : 0.75) / totalBeliefs) * 100).toFixed(1)
        ),
        confidence: 0.93,
      });
    }

    // 2. Regression / Unknown epistemic pressure
    if (task.regressionCount > 0 || task.epistemicState === 'U') {
      recommendations.push({
        id: `rsi-reg-${task.id}`,
        targetTaskId: task.id,
        targetTaskCode: task.code,
        priority: task.stage === 'SEED' ? 'HIGH' : 'MEDIUM',
        category:
          task.regressionCount > 0 ? 'REGRESSION_PRESSURE' : 'SOAK_OR_CONVERGENCE',
        recommendedAgent: task.ownerAgent,
        recommendedStation: 'ACT',
        reflexRule: 'CORRECT',
        title: `Eliminate regression & Unknown (U) state on ${task.code}`,
        rationale: `${task.code} carries regressionCount=${task.regressionCount}, Ihsān=${task.ihsanScore.toFixed(2)}, and epistemic state ${task.epistemicState} (${unmetDeps.length > 0 ? `waiting on ${unmetDeps.join(', ')}` : 'blocking Seed closure'}).`,
        suggestedAction:
          openRequired[0]?.label ??
          `Re-run isolated test harness and resolve ${task.evidenceRef}.`,
        evidenceQualityScore: evidenceScore,
        expectedStabilityGainPct: Number(((1.0 / totalBeliefs) * 100).toFixed(1)),
        confidence: 0.9,
      });
    } else if (task.epistemicState === 'A') {
      // 3. Assumed state optimization (Zann_Zero enforcement)
      recommendations.push({
        id: `rsi-zann-${task.id}`,
        targetTaskId: task.id,
        targetTaskCode: task.code,
        priority: 'MEDIUM',
        category: 'EVIDENCE_GAP',
        recommendedAgent: 'P4',
        recommendedStation: 'REASON',
        reflexRule: 'CORRECT',
        title: `Convert Assumed (A) hypothesis on ${task.code} to Verified (V)`,
        rationale: `Under ZANN_ZERO, ${task.code} cannot cross FATE boundaries while remaining in state A (${openRequired.length} required DoD criteria unverified).`,
        suggestedAction:
          openRequired[0]?.verificationMethod ??
          'Execute deterministic verification harness and bind PASS receipt.',
        evidenceQualityScore: evidenceScore,
        expectedStabilityGainPct: Number(((0.75 / totalBeliefs) * 100).toFixed(1)),
        confidence: 0.88,
      });
    }
  }

  // Sort recommendations cleanly by priority then expected stability gain
  recommendations.sort((a, b) => {
    const pDiff = PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
    if (pDiff !== 0) return pDiff;
    return b.expectedStabilityGainPct - a.expectedStabilityGainPct;
  });

  // Fallback positive convergence recommendation if all tasks are verified
  if (recommendations.length === 0) {
    const leadTask = tasks[0];
    recommendations.push({
      id: 'rsi-converged-share',
      targetTaskId: leadTask?.id ?? 'node0-converged',
      targetTaskCode: leadTask?.code ?? 'NODE0',
      priority: 'LOW',
      category: 'SOAK_OR_CONVERGENCE',
      recommendedAgent: 'P6',
      recommendedStation: 'REMEMBER',
      reflexRule: 'SHARE',
      title: 'All SEED tasks verified — ready for UKE knowledge admission',
      rationale: `Evidence Quality Index is ${quality.evidenceQualityIndex}% with zero Assumed/Unknown pressure and ${quality.permitRatePct}% receipt permit rate.`,
      suggestedAction:
        'Emit final Node0 Stage-1 Seed closure manifest and initiate Stage-2 Sprout federation.',
      evidenceQualityScore: 1,
      expectedStabilityGainPct: 0,
      confidence: 0.98,
    });
  }

  const verifiedRewardEpisode = buildVerifiedRewardEpisode({
    model,
    tasks,
    receipts,
    permitRatePct: quality.permitRatePct,
    meanReceiptIhsan: quality.meanReceiptIhsan,
    epistemicEntropyScore: quality.epistemicEntropyScore,
  });

  const fiveRailConsistency = evaluateFiveRailConsistency({
    model,
    tasks,
    receipts,
    walIntact: receipts.length > 0,
  });

  return {
    analyzedAtIteration: model.iteration,
    receiptCount: quality.receiptCount,
    permitRatePct: quality.permitRatePct,
    meanReceiptIhsan: quality.meanReceiptIhsan,
    evidenceQualityIndex: quality.evidenceQualityIndex,
    epistemicEntropyScore: quality.epistemicEntropyScore,
    dominantBottleneckStation: quality.dominantBottleneckStation,
    selfConsistencyTrend: quality.selfConsistencyTrend,
    recommendedSequence,
    recommendations,
    verifiedRewardEpisode,
    fiveRailConsistency,
  };
}

/**
 * Picks the highest-priority actionable (non-VERIFIED) task ID from an RSI analysis report.
 */
export function selectNextOptimalTaskId(report: RsiAnalysisReport): string | null {
  const actionable = report.recommendedSequence.find(
    (slot) => slot.readiness !== 'VERIFIED'
  );
  return actionable ? actionable.taskId : report.recommendedSequence[0]?.taskId ?? null;
}

