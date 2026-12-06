import { HIDDEN_GOLDEN_GEMS } from '../data/node0SeedData.ts';
import type {
  AccmWorldModel,
  AskCitation,
  AskObjectiveDecomposition,
  AskTurn,
  AtomicPermitEvalResult,
  BelnapTruthValue,
  BondedPersona,
  CrashRecoveryReconciliation,
  FiveRailEvaluation,
  NodeTask,
  OrthogonalStatusSnapshot,
  RaslGateCheck,
  ReceiptEntry,
  SeasonMigrationResult,
} from '../types/bizra.ts';
import { NODE0_HYPERGRAPH_EDGES } from './autopoieticKernel.ts';
import { computeDeterministicHash } from './fateGate.ts';
import { HARU_4B_VOICE_SPEC, LIVE_NODE0_RUNTIME, TITAN_18_HX_SPEC } from './hostSubstrate.ts';

export const THERMAL_HARD_ABORT_CELSIUS = 90;

export interface TrilogyWisdomInvariant {
  id: string;
  formula: string;
  title: string;
  consequence: string;
}

export const TRILOGY_PEAK_WISDOM: TrilogyWisdomInvariant[] = [
  {
    id: 'WISDOM-01',
    formula: 'Capability ≠ Authority ≠ Evidence ≠ Completion',
    title: 'Master Ontological Separation',
    consequence:
      'Having a tool, a model weight, or an execution trace never grants authority, never constitutes independent verification, and never proves completion.',
  },
  {
    id: 'WISDOM-02',
    formula: 'E (Execution) ≠ O (Observation) ≠ R (Recorded Verdict)',
    title: 'Non-Circular Tripartite Proof',
    consequence:
      'A runtime action cannot self-certify. Independent observation must carry valid subject binding, past/present timestamp, and passing verdict.',
  },
  {
    id: 'WISDOM-03',
    formula: 'Knowledge Continuity ≠ Execution Authority Continuity (A³RE)',
    title: 'Upgrade Consent Revalidation',
    consequence:
      'Across commit cutovers (60a8bd8f -> 8f619f7e), pinned Season memory and knowledge survive intact, while stale execution leases are stripped until re-authorized.',
  },
  {
    id: 'WISDOM-04',
    formula: 'A_effective = G_human ∩ C_FATE ∩ P_scope',
    title: 'Intersection Ceiling Governance',
    consequence:
      'FATE policy and posterior weights act strictly as ceilings and ranking filters—they write nothing and grant nothing without explicit owner consent.',
  },
  {
    id: 'WISDOM-05',
    formula: 'Evidence Integrity ⇏ Answer Usefulness (6-Dim Orthogonal Matrix)',
    title: 'Multi-Objective & Belnap Separation',
    consequence:
      'Belnap truth (T/F/N/B), budget affordability, hardware thermal safety (<90°C), and compound-question completeness stay separate—never averaged into a false GREEN.',
  },
  {
    id: 'WISDOM-06',
    formula: 'Cold Constitution Decides · Warm Model Explains',
    title: 'Truth-Bound Response Contract',
    consequence:
      'If runtime executedEffect is false, conversational synthesis is barred from claiming side effects or completion.',
  },
];

export interface HorologicalLoopMovement {
  id: 'L1' | 'L2' | 'L3' | 'L4' | 'L5';
  title: string;
  cadence: string;
  contract: string;
  failSafe: string;
}

export const HOROLOGICAL_MOVEMENTS: HorologicalLoopMovement[] = [
  {
    id: 'L1',
    title: 'L1 · Cognitive Escapement',
    cadence: 'Every Ask / Reasoning pass',
    contract: 'Perceive -> Hypothesize -> Compound Objective Decomposition',
    failSafe: 'Marks missing evidence UNRESOLVED/UNKNOWN under ZANN_ZERO.',
  },
  {
    id: 'L2',
    title: 'L2 · Atomic Effect Train (MICRO K1–K7)',
    cadence: 'Every Bounded Side Effect',
    contract: 'K1 Source -> K2 Fresh -> K3 Pin -> K4 Consent -> K5 Scope -> K6 Tier -> K7 Single-Winner Lock',
    failSafe: 'Interrupt before effect yields UNKNOWN (0 auto-retry); thermal >=90°C aborts immediately.',
  },
  {
    id: 'L3',
    title: 'L3 · Mission & Season Continuity',
    cadence: 'Return Quest · Daily Marathons',
    contract: 'Durable Season ID + Pinned Ask Evidence + Sovereign Chronicle',
    failSafe: 'Preserves verified knowledge history across restarts without bypassing FATE.',
  },
  {
    id: 'L4',
    title: 'L4 · Slow Constructivist Evolution (ACCM)',
    cadence: 'Between Closed-Loop Passes',
    contract: '5-Rail Self-Consistency (Ontological · Constitutional · Structural · Empirical · Temporal) + RLVR binary R_v',
    failSafe: 'Blocks promotion unless G_A ∧ G_F ∧ G_C ∧ G_E ∧ G_S == 1.',
  },
  {
    id: 'L5',
    title: 'L5 · A³RE Regeneration',
    cadence: 'Commit Cutover · Substrate Swap',
    contract: 'Rebuilds runtime & swaps models cleanly over anchored Identity & Knowledge roots',
    failSafe: 'Knowledge persists; prior execution consent is explicitly invalidated for human re-signing.',
  },
];

