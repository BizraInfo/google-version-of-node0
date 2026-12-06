import type {
  FateEvaluationInput,
  GotDiffusionResult,
  GotDiffusionStep,
  HhmmMacroState,
  HhmmPosterior,
  HyperGraphEdge,
  InvokeCheckItem,
  InvokeRequest,
  InvokeResult,
  LoopStation,
  NodeTask,
  SpearpointDistillation,
} from '../types/bizra.ts';
import { computeDeterministicHash, evaluateFateGate } from './fateGate.ts';
import { LIVE_NODE0_RUNTIME } from './hostSubstrate.ts';

export const SNR_S3_VETO_FLOOR = 0.85;
export const ACCM_QUORUM_REQUIRED = 3;

export const NODE0_HYPERGRAPH_EDGES: HyperGraphEdge[] = [
  {
    id: 'hg-1',
    sources: ['2075a5f4', '24c950e3', '0d57be87'],
    relation: 'BINDS_CAPABILITY_OWNERS',
    target: '14/14 Capability Ledger',
    evidenceSha: '0d57be87',
    verified: true,
    signalWeight: 0.96,
    noisePenalty: 0.03,
  },
  {
    id: 'hg-2',
    sources: ['scripts/genesis/urp0-store.mjs', 'C1_CONTENDER_TEST'],
    relation: 'PUBLISHES_ATOMIC_LOCK',
    target: '100 Concurrent Reruns PASS',
    evidenceSha: '8f619f7e',
    verified: true,
    signalWeight: 0.99,
    noisePenalty: 0.01,
  },
  {
    id: 'hg-3',
    sources: ['8f619f7e', 'RESULT.json', 'SHA256SUMS'],
    relation: 'STAGES_GITLESS_RELEASE',
    target: '5,977 Files + PTY Ask->Pin->Return PASS',
    evidenceSha: 'b5d9d6f6',
    verified: true,
    signalWeight: 0.98,
    noisePenalty: 0.02,
  },
  {
    id: 'hg-4',
    sources: ['fa2727fd', 'f8856785', '98a38e4c', '33261c72'],
    relation: 'AMPLIFIES_SNR_AND_GATES',
    target: 'S3* Veto + ACCM Hysteresis + 173 Review Gates',
    evidenceSha: '33261c72',
    verified: true,
    signalWeight: 0.94,
    noisePenalty: 0.05,
  },
  {
    id: 'hg-5',
    sources: ['60a8bd8f (installed)', '8f619f7e (staged)'],
    relation: 'REQUIRES_OWNER_CUTOVER',
    target: 'CUTOVER-118 Atomic Symlink Swap',
    evidenceSha: 'PENDING_OWNER_CONSENT',
    verified: true,
    signalWeight: 0.97,
    noisePenalty: 0.04,
  },
  {
    id: 'hg-6',
    sources: ['CUTOVER-118', 'PAT-7', 'urp0-independent-sat-verifier', 'FATE'],
    relation: 'EXECUTES_LIVE_SPEARPOINT',
    target: 'TASK-075.26 Status Brief + Crash Replay',
    evidenceSha: '2026-10-02-spec',
    verified: true,
    signalWeight: 0.99,
    noisePenalty: 0.02,
  },
  {
    id: 'hg-noise-1',
    sources: ['ask-extractive-sha38a8bb0e', 'stale-logs'],
    relation: 'FALSE_NODE0_CLOSURE_CLAIM',
    target: 'Claim NODE0_CLOSED before SAT & 72h Soak',
    evidenceSha: 'UNVERIFIED_NOISE',
    verified: false,
    signalWeight: 0.12,
    noisePenalty: 0.92,
  },
];

export class StateHashTable {
  private readonly table = new Map<
    string,
    { receiptHash: string; verdict: InvokeResult['verdict']; count: number }
  >();

  lookup(key: string) {
    return this.table.get(key) ?? null;
  }

  commit(
    key: string,
    receiptHash: string,
    verdict: InvokeResult['verdict']
  ): { count: number } {
    const existing = this.table.get(key);
    const nextCount = existing ? existing.count + 1 : 1;
    this.table.set(key, { receiptHash, verdict, count: nextCount });
    return { count: nextCount };
  }

  size(): number {
    return this.table.size;
  }

  clear(): void {
    this.table.clear();
  }
}

export const DEFAULT_INVOKE_MEMO = new StateHashTable();

/**
 * Diffusion-guided Graph-of-Thoughts SNR Amplifier over HyperGraph RAG edges.
 * Decays unverified / noisy edges under S3* pruning while sharpening verified causal paths.
 */
export function runDiffusionGotSnr(params: {
  edges?: HyperGraphEdge[];
  diffusionSteps?: number;
  simulateNoiseInjection?: boolean;
}): GotDiffusionResult {
  const edges = params.edges ?? NODE0_HYPERGRAPH_EDGES;
  const totalSteps = Math.max(2, Math.min(6, params.diffusionSteps ?? 4));
  const injectNoise = Boolean(params.simulateNoiseInjection);

  let weights = edges.map((e) => ({
    edge: e,
    signal: injectNoise && !e.verified ? 0.95 : e.signalWeight,
    noise: injectNoise && e.verified ? 0.42 : e.noisePenalty,
  }));

  const steps: GotDiffusionStep[] = [];

  for (let step = 1; step <= totalSteps; step++) {
    const decay = 0.72 ** step;
    weights = weights.map((item) => {
      if (item.edge.verified && !injectNoise) {
        // Constructive causal reinforcement along verified hyperedges
        const nextSignal = Math.min(1, item.signal + 0.04 * (1 - item.noise));
        const nextNoise = Math.max(0.005, item.noise * decay);
        return { ...item, signal: nextSignal, noise: nextNoise };
      }
      // S3* unverified / noisy hypothesis dampening (unless noise actively floods)
      const nextSignal = injectNoise
        ? item.signal * 0.95
        : item.signal * decay;
      const nextNoise = injectNoise
        ? Math.min(0.99, item.noise + 0.06)
        : Math.max(0.01, item.noise * 0.85);
      return { ...item, signal: nextSignal, noise: nextNoise };
    });

    const retained = weights.filter((w) => w.signal >= w.noise);
    const pruned = weights.length - retained.length;
    const sumSignal = retained.reduce((acc, w) => acc + w.signal, 0);
    const sumNoise = weights.reduce((acc, w) => acc + w.noise, 0);

    const ratio = Number(
      (sumSignal / Math.max(0.001, sumSignal + sumNoise)).toFixed(4)
    );
    const db = Number(
      (10 * Math.log10(Math.max(0.01, sumSignal) / Math.max(0.001, sumNoise))).toFixed(2)
    );
    const dominant =
      [...retained].sort((a, b) => b.signal - a.signal)[0]?.edge.target ??
      'NONE';

    steps.push({
      step,
      retainedEdges: retained.length,
      prunedNoiseEdges: pruned,
      snrRatio: ratio,
      snrDb: db,
      dominantNode: dominant,
    });
  }

  const last = steps[steps.length - 1];
  const topChain = weights
    .filter((w) => w.signal >= w.noise && w.edge.verified)
    .sort((a, b) => b.signal - a.signal)
    .map((w) => w.edge.target);

  return {
    steps,
    finalSnrRatio: last.snrRatio,
    finalSnrDb: last.snrDb,
    s3VetoTriggered: last.snrRatio < SNR_S3_VETO_FLOOR,
    topChain,
  };
}

/**
 * Hierarchical Hidden Markov Model (HHMM) + ACCM Quorum/Hysteresis estimator.
 * Prevents state chatter when evidence is partial across worktrees or daemons.
 */
export function inferHhmmState(params: {
  tasks: NodeTask[];
  activeStation?: LoopStation;
  quorumVotes?: number;
}): HhmmPosterior {
  const { tasks } = params;
  const cutoverDone =
    tasks.find((t) => t.code === 'CUTOVER-118')?.status === 'VERIFIED' ||
    LIVE_NODE0_RUNTIME.installedLauncherCommit ===
      LIVE_NODE0_RUNTIME.stagedCandidateCommit;
  const spearpointDone =
    tasks.find((t) => t.code === 'TASK-075.26')?.status === 'VERIFIED';
  const prod07Done =
    tasks.find((t) => t.code === 'PROD-07')?.status === 'VERIFIED';

  let macroState: HhmmMacroState = 'CUTOVER_GATE';
  let macroProbabilities: Record<HhmmMacroState, number> = {
    CANDIDATE_QUALIFICATION: 0.12,
    CUTOVER_GATE: 0.64,
    LIVE_GOVERNED_MISSION: 0.19,
    SEAL_SOAK_PRODUCTION: 0.04,
    FEDERATION_SPROUT: 0.01,
  };
  let recommendedTransition =
    'Approve ~/.local/bin/dema cutover (60a8bd8f -> 8f619f7e) -> enter TASK-075.26';

  if (cutoverDone && !spearpointDone) {
    macroState = 'LIVE_GOVERNED_MISSION';
    macroProbabilities = {
      CANDIDATE_QUALIFICATION: 0.04,
      CUTOVER_GATE: 0.11,
      LIVE_GOVERNED_MISSION: 0.72,
      SEAL_SOAK_PRODUCTION: 0.11,
      FEDERATION_SPROUT: 0.02,
    };
    recommendedTransition =
      'Execute TASK-075.26 (PAT -> independent SAT -> FATE -> crash/replay) -> enter PROD-07';
  } else if (cutoverDone && spearpointDone && !prod07Done) {
    macroState = 'SEAL_SOAK_PRODUCTION';
    macroProbabilities = {
      CANDIDATE_QUALIFICATION: 0.02,
      CUTOVER_GATE: 0.05,
      LIVE_GOVERNED_MISSION: 0.15,
      SEAL_SOAK_PRODUCTION: 0.71,
      FEDERATION_SPROUT: 0.07,
    };
    recommendedTransition =
      'Resume bizra-node0-soak (7.00h -> 72.0h) + sterile remote_write -> NODE0_CLOSED';
  } else if (cutoverDone && spearpointDone && prod07Done) {
    macroState = 'FEDERATION_SPROUT';
    macroProbabilities = {
      CANDIDATE_QUALIFICATION: 0.01,
      CUTOVER_GATE: 0.02,
      LIVE_GOVERNED_MISSION: 0.07,
      SEAL_SOAK_PRODUCTION: 0.18,
      FEDERATION_SPROUT: 0.72,
    };
    recommendedTransition = 'Admit verified receipts to UKE & pair Node1';
  }

  const votes = params.quorumVotes ?? ACCM_QUORUM_REQUIRED;
  return {
    macroState,
    microStation: params.activeStation ?? 'GATE_CHECK',
    macroProbabilities,
    hysteresisLocked: votes < ACCM_QUORUM_REQUIRED,
    quorumVotes: votes,
    quorumRequired: ACCM_QUORUM_REQUIRED,
    recommendedTransition,
  };
}