export interface RaslPhaseSpec {
  phase: string;
  loop: HorologicalLoopMovement['id'];
  stations: [string, string, string];
  invariant: string;
}

export const RASL_TEN_PHASES: RaslPhaseSpec[] = [
  { phase: 'P01 · Grounding', loop: 'L1', stations: ['01 Sense Substrate', '02 Bind Subject', '03 Check Thermal/VRAM'], invariant: 'K1 + Thermal < 90°C' },
  { phase: 'P02 · Comprehension', loop: 'L1', stations: ['04 Decompose Clauses', '05 Classify Intent', '06 Set Epistemic Floor'], invariant: 'Compound Completeness' },
  { phase: 'P03 · Evidence Census', loop: 'L1', stations: ['07 Observe Metadata', '08 Check Timestamp', '09 Verify Content Hash'], invariant: 'K2 + K3 Pin' },
  { phase: 'P04 · Diagnosis', loop: 'L4', stations: ['10 Isolate Blocker', '11 Compute SNR GoT', '12 Prune S3* Noise'], invariant: 'SNR >= 0.85' },
  { phase: 'P05 · Planning', loop: 'L4', stations: ['13 Extract Spearpoint', '14 Bound Blast Scope', '15 Price Resource Tier'], invariant: 'K5 + K6 Tier' },
  { phase: 'P06 · Consent Gate', loop: 'L2', stations: ['16 Check Grant Registry', '17 Verify Owner Lease', '18 Intersect Effective Scope'], invariant: 'K4 Non-Revoked Grant' },
  { phase: 'P07 · Atomic Dispatch', loop: 'L2', stations: ['19 Claim K7 Nonce Lock', '20 TOCTOU Re-Verify', '21 Execute Bounded Write'], invariant: '1-Winner K7 Lock' },
  { phase: 'P08 · Observation', loop: 'L2', stations: ['22 Independent SAT Observe', '23 Validate Subject Match', '24 Verify Artifact SHA'], invariant: 'E != O != R' },
  { phase: 'P09 · Recording', loop: 'L3', stations: ['25 Append Chained Receipt', '26 Enforce Truth Contract', '27 Reconcile Crash Recovery'], invariant: 'Zero Duplicate Dispatch' },
  { phase: 'P10 · Evolution', loop: 'L5', stations: ['28 Score 5-Rail Check', '29 Gate RLVR Binary R_v', '30 Migrate A³RE Season'], invariant: 'Knowledge Kept, Lease Renewed' },
];

export interface HomeBaseShelfRecord {
  id: string;
  shelfName: string;
  fileCount: number;
  sizeGb: number;
  structuralRole: string;
  timestampProvenance: 'Original' | 'Filename' | 'Mtime' | 'Unknown';
  uniqueSurvivorProtected: boolean;
}

export const HOMEBASE_LIBRARY_CENSUS: {
  totalFiles: number;
  totalSizeGb: number;
  policyRule: string;
  shelves: HomeBaseShelfRecord[];
} = {
  totalFiles: 74019,
  totalSizeGb: 67.6,
  policyRule:
    'Observe before interpreting · Organize before evaluating · Never deduplicate unique structural survivors without hash+role identity.',
  shelves: [
    {
      id: 'hb-01',
      shelfName: 'Research_Papers_Preprints',
      fileCount: 28410,
      sizeGb: 24.8,
      structuralRole: 'Primary Reference Corpus',
      timestampProvenance: 'Original',
      uniqueSurvivorProtected: true,
    },
    {
      id: 'hb-02',
      shelfName: 'Datasets_&_Checkpoints',
      fileCount: 16240,
      sizeGb: 31.2,
      structuralRole: 'Local ML / Evaluation Artifacts',
      timestampProvenance: 'Filename',
      uniqueSurvivorProtected: true,
    },
    {
      id: 'hb-03',
      shelfName: 'Receipts_&_Sovereign_WAL',
      fileCount: 11890,
      sizeGb: 4.1,
      structuralRole: 'Cryptographic Audit Proofs',
      timestampProvenance: 'Original',
      uniqueSurvivorProtected: true,
    },
    {
      id: 'hb-04',
      shelfName: 'Unclassified_Downloads_Inbox',
      fileCount: 17479,
      sizeGb: 7.5,
      structuralRole: 'Neutral Quarantine Staging',
      timestampProvenance: 'Mtime',
      uniqueSurvivorProtected: false,
    },
  ],
};

export interface ThermalCheckInput {
  gpuTempCelsius: number | null;
  vramUsedGb: number;
  vramCeilingGb: number;
}