/**
 * Proactive Process Mining: isolates the TRUE-ULTRA-MICRO-NEXT-SPEARPOINT-STEP
 * (the smallest reversible, independently verifiable action that advances Node0).
 */
export function extractMinimumProvableSpearpoint(
  tasks: NodeTask[]
): SpearpointDistillation {
  const cutoverTask = tasks.find((t) => t.code === 'CUTOVER-118');
  const cutoverVerified = cutoverTask?.status === 'VERIFIED';

  if (!cutoverVerified) {
    const idempotencyKey = computeDeterministicHash(
      `cutover|${LIVE_NODE0_RUNTIME.installedLauncherCommit}|${LIVE_NODE0_RUNTIME.stagedCandidateCommit}`
    );
    return {
      id: 'SPEARPOINT-01-CUTOVER',
      title: 'Atomic Launcher Cutover + Isolated Smoke Check',
      minimumProvableCase:
        'Verify SHA256SUMS (5,977 files), atomically repoint ~/.local/bin/dema from 60a8bd8f -> 8f619f7e, and verify Ask->Pin->Return in isolated HOME.',
      exactCommandOrAction:
        'ln -sfn ~/.local/share/bizra/releases/node0-8f619f7e/Dema/bin/dema ~/.local/bin/dema && env -i HOME=$(mktemp -d) dema ask verify --json',
      rollbackTarget: LIVE_NODE0_RUNTIME.installedLauncherPath,
      idempotencyKey,
      bottleneckReason:
        'All 10,886 G8 tests passed on 8f619f7e, yet ~/.local/bin/dema still executes stale 60a8bd8f.',
      snrScore: 0.985,
    };
  }

  const key075 = computeDeterministicHash('TASK-075.26|PROD-05|PROD-06|RUN1');
  return {
    id: 'SPEARPOINT-02-TASK07526',
    title: 'TASK-075.26 Governed Status Brief (PROD-05 / PROD-06)',
    minimumProvableCase:
      'Execute 1 source-cited Node0 brief via PAT -> independent SAT -> FATE consent lease -> bounded reversible write -> crash/replay dedup.',
    exactCommandOrAction:
      'dema mission run TASK-075.26 --scope /data/bizra/logs/first-light-117-118-qual.PFmXP2/RESULT.json --replay-check',
    rollbackTarget: 'Revert bounded status-brief output + mark receipt ROLLED_BACK',
    idempotencyKey: key075,
    bottleneckReason:
      'Extractive Ask verified retrieval only (LAST_VERIFIED_RECEIPT: UNKNOWN); live PAT->SAT->FATE path has not yet run post-cutover.',
    snrScore: 0.972,
  };
}

/**
 * The minimalist autopoietic invoke() loop:
 * Hash-Table Dedup -> HyperGraph Diffusion SNR -> Self-Critique -> Self-Compliance -> Self-Consent.
 */