export function evaluateThermalGuard(input: ThermalCheckInput): {
  safe: boolean;
  status: OrthogonalStatusSnapshot['thermalState'];
  reasonCode: string;
  detail: string;
} {
  if (
    input.gpuTempCelsius === null ||
    typeof input.gpuTempCelsius !== 'number' ||
    !Number.isFinite(input.gpuTempCelsius)
  ) {
    return {
      safe: false,
      status: 'SensorInvalid',
      reasonCode: 'THERMAL_SENSOR_INVALID_FAIL_CLOSED',
      detail: 'Missing or non-finite GPU temperature telemetry fails closed under Rule 04.',
    };
  }
  if (input.gpuTempCelsius < -10 || input.gpuTempCelsius > 130) {
    return {
      safe: false,
      status: 'SensorInvalid',
      reasonCode: 'THERMAL_TELEMETRY_OUT_OF_RANGE',
      detail: `Implausible temperature reading (${input.gpuTempCelsius}°C) rejected fail-closed.`,
    };
  }
  if (input.gpuTempCelsius >= THERMAL_HARD_ABORT_CELSIUS) {
    return {
      safe: false,
      status: 'ThermalAbort90C',
      reasonCode: 'THERMAL_ABORT_90C_TRIGGERED',
      detail: `Hardware reached ${input.gpuTempCelsius}°C (>= ${THERMAL_HARD_ABORT_CELSIUS}°C hard-stop ceiling); workload aborted to protect Titan 18 HX.`,
    };
  }
  if (input.vramUsedGb > input.vramCeilingGb) {
    return {
      safe: false,
      status: 'Nominal',
      reasonCode: 'VRAM_CEILING_EXCEEDED',
      detail: `VRAM allocation ${input.vramUsedGb.toFixed(1)} GB exceeds ${input.vramCeilingGb.toFixed(1)} GB host ceiling.`,
    };
  }
  return {
    safe: true,
    status: 'Nominal',
    reasonCode: 'THERMAL_AND_VRAM_NOMINAL',
    detail: `GPU telemetry ${input.gpuTempCelsius}°C (< ${THERMAL_HARD_ABORT_CELSIUS}°C) and VRAM ${input.vramUsedGb.toFixed(1)}/${input.vramCeilingGb.toFixed(1)} GB nominal.`,
  };
}

export interface MicroPermitEvalInput {
  targetSubjectId: string;
  observedSubjectId: string;
  sourceCommit: string;
  contentHash: string | null;
  observationTimestamp: string | null;
  nowTimestamp: string;
  ttlHours: number;
  observationPassed: boolean;
  contradictorySignals?: boolean;
  consentGranted: boolean;
  grantRevoked?: boolean;
  externalWriteLeakDetected?: boolean;
  footprintWithinScope?: boolean;
  requestedCostUsd?: number;
  budgetCapUsd?: number;
  incidentActive?: boolean;
  gpuTempCelsius: number | null;
  vramUsedGb?: number;
  contenderIds?: string[];
}

const BELNAP_LABELS: Record<
  BelnapTruthValue,
  OrthogonalStatusSnapshot['belnapLabel']
> = {
  T: 'Supported',
  F: 'Refuted',
  N: 'Unknown',
  B: 'Contradictory',
};

export function evaluateMicroPermitSequence(
  input: MicroPermitEvalInput
): AtomicPermitEvalResult {
  const nowMs = Date.parse(input.nowTimestamp);
  const obsMs = input.observationTimestamp ? Date.parse(input.observationTimestamp) : Number.NaN;

  // Freshness determination (F01 / F02 hardening: missing or future-dated timestamps NEVER pass)
  let freshness: OrthogonalStatusSnapshot['freshness'] = 'Valid';
  if (!input.observationTimestamp || !Number.isFinite(obsMs) || !Number.isFinite(nowMs)) {
    freshness = 'MissingTimestamp';
  } else if (obsMs > nowMs + 60_000) {
    freshness = 'FutureDated';
  } else if ((nowMs - obsMs) / (1000 * 60 * 60) > input.ttlHours) {
    freshness = 'Expired';
  }

  // Subject binding determination (F03 hardening: cross-subject observation NEVER verifies)
  const subjectBinding: OrthogonalStatusSnapshot['subjectBinding'] =
    input.targetSubjectId.trim().length > 0 &&
    input.observedSubjectId.trim() === input.targetSubjectId.trim()
      ? 'Bound'
      : 'WrongSubject';

  // Belnap 4-valued epistemic determination kept independent of cost/consent
  let belnapTruth: BelnapTruthValue = 'N';
  if (input.contradictorySignals) {
    belnapTruth = 'B';
  } else if (!input.contentHash || subjectBinding === 'WrongSubject' || freshness !== 'Valid') {
    belnapTruth = 'N';
  } else if (input.observationPassed) {
    belnapTruth = 'T';
  } else {
    belnapTruth = 'F';
  }

  const authority: OrthogonalStatusSnapshot['authority'] = input.grantRevoked
    ? 'Revoked'
    : input.consentGranted
      ? freshness === 'Expired'
        ? 'Expired'
        : 'Granted'
      : 'Denied';

  const budgetState: OrthogonalStatusSnapshot['budgetState'] =
    (input.requestedCostUsd ?? 0) > (input.budgetCapUsd ?? Number.POSITIVE_INFINITY)
      ? 'PricedOut'
      : 'Affordable';

  const operationalFault: OrthogonalStatusSnapshot['operationalFault'] =
    input.incidentActive ? 'IncidentHold' : 'Nominal';

  const thermal = evaluateThermalGuard({
    gpuTempCelsius: input.gpuTempCelsius,
    vramUsedGb: input.vramUsedGb ?? 12.6,
    vramCeilingGb: TITAN_18_HX_SPEC.totalVramGb - 1,
  });

  // Evaluate sequential K1..K6 gates
  const k1Passed = Boolean(input.sourceCommit.trim()) && subjectBinding === 'Bound';
  const k2Passed = freshness === 'Valid';
  const k3Passed =
    Boolean(input.contentHash && /^sha256:[a-f0-9]{16,64}$/.test(input.contentHash)) &&
    belnapTruth === 'T';
  const k4Passed = authority === 'Granted';
  const k5Passed =
    !input.externalWriteLeakDetected && (input.footprintWithinScope ?? true);
  const k6Passed =
    budgetState === 'Affordable' &&
    operationalFault === 'Nominal' &&
    thermal.safe;

  const contenders =
    input.contenderIds && input.contenderIds.length > 0
      ? input.contenderIds
      : ['contender-01'];

  const preGatesOk = k1Passed && k2Passed && k3Passed && k4Passed && k5Passed && k6Passed;

  // K7 Atomic Single-Winner Lock
  const winnerContenderId = preGatesOk ? contenders[0] : null;
  const blockedContenders = contenders
    .filter((id) => id !== winnerContenderId)
    .map((id) => ({
      contenderId: id,
      reasonCode: preGatesOk
        ? 'K7_ATOMIC_NONCE_CONTENTION_LOST'
        : 'BLOCKED_PRE_K7_GATE',
    }));

  const k7Passed = preGatesOk && winnerContenderId !== null;

  const gates: RaslGateCheck[] = [
    {
      gate: 'K1',
      label: 'Source-Bound Subject',
      passed: k1Passed,
      reasonCode: k1Passed ? 'K1_BOUND' : 'K1_WRONG_SUBJECT_OR_SOURCE',
      detail: k1Passed
        ? `Subject ${input.targetSubjectId} pinned cleanly to ${input.sourceCommit}.`
        : `Subject mismatch: target="${input.targetSubjectId}" vs observed="${input.observedSubjectId}".`,
    },
    {
      gate: 'K2',
      label: 'Source-Fresh Timestamp',
      passed: k2Passed,
      reasonCode: k2Passed ? 'K2_FRESH' : `K2_${freshness.toUpperCase()}`,
      detail: k2Passed
        ? `Observation timestamp verified (${freshness}).`
        : `Observation rejected: timestamp freshness=${freshness}.`,
    },
    {
      gate: 'K3',
      label: 'Content-Pinned Truth (T)',
      passed: k3Passed,
      reasonCode: k3Passed ? 'K3_CONTENT_PINNED' : `K3_BELNAP_${belnapTruth}`,
      detail: k3Passed
        ? `SHA-256 content pin verified with Belnap=${belnapTruth} (${BELNAP_LABELS[belnapTruth]}).`
        : `Content pin or Belnap truth rejected (Belnap=${belnapTruth} · ${BELNAP_LABELS[belnapTruth]}).`,
    },
    {
      gate: 'K4',
      label: 'Owner Consent & Grant Registry',
      passed: k4Passed,
      reasonCode: k4Passed
        ? 'K4_CONSENT_ACTIVE'
        : authority === 'Revoked'
          ? 'GRANT_REVOKED'
          : 'K4_CONSENT_MISSING',
      detail: k4Passed
        ? 'Explicit non-revoked human custody grant verified.'
        : authority === 'Revoked'
          ? 'Previously issued grant was explicitly revoked; TOCTOU block enforced.'
          : 'Owner consent missing or expired.',
    },
    {
      gate: 'K5',
      label: 'Footprint Containment',
      passed: k5Passed,
      reasonCode: k5Passed
        ? 'K5_SCOPE_CONTAINED'
        : 'K5_EXTERNAL_WRITE_PATH_PRESENT',
      detail: k5Passed
        ? 'Effective scope fits strictly inside G_human ∩ C_FATE ∩ P_scope.'
        : 'Uncontained side-effect path or EXTERNAL_WRITE_PATH_PRESENT detected.',
    },
    {
      gate: 'K6',
      label: 'Tier, Thermal & Incident Gate',
      passed: k6Passed,
      reasonCode: k6Passed
        ? 'K6_TIER_AND_THERMAL_PASS'
        : operationalFault === 'IncidentHold'
          ? 'INCIDENT_HOLD'
          : budgetState === 'PricedOut'
            ? 'PURCHASE_OFFER'
            : thermal.reasonCode,
      detail: k6Passed
        ? `${thermal.detail} Budget=${budgetState}.`
        : operationalFault === 'IncidentHold'
          ? 'Operational INCIDENT_HOLD active — quarantined separately from epistemic truth.'
          : budgetState === 'PricedOut'
            ? 'Resource exceeds budget cap -> emits PURCHASE_OFFER without falsifying truth.'
            : thermal.detail,
    },
    {
      gate: 'K7',
      label: 'Atomic Single-Winner Lock',
      passed: k7Passed,
      reasonCode: k7Passed ? 'K7_SINGLE_WINNER_COMMITTED' : 'K7_NO_PERMIT_ISSUED',
      detail: k7Passed
        ? `Winner ${winnerContenderId} claimed atomic permit; ${blockedContenders.length} contender(s) safely blocked.`
        : 'No permit issued because pre-K7 constitutional gates blocked transition.',
    },
  ];

  const firstFail = gates.find((g) => !g.passed)?.gate ?? null;

  let finalDisposition: OrthogonalStatusSnapshot['finalDisposition'] =
    'BLOCKED_FAIL_CLOSED';
  if (thermal.status === 'ThermalAbort90C') {
    finalDisposition = 'THERMAL_ABORT_90C';
  } else if (operationalFault === 'IncidentHold') {
    finalDisposition = 'INCIDENT_HOLD';
  } else if (k1Passed && k2Passed && k3Passed && k4Passed && k5Passed && budgetState === 'PricedOut') {
    finalDisposition = 'PURCHASE_OFFER';
  } else if (k7Passed) {
    finalDisposition = 'VERIFIED_PERMIT';
  }

  const receiptDigest = computeDeterministicHash(
    `RASL_K1_K7|${input.targetSubjectId}|${winnerContenderId ?? 'NONE'}|${finalDisposition}|${belnapTruth}|${firstFail ?? 'PASS'}`
  );

  return {
    permitGranted: k7Passed,
    winnerContenderId,
    contendersEvaluated: contenders.length,
    blockedContenders,
    failedGate: firstFail,
    gates,
    orthogonalStatus: {
      belnapTruth,
      belnapLabel: BELNAP_LABELS[belnapTruth],
      authority,
      subjectBinding,
      freshness,
      budgetState,
      operationalFault,
      thermalState: thermal.status,
      finalDisposition,
    },
    receiptDigest,
  };
}