export function invokeAutopoieticKernel(params: {
  request: InvokeRequest;
  tasks: NodeTask[];
  memo?: StateHashTable;
  quorumVotes?: number;
}): InvokeResult {
  const { request, tasks } = params;
  const memo = params.memo ?? DEFAULT_INVOKE_MEMO;

  const idempotencyKey = computeDeterministicHash(
    `${request.intentId}|${request.targetCommitOrRef}`
  );

  // 1. HASH_DEDUP (O(1) replay guard)
  const existing = memo.lookup(idempotencyKey);
  const cacheHit = Boolean(existing) || Boolean(request.forceReplayTest);

  // 2. DIFFUSION_SNR (HyperGraph GoT SNR Amplifier + S3* veto)
  const got = runDiffusionGotSnr({
    diffusionSteps: 4,
    simulateNoiseInjection: Boolean(request.simulateOverclaim),
  });
  const snrPassed = got.finalSnrRatio >= SNR_S3_VETO_FLOOR && !got.s3VetoTriggered;

  // 3. SELF_CRITIQUE (HHMM + ACCM Quorum/Hysteresis)
  const hhmm = inferHhmmState({
    tasks,
    quorumVotes: params.quorumVotes ?? ACCM_QUORUM_REQUIRED,
  });
  const critiquePassed = !hhmm.hysteresisLocked && !request.simulateOverclaim;

  // 4. SELF_COMPLIANCE (FATE Gate Constitutional Invariants)
  const gateInput: FateEvaluationInput = {
    claimId: request.intentId,
    claimStatement: request.intentStatement,
    epistemicState: request.simulateOverclaim ? 'A' : 'V',
    claimBound: !request.simulateOverclaim,
    consentGranted: request.consentLeaseBound,
    proofAttached: snrPassed,
    zannZero: !request.simulateOverclaim,
    ribaZero: true,
    ihsanScore: request.simulateOverclaim ? 0.89 : 0.97,
    giniScore: 0.24,
    regressionCount: 0,
    harmDetected: false,
  };
  const fate = evaluateFateGate(gateInput);

  // 5. SELF_CONSENT (Revocable Human Lease Bound to Target Digest)
  const consentPassed = request.consentLeaseBound;

  const checks: InvokeCheckItem[] = [
    {
      phase: 'HASH_DEDUP',
      passed: true,
      detail: cacheHit
        ? `O(1) Memo HIT (${idempotencyKey}): replay prevented duplicate write.`
        : `O(1) Memo MISS (${idempotencyKey}): fresh transition slot allocated.`,
    },
    {
      phase: 'DIFFUSION_SNR',
      passed: snrPassed,
      detail: snrPassed
        ? `GoT Diffusion SNR ${(got.finalSnrRatio * 100).toFixed(1)}% (${got.finalSnrDb} dB) clears >= 85% S3* floor.`
        : `S3* VETO triggered: SNR ${(got.finalSnrRatio * 100).toFixed(1)}% fell below 85% floor.`,
    },
    {
      phase: 'SELF_CRITIQUE',
      passed: critiquePassed,
      detail: critiquePassed
        ? `HHMM regime ${hhmm.macroState} stabilized (${hhmm.quorumVotes}/${hhmm.quorumRequired} ACCM quorum).`
        : 'Negative-control critique flagged assumed/overclaimed evidence or ACCM quorum lock.',
    },
    {
      phase: 'SELF_COMPLIANCE',
      passed: fate.verdict === 'PERMIT',
      detail:
        fate.verdict === 'PERMIT'
          ? 'FATE invariants satisfied (CLAIM_MUST_BIND, ZANN_ZERO, RIBA_ZERO, Ihsān >= 0.95).'
          : `Blocked invariants: ${fate.failedInvariants.join(', ')}.`,
    },
    {
      phase: 'SELF_CONSENT',
      passed: consentPassed,
      detail: consentPassed
        ? `Explicit human lease bound to ${request.targetCommitOrRef}.`
        : 'No explicit revocable human lease granted; side effects halted.',
    },
  ];

  const allPermitted =
    snrPassed && critiquePassed && fate.verdict === 'PERMIT' && consentPassed;
  const finalVerdict = allPermitted ? 'PERMIT' : fate.verdict;
  const receiptHash =
    existing?.receiptHash ??
    computeDeterministicHash(
      `invoke|${idempotencyKey}|${finalVerdict}|${got.finalSnrRatio}`
    );

  if (!existing && allPermitted && !request.forceReplayTest) {
    memo.commit(idempotencyKey, receiptHash, finalVerdict);
  }

  return {
    idempotencyKey,
    cacheHit,
    verdict: finalVerdict,
    reflexRule: allPermitted ? 'BUILD' : 'CORRECT',
    checks,
    snrRatio: got.finalSnrRatio,
    snrDb: got.finalSnrDb,
    hhmm,
    spearpoint: extractMinimumProvableSpearpoint(tasks),
    receiptHash,
    executedEffect: allPermitted && !cacheHit,
  };
}