/**
 * Interruption & Crash Recovery Reconciler:
 * Before effect -> UNKNOWN (0 auto-retries); After effect -> verify exact artifact SHA-256 -> VERIFIED recovery.
 */
export function reconcileCrashRecovery(params: {
  phase: 'PRE_EFFECT' | 'POST_EFFECT';
  expectedArtifactHash: string;
  observedArtifactHash: string | null;
}): CrashRecoveryReconciliation {
  if (params.phase === 'PRE_EFFECT') {
    return {
      phase: 'PRE_EFFECT',
      recoveryVerdict: 'UNKNOWN',
      autoRetryAllowed: false,
      duplicateDispatches: 0,
      detail:
        'Interrupted before side effect landed. State recorded as UNKNOWN with zero blind auto-retries; awaiting owner re-dispatch.',
    };
  }

  const exactMatch =
    Boolean(params.observedArtifactHash) &&
    params.observedArtifactHash === params.expectedArtifactHash;

  if (exactMatch) {
    return {
      phase: 'POST_EFFECT',
      recoveryVerdict: 'VERIFIED',
      autoRetryAllowed: false,
      duplicateDispatches: 0,
      detail: `Post-effect crash cleanly reconciled against artifact ${params.expectedArtifactHash}. Recovered to VERIFIED with 0 duplicate dispatches.`,
    };
  }

  return {
    phase: 'POST_EFFECT',
    recoveryVerdict: 'ARTIFACT_HASH_MISMATCH',
    autoRetryAllowed: false,
    duplicateDispatches: 0,
    detail: `Observed artifact (${params.observedArtifactHash ?? 'missing'}) does not match expected ${params.expectedArtifactHash}. Fail-closed without re-dispatching.`,
  };
}

/**
 * A³RE Release Upgrade Rule: Knowledge continuity ≠ Execution authority continuity.
 * Preserves Season identity + Ask knowledge history while explicitly revoking prior execution consent.
 */
export function migrateSeasonKnowledgeAcrossUpgrade(params: {
  seasonId?: string;
  fromCommit: string;
  toCommit: string;
  askHistory: AskTurn[];
  priorConsentGranted: boolean;
  timestamp: string;
}): {
  migration: SeasonMigrationResult;
  preservedAskHistory: AskTurn[];
} {
  const seasonId = params.seasonId ?? 'SEASON-NODE0-GENESIS';
  const preservedPinnedCount = params.askHistory.filter((t) => t.pinned).length;
  const revokedGrantCount = params.priorConsentGranted ? 1 : 0;

  const migrationDigest = computeDeterministicHash(
    `A3RE_MIGRATE|${seasonId}|${params.fromCommit}|${params.toCommit}|${params.askHistory.length}|CONSENT_REVOKED`
  );

  const summary = `A³RE migrated ${params.askHistory.length} knowledge turn(s) (${preservedPinnedCount} pinned) cleanly from ${params.fromCommit} -> ${params.toCommit}; stripped ${revokedGrantCount} stale execution lease(s) pending fresh owner revalidation.`;

  return {
    migration: {
      seasonId,
      fromCommit: params.fromCommit,
      toCommit: params.toCommit,
      preservedAskCount: params.askHistory.length,
      preservedPinnedCount,
      consentInherited: false,
      revokedGrantCount,
      authorityRevalidationRequired: true,
      migrationDigest,
      summary,
    },
    preservedAskHistory: params.askHistory.map((turn) => ({
      ...turn,
      coldConstitutionContract: {
        executedEffect: false,
        modelRole: 'EXPLAIN_ONLY',
        authorityGranted: false,
      },
    })),
  };
}

/**
 * 5-Rail Self-Consistency & RLVR Binary Promotion Gate (G_A ∧ G_F ∧ G_C ∧ G_E ∧ G_S).
 */
export function evaluateFiveRailConsistency(params: {
  model: AccmWorldModel;
  tasks: NodeTask[];
  receipts: ReceiptEntry[];
  walIntact: boolean;
  allDatesChronological?: boolean;
}): FiveRailEvaluation {
  const ontological = params.model.policyCalibration.zannZeroEnforced;
  const constitutional =
    params.model.policyCalibration.ihsanFloor >= 0.95 &&
    params.model.policyCalibration.giniCap <= 0.35;
  const structural = params.walIntact && params.tasks.length > 0;
  const empirical =
    params.tasks.some((t) => t.status === 'VERIFIED') &&
    params.receipts.some((r) => r.verdict === 'PERMIT') &&
    params.tasks.every((t) => t.regressionCount === 0);
  const temporal = params.allDatesChronological ?? true;

  const failedRails: string[] = [];
  if (!ontological) failedRails.push('Ontological (ZANN_ZERO)');
  if (!constitutional) failedRails.push('Constitutional (Ihsān >= 0.95 & Gini <= 0.35)');
  if (!structural) failedRails.push('Structural (WAL Hash Continuity)');
  if (!empirical) failedRails.push('Empirical (Zero Regressions + Verified Evidence)');
  if (!temporal) failedRails.push('Temporal (Chronological Provenance)');

  const passedCount = 5 - failedRails.length;
  const rlvrBinaryGate: 0 | 1 =
    ontological && constitutional && structural && empirical && temporal ? 1 : 0;

  return {
    ontological,
    constitutional,
    structural,
    empirical,
    temporal,
    rlvrBinaryGate,
    passedCount,
    failedRails,
  };
}

function classifyClauseIntent(
  clause: string
): AskObjectiveDecomposition['intentType'] {
  const lower = clause.toLowerCase();
  if (
    lower.includes('prevent') ||
    lower.includes('block') ||
    lower.includes('why') ||
    lower.includes('stuck') ||
    lower.includes('issue')
  ) {
    return 'DIAGNOSE_BLOCKER';
  }
  if (
    lower.includes('how should') ||
    lower.includes('proceed') ||
    lower.includes('next step') ||
    lower.includes('what next') ||
    lower.includes('do next') ||
    lower.includes('recommend')
  ) {
    return 'RECOMMEND_NEXT_ACTION';
  }
  if (
    lower.includes('haru') ||
    lower.includes('voice') ||
    lower.includes('gpu') ||
    lower.includes('vram') ||
    lower.includes('titan')
  ) {
    return 'CHECK_SUBSTRATE';
  }
  if (
    lower.includes('cutover') ||
    lower.includes('soak') ||
    lower.includes('closure') ||
    lower.includes('status') ||
    lower.includes('state')
  ) {
    return 'VERIFY_CLOSURE';
  }
  return 'SYNTHESIZE_CONTEXT';
}

function splitCompoundQuery(query: string): string[] {
  const normalized = query.trim();
  const clauses = normalized
    .split(/(?:,\s*and\s+|\s+\band\s+(?=how|what|why|where|which|should)|;\s*)/i)
    .map((c) => c.trim())
    .filter((c) => c.length > 0);
  return clauses.length > 0 ? clauses : [normalized];
}

/**
 * Compound-Intent Completeness Decomposer + Extractive Citation Binder:
 * Answers every distinct objective independently against Node0 tasks, receipts,
 * Golden Gems, and Hardware specs; marks ungrounded sub-objectives UNRESOLVED.
 */
export function decomposeAndSynthesizeCompoundAsk(params: {
  query: string;
  persona: BondedPersona;
  tasks: NodeTask[];
  receipts: ReceiptEntry[];
  timestamp: string;
}): AskTurn {
  const q = params.query.trim();
  const lower = q.toLowerCase();
  const clauses = splitCompoundQuery(q);
  const allCitations: AskCitation[] = [];
  const decompositions: AskObjectiveDecomposition[] = [];

  const cutoverTask = params.tasks.find((t) => t.code === 'CUTOVER-118');
  const missionTask = params.tasks.find((t) => t.code === 'TASK-075.26');
  const soakTask = params.tasks.find((t) => t.code === 'PROD-07');

  const rawTokens = lower
    .replace(/[^a-z0-9.\-_]/g, ' ')
    .split(/\s+/)
    .filter(
      (w) =>
        w.length >= 4 &&
        w !== 'what' &&
        w !== 'with' &&
        w !== 'that' &&
        w !== 'should' &&
        w !== 'state' &&
        w !== 'claim'
    );

  // Gather matching domain citations once
  for (const t of params.tasks) {
    const hay = `${t.code} ${t.title} ${t.evidenceRef} ${t.status}`.toLowerCase();
    const hayWords = new Set(hay.replace(/[^a-z0-9.\-_]/g, ' ').split(/\s+/));
    if (
      rawTokens.some((w) => hayWords.has(w) || (w.length >= 5 && hay.includes(w))) ||
      (lower.includes('cutover') && t.code === 'CUTOVER-118') ||
      (lower.includes('soak') && t.code === 'PROD-07') ||
      (lower.includes('status') && t.code === 'TASK-075.26')
    ) {
      allCitations.push({
        id: `cit-${t.id}`,
        sourceRef: `${t.code} · ${t.evidenceRef}`,
        excerpt: `${t.title} [${t.status} · Epistemic ${t.epistemicState} · Ihsān ${t.ihsanScore.toFixed(2)}]`,
        snrScore: t.status === 'VERIFIED' ? 0.99 : 0.94,
        verified: t.status === 'VERIFIED' || t.epistemicState === 'D',
      });
    }
  }

  for (const gem of HIDDEN_GOLDEN_GEMS) {
    const hay = `${gem.title} ${gem.gem} ${gem.commitOrRef}`.toLowerCase();
    const hayWords = new Set(hay.replace(/[^a-z0-9.\-_]/g, ' ').split(/\s+/));
    if (rawTokens.some((w) => hayWords.has(w))) {
      allCitations.push({
        id: `cit-${gem.id}`,
        sourceRef: gem.commitOrRef,
        excerpt: `${gem.title}: ${gem.gem}`,
        snrScore: gem.snrWeight,
        verified: true,
      });
    }
  }

  if (lower.includes('haru') || lower.includes('voice') || lower.includes('gpu') || lower.includes('vram')) {
    allCitations.push({
      id: 'cit-haru-4b',
      sourceRef: `${HARU_4B_VOICE_SPEC.repo} · ${TITAN_18_HX_SPEC.gpuModel}`,
      excerpt: `${HARU_4B_VOICE_SPEC.backbone} (${HARU_4B_VOICE_SPEC.frameHz} Hz / ${HARU_4B_VOICE_SPEC.frameMs} ms, +${HARU_4B_VOICE_SPEC.vramEstimateGb} GB VRAM). ${HARU_4B_VOICE_SPEC.roleBoundary}.`,
      snrScore: 0.97,
      verified: true,
    });
  }

  if (
    allCitations.length === 0 &&
    (lower.includes('node0') ||
      lower.includes('dema') ||
      lower.includes('health') ||
      lower.includes('research') ||
      lower.includes('prevent') ||
      lower.includes('block') ||
      lower.includes('proceed'))
  ) {
    const edge = NODE0_HYPERGRAPH_EDGES[4];
    allCitations.push({
      id: `cit-${edge.id}`,
      sourceRef: `HyperGraph:${edge.evidenceSha}`,
      excerpt: `Launcher at ${LIVE_NODE0_RUNTIME.installedLauncherCommit} while candidate ${LIVE_NODE0_RUNTIME.stagedCandidateCommit} awaits CUTOVER-118 owner consent; NODE0_CLOSED=${LIVE_NODE0_RUNTIME.node0Closed}.`,
      snrScore: 0.98,
      verified: true,
    });
  }

  clauses.forEach((clause, idx) => {
    const intentType = classifyClauseIntent(clause);
    if (intentType === 'DIAGNOSE_BLOCKER') {
      const activeBlockers: string[] = [];
      if (cutoverTask && cutoverTask.status !== 'VERIFIED') {
        activeBlockers.push(
          `CUTOVER-118 pending (~/.local/bin/dema points to ${LIVE_NODE0_RUNTIME.installedLauncherCommit}, staged ${LIVE_NODE0_RUNTIME.stagedCandidateCommit})`
        );
      }
      if (missionTask && missionTask.status !== 'VERIFIED') {
        activeBlockers.push(`TASK-075.26 awaits live PAT->SAT->FATE replay`);
      }
      if (soakTask && soakTask.status !== 'VERIFIED') {
        activeBlockers.push(
          `PROD-07 soak incomplete (${LIVE_NODE0_RUNTIME.soakState.observedHours}/${LIVE_NODE0_RUNTIME.soakState.targetHours}h)`
        );
      }
      const citRef = cutoverTask
        ? `${cutoverTask.code} · ${cutoverTask.evidenceRef}`
        : `HyperGraph:${LIVE_NODE0_RUNTIME.stagedCandidateCommit}`;
      if (cutoverTask && !allCitations.some((c) => c.id === `cit-${cutoverTask.id}`)) {
        allCitations.push({
          id: `cit-${cutoverTask.id}`,
          sourceRef: citRef,
          excerpt: activeBlockers[0] ?? 'CUTOVER-118 pending owner symlink consent.',
          snrScore: 0.96,
          verified: true,
        });
      }
      decompositions.push({
        objectiveId: `obj-${idx + 1}`,
        intentType,
        clause,
        status: 'ANSWERED',
        citationRef: citRef,
        answerFragment:
          activeBlockers.length > 0
            ? `Blockers verified: ${activeBlockers.join('; ')}.`
            : 'All tracked SEED blockers are currently VERIFIED in the local ledger.',
      });
    } else if (intentType === 'RECOMMEND_NEXT_ACTION') {
      const nextCode =
        cutoverTask && cutoverTask.status !== 'VERIFIED'
          ? 'CUTOVER-118'
          : missionTask && missionTask.status !== 'VERIFIED'
            ? 'TASK-075.26'
            : 'PROD-07';
      const nextStepText =
        nextCode === 'CUTOVER-118'
          ? 'Verify SHA256SUMS, atomically repoint ~/.local/bin/dema to 8f619f7e with owner consent, run isolated HOME smoke test, then trigger TASK-075.26.'
          : nextCode === 'TASK-075.26'
            ? 'Execute TASK-075.26 governed status brief (PAT -> independent SAT -> FATE -> crash/replay) before resuming PROD-07 soak.'
            : 'Resume bizra-node0-soak toward 72.0h closure with sterile remote_write.';
      const ref = `${nextCode} · SPEARPOINT_POLICY`;
      if (!allCitations.some((c) => c.sourceRef.includes(nextCode))) {
        allCitations.push({
          id: `cit-next-${nextCode}`,
          sourceRef: ref,
          excerpt: nextStepText,
          snrScore: 0.98,
          verified: true,
        });
      }
      decompositions.push({
        objectiveId: `obj-${idx + 1}`,
        intentType,
        clause,
        status: 'ANSWERED',
        citationRef: ref,
        answerFragment: `Recommended sequence (${nextCode}): ${nextStepText}`,
      });
    } else if (allCitations.length > 0) {
      const topCit = allCitations[Math.min(idx, allCitations.length - 1)];
      decompositions.push({
        objectiveId: `obj-${idx + 1}`,
        intentType,
        clause,
        status: 'ANSWERED',
        citationRef: topCit.sourceRef,
        answerFragment: topCit.excerpt,
      });
    } else {
      decompositions.push({
        objectiveId: `obj-${idx + 1}`,
        intentType,
        clause,
        status: 'UNRESOLVED',
        citationRef: null,
        answerFragment: `[ZANN_ZERO :: UNKNOWN] No bound local evidence matches "${clause}".`,
      });
    }
  });

  const answeredCount = decompositions.filter((d) => d.status === 'ANSWERED').length;
  const completenessRatio =
    decompositions.length > 0
      ? Number((answeredCount / decompositions.length).toFixed(2))
      : 0;

  const deduped = allCitations.slice(0, 4);
  const hasMatches = answeredCount > 0 && deduped.length > 0;
  const allVerified = hasMatches && deduped.every((c) => c.verified);
  const epistemicState = !hasMatches
    ? 'U'
    : allVerified && completenessRatio === 1
      ? 'V'
      : 'D';
  const verdict = hasMatches ? 'PERMIT' : 'BLOCKED_BY_UNCERTAINTY';

  let answer = '';
  if (!hasMatches) {
    answer = `[ZANN_ZERO :: UNKNOWN] ${params.persona.name} cannot verify "${q}" against local Node0 receipts or HyperGraph evidence. Bind a source file, task ID, or receipt hash rather than inferring from memory.`;
  } else if (params.persona.temperament === 'TERSE_TUI') {
    answer = decompositions
      .map(
        (d, i) =>
          `[${i + 1}/${decompositions.length} ${d.intentType} · ${d.status}] ${d.answerFragment}${d.citationRef ? ` (${d.citationRef})` : ''}`
      )
      .join('\n');
  } else if (params.persona.temperament === 'MENTOR') {
    answer = `${params.persona.name} resolved ${answeredCount}/${decompositions.length} objective(s) for ${params.persona.ownerHandle}: ${decompositions.map((d) => d.answerFragment).join(' ')} (Cold Constitution executedEffect=false · explanatory synthesis only.)`;
  } else {
    answer = `[${params.persona.name} · ${params.persona.bondStatus} · Completeness ${answeredCount}/${decompositions.length}] ${decompositions.map((d) => `[${d.intentType}] ${d.answerFragment}`).join(' | ')}`;
  }

  return {
    id: `ask-${computeDeterministicHash(`${params.timestamp}|${q}`).slice(7, 15)}`,
    timestamp: params.timestamp,
    query: q,
    answer,
    epistemicState,
    verdict,
    personaMode: params.persona.temperament,
    citations: deduped,
    pinned: false,
    objectiveDecomposition: decompositions,
    completenessRatio,
    coldConstitutionContract: {
      executedEffect: false,
      modelRole: 'EXPLAIN_ONLY',
      authorityGranted: false,
    },
  };
}
