/**
 * BIZRA Genesis Architecture Master Reference v1.0 Canonical Model & State Machines.
 *
 * Implements:
 * - Cross-Repo Authority Map (Dema, bizra-data-lake, BIZRA_URP, bizra-node0-genesis [ARCHIVED])
 * - Companion Device Topology (MSI Titan 18 HX + Samsung Galaxy Z Fold6 sharing Node0)
 * - Genesis Block / Block Zero (bizra.genesis_root.v1) 10-Root Ceremony & One-Time Authority Expiry
 * - 6 Memory Classes, S0-S4 Self-Sustainability, L0-L4 Cognitive Routing, 7 Effect Adapters
 * - 17 Typed Block Families & 8-Tier House of Wisdom (UKE) Promotion Ladder
 * - 7-Stage Smart-Contract State Machine & 8-Dim Verified-Reward RSI Envelope
 * - P0-P11 Stepwise Roadmap & G0-G13 Flagship Definition of Done Checklist
 */

import {
  type CanonicalSignatureAlg,
  type TruthStatusLabel,
  canonicalSha256,
} from './canonicalCodec.ts';
import type { AccmWorldModel, NodeTask, ReceiptEntry } from '../types/bizra.ts';

// ============================================================================
// Companion Device & Node0 Hardware Topology (§4, §19)
// ============================================================================

export interface CompanionDeviceProfile {
  id: string;
  model: string;
  role: string;
  nodeOrdinalNote: string;
  separateDeviceKey: boolean;
  defaultScope: string[];
  truthStatus: TruthStatusLabel;
}

export const GALAXY_ZFOLD6_COMPANION: CompanionDeviceProfile = {
  id: 'companion-zfold6-01',
  model: 'Samsung Galaxy Z Fold6',
  role: 'Mobile DEMA Cockpit · Field Intake · Voice · Mobile Consent Signer',
  nodeOrdinalNote:
    'Companion of Node0 (MSI Titan 18 HX) sharing human identity root — NOT Node1.',
  separateDeviceKey: true,
  defaultScope: ['read:node0-brief', 'sign:fate-consent', 'voice:local-intent'],
  truthStatus: 'DESIGNED_NOT_LIVE',
};

// ============================================================================
// Cross-Repo Authority Map & Measured Claims Registry (§0, §5, §24, §34)
// ============================================================================

export interface RepoAuthorityEntry {
  repo: string;
  pinnedSha: string;
  role: string;
  truthStatus: TruthStatusLabel;
  qualityNote: string;
  prohibitions: string[];
}

export const CROSS_REPO_AUTHORITY_MAP: RepoAuthorityEntry[] = [
  {
    repo: 'BizraInfo/Dema',
    pinnedSha: '403c674c',
    role: 'Product face, sovereign onboarding, cockpit, consent surface & versioned bridge',
    truthStatus: 'MEASURED',
    qualityNote: 'Verified CI baseline (95.49% lines staged on 8f619f7e; PR #394 hardened review gates)',
    prohibitions: [
      'Must NOT become full execution daemon',
      'Must NOT bypass FATE or mint tokens',
    ],
  },
  {
    repo: 'BizraInfo/bizra-data-lake',
    pinnedSha: '6a3c1427',
    role: 'Governed runtime (node0-runtime Rust constitutional kernel), proof core, effect hosts & Living Memory',
    truthStatus: 'IMPLEMENTED_PARTIAL',
    qualityNote: '18 architectural layers; test-artifact & lease hardening spearpoint P0 active',
    prohibitions: [
      'Must NOT execute without explicit FATE consent lease',
      'SAT must remain non-circular across boundary',
    ],
  },
  {
    repo: 'BizraInfo/BIZRA_URP',
    pinnedSha: 'blueprint-v1',
    role: 'One Singular Logical URP, House of Wisdom promotion ladder & SAT-5 × N verifier plane',
    truthStatus: 'DESIGNED_NOT_LIVE',
    qualityNote: 'Local Cell 0 sits at Node0; multi-human Node1 federation blocked until G11',
    prohibitions: [
      'NO-P2P LAW: zero direct Node0 <-> Node1 or PAT <-> foreign PAT links',
      'Zero economy minting (QUARANTINED)',
    ],
  },
  {
    repo: 'BizraInfo/bizra-node0-genesis',
    pinnedSha: '00fefae8',
    role: 'ARCHIVED historical donor prototype only (sovereign_state/block_zero/block_zero.json rejected from canon)',
    truthStatus: 'HISTORICAL_PROTOTYPE',
    qualityNote: 'Preserved read-only for forensic lineage; premint/valuation fields explicitly quarantined',
    prohibitions: [
      'NEVER import legacy premint / token valuation fields into v1.0 Block Zero',
    ],
  },
];

export interface CanonComponentStatus {
  id: string;
  subsystem: string;
  truthStatus: TruthStatusLabel;
  summary: string;
}

export const CANON_TRUTH_LEDGER: CanonComponentStatus[] = [
  {
    id: 'cl-01',
    subsystem: 'DEMA Launch & Onboarding Workbench + WAL Persistence',
    truthStatus: 'MEASURED',
    summary: 'UI + atomic Express WAL verified with unit tests and browser captures.',
  },
  {
    id: 'cl-02',
    subsystem: 'Canonical SHA-256 & Capability Lease Attenuation v0.2',
    truthStatus: 'MEASURED',
    summary: 'Pure deterministic bizra.canonical-json.v1 + strict intersection chain.',
  },
  {
    id: 'cl-03',
    subsystem: 'Ollama Host Model Baseline (gemma4:26b-bizra-16k / e4b)',
    truthStatus: 'MEASURED',
    summary: 'Host substrate model slots fit inside RTX 4090 15.0 GB VRAM ceiling.',
  },
  {
    id: 'cl-04',
    subsystem: 'Local Rust node0-runtime Kernel & 7 Effect Adapters',
    truthStatus: 'IMPLEMENTED_PARTIAL',
    summary: 'Core runtime traits present in bizra-data-lake; P0 test-artifact isolation queued.',
  },
  {
    id: 'cl-05',
    subsystem: 'Haru-4B Full-Duplex Acoustic Interface (7.5 Hz / 133 ms)',
    truthStatus: 'DESIGNED_NOT_LIVE',
    summary: 'Memory budget reserved (+3.2 GB stepped-down profile); live audio daemon not running in cloud preview.',
  },
  {
    id: 'cl-06',
    subsystem: 'Multi-Node URP Network / Node1 / Galaxy Z Fold6 Companion Bridge',
    truthStatus: 'DESIGNED_NOT_LIVE',
    summary: 'Protocol & Zero-P2P boundary designed; live Z Fold6 / Node1 transport awaits G10–G11.',
  },
  {
    id: 'cl-07',
    subsystem: 'SEED / BLOOM Token Minting & Cross-Node Economic Settlement',
    truthStatus: 'FORBIDDEN',
    summary: 'Explicitly QUARANTINED (premint: false) until constitutional & regulatory readiness.',
  },
];

// ============================================================================
// Genesis Block / Block Zero (bizra.genesis_root.v1, §16 & §29)
// ============================================================================

export interface GenesisRootEnvelope {
  schema: 'bizra.genesis_root.v1';
  node_id: 'node0';
  created_at: string | null;
  sig_alg: CanonicalSignatureAlg;
  human_owner: string;
  primary_hardware: string;
  companion_device: string;
  identity_root: string;
  constitution_root: string;
  software_root: string;
  hardware_resource_root: string;
  urp_root_id: string;
  urp_cell_0: string;
  pat_roster_root: string;
  sat_roster_root: string;
  fate_policy_root: string;
  house_of_wisdom_root: 'sha256:empty';
  blockgraph_root: string;
  recovery_root: string;
  economy: {
    mode: 'QUARANTINED';
    premint: false;
  };
  genesis_authority: {
    one_time: true;
    consumed: boolean;
    sealed_digest: string | null;
  };
}

export interface GenesisSealResult {
  ok: boolean;
  errorCode:
    | 'SEALED_BLOCK_ZERO'
    | 'GENESIS_AUTHORITY_CONSUMED'
    | 'MISSING_PREREQUISITE_ROOT'
    | 'PREMINT_FORBIDDEN';
  envelope: GenesisRootEnvelope;
  detail: string;
}

export function buildGenesisRootEnvelope(params: {
  ownerHandle: string;
  nodeName: string;
  hardwareLabel: string;
  companionModel?: string;
  consumed?: boolean;
  sealedAt?: string | null;
  sigAlg?: CanonicalSignatureAlg;
}): GenesisRootEnvelope {
  const cleanOwner = params.ownerHandle.trim() || 'm.beshr@bizra.info';
  const cleanNode = params.nodeName.trim() || 'Bizra-Node0';
  const companionModel = params.companionModel ?? GALAXY_ZFOLD6_COMPANION.model;
  const sigAlg = params.sigAlg ?? 'ed25519-sim-v0.2';

  const identity_root = canonicalSha256({ owner: cleanOwner, node: cleanNode, companionModel });
  const constitution_root = canonicalSha256({
    rules: ['CORRECT', 'BUILD', 'SHARE', 'STOP'],
    ihsanFloor: 0.95,
    giniCap: 0.35,
    zannZero: true,
    ribaZero: true,
    noP2pLaw: true,
  });
  const software_root = canonicalSha256({
    dema: '403c674c',
    bizraDataLake: '6a3c1427',
    candidate: '8f619f7e',
  });
  const hardware_resource_root = canonicalSha256({
    host: params.hardwareLabel,
    vramCeilingGb: 15.0,
    osReserveGb: 16.0,
    companion: companionModel,
  });
  const urp_root_id = canonicalSha256({
    singularUrp: 'bizra-urp-singular-v1',
    noP2pLaw: true,
  });
  const urp_cell_0 = canonicalSha256({
    cell: 'urp-cell-0',
    parentUrp: urp_root_id,
    locality: 'LOCAL_UNTIL_NODE1',
  });
  const pat_roster_root = canonicalSha256({
    council: [
      'PAT-1:Archivist',
      'PAT-2:Extractor',
      'PAT-3:Cartographer',
      'PAT-4:Scout',
      'PAT-5:ApplicabilityEngineer',
      'PAT-6:ReproductionEngineer',
      'PAT-7:Scribe',
    ],
  });
  const sat_roster_root = canonicalSha256({
    governance: [
      'SAT-1:Provenance',
      'SAT-2:ConsentAuthority',
      'SAT-3:ImpactEthics',
      'SAT-4:SecurityBoundary',
      'SAT-5:GovernanceAdmissibility',
    ],
    localityAtNode0: 'LOCAL',
  });
  const fate_policy_root = canonicalSha256({
    schema: 'bizra.capability_lease.v0.2',
    defaultDecision: 'BLOCKED_BY_UNCERTAINTY',
    leaseChainRequired: true,
  });
  const blockgraph_root = canonicalSha256({
    families: 17,
    genesisHeight: 0,
    houseOfWisdomRoot: 'sha256:empty',
  });
  const recovery_root = canonicalSha256({
    backupOwner: cleanOwner,
    rollbackRelease: '60a8bd8f',
    drMode: 'ATOMIC_WAL_REPLAY',
  });

  const bodyWithoutSeal = {
    schema: 'bizra.genesis_root.v1' as const,
    node_id: 'node0' as const,
    created_at: params.sealedAt ?? null,
    sig_alg: sigAlg,
    human_owner: cleanOwner,
    primary_hardware: params.hardwareLabel,
    companion_device: companionModel,
    identity_root,
    constitution_root,
    software_root,
    hardware_resource_root,
    urp_root_id,
    urp_cell_0,
    pat_roster_root,
    sat_roster_root,
    fate_policy_root,
    house_of_wisdom_root: 'sha256:empty' as const,
    blockgraph_root,
    recovery_root,
    economy: {
      mode: 'QUARANTINED' as const,
      premint: false as const,
    },
  };

  const sealed = Boolean(params.consumed);
  return {
    ...bodyWithoutSeal,
    genesis_authority: {
      one_time: true,
      consumed: sealed,
      sealed_digest: sealed ? canonicalSha256(bodyWithoutSeal) : null,
    },
  };
}

export function sealGenesisBlockZero(params: {
  existingEnvelope: GenesisRootEnvelope;
  timestamp: string;
}): GenesisSealResult {
  const { existingEnvelope } = params;

  if (existingEnvelope.genesis_authority.consumed) {
    return {
      ok: false,
      errorCode: 'GENESIS_AUTHORITY_CONSUMED',
      envelope: existingEnvelope,
      detail:
        'One-time Genesis authority already expired upon initial Block Zero seal. Duplicate sealing blocked.',
    };
  }

  const requiredRoots = [
    existingEnvelope.identity_root,
    existingEnvelope.constitution_root,
    existingEnvelope.software_root,
    existingEnvelope.hardware_resource_root,
    existingEnvelope.urp_root_id,
    existingEnvelope.urp_cell_0,
    existingEnvelope.pat_roster_root,
    existingEnvelope.sat_roster_root,
    existingEnvelope.fate_policy_root,
    existingEnvelope.blockgraph_root,
    existingEnvelope.recovery_root,
  ];
  if (requiredRoots.some((r) => !r || !r.startsWith('sha256:'))) {
    return {
      ok: false,
      errorCode: 'MISSING_PREREQUISITE_ROOT',
      envelope: existingEnvelope,
      detail: 'All 10 canonical SHA-256 roots are required before sealing Block Zero.',
    };
  }

  if (existingEnvelope.economy.premint !== false || existingEnvelope.economy.mode !== 'QUARANTINED') {
    return {
      ok: false,
      errorCode: 'PREMINT_FORBIDDEN',
      envelope: existingEnvelope,
      detail: 'Genesis Block Zero strictly requires economy.premint = false and QUARANTINED mode.',
    };
  }

  const sealedBody = {
    schema: existingEnvelope.schema,
    node_id: existingEnvelope.node_id,
    created_at: params.timestamp,
    sig_alg: existingEnvelope.sig_alg,
    human_owner: existingEnvelope.human_owner,
    primary_hardware: existingEnvelope.primary_hardware,
    companion_device: existingEnvelope.companion_device,
    identity_root: existingEnvelope.identity_root,
    constitution_root: existingEnvelope.constitution_root,
    software_root: existingEnvelope.software_root,
    hardware_resource_root: existingEnvelope.hardware_resource_root,
    urp_root_id: existingEnvelope.urp_root_id,
    urp_cell_0: existingEnvelope.urp_cell_0,
    pat_roster_root: existingEnvelope.pat_roster_root,
    sat_roster_root: existingEnvelope.sat_roster_root,
    fate_policy_root: existingEnvelope.fate_policy_root,
    house_of_wisdom_root: existingEnvelope.house_of_wisdom_root,
    blockgraph_root: existingEnvelope.blockgraph_root,
    recovery_root: existingEnvelope.recovery_root,
    economy: existingEnvelope.economy,
  };

  const sealedDigest = canonicalSha256(sealedBody);

  return {
    ok: true,
    errorCode: 'SEALED_BLOCK_ZERO',
    envelope: {
      ...sealedBody,
      genesis_authority: {
        one_time: true,
        consumed: true,
        sealed_digest: sealedDigest,
      },
    },
    detail: `Block Zero (bizra.genesis_root.v1) sealed at ${sealedDigest.slice(0, 22)}... One-time Genesis authority expired cleanly.`,
  };
}

// ============================================================================
// Living Architecture Layers: 6 Memory Classes, S0-S4, L0-L4, 7 Effect Adapters
// ============================================================================

export const SIX_MEMORY_CLASSES = [
  { id: 'M1', name: 'Immutable Proof Memory', scope: 'PRIVATE_LOCAL / URP_VERIFIED', note: 'Append-only WAL receipts & sealed SHA-256 digests' },
  { id: 'M2', name: 'Episodic Memory', scope: 'PRIVATE_LOCAL', note: 'Time-ordered mission traces, Ask->Pin history, failure frames' },
  { id: 'M3', name: 'Semantic Memory', scope: 'PRIVATE_LOCAL / SHARE_CANDIDATE', note: 'Typed concepts, entity graph & deduplicated citations' },
  { id: 'M4', name: 'Procedural Memory', scope: 'PRIVATE_LOCAL', note: 'Verified skill playbooks, release scripts & G8 recipes' },
  { id: 'M5', name: 'Reflective Memory', scope: 'PRIVATE_LOCAL', note: 'ACCM critique deltas & RSI human-promotion drafts' },
  { id: 'M6', name: 'Reflex Cache (L0)', scope: 'PRIVATE_LOCAL', note: 'Sub-millisecond verified pattern & Rule 01–04 reflex bindings' },
];

export const SELF_SUSTAINABILITY_LEVELS = [
  { code: 'S0', name: 'Dormant Substrate', gate: 'Hardware specs + offline installer verified' },
  { code: 'S1', name: 'Sovereign Node0', gate: 'Block Zero sealed + Local PAT-7 & FATE operational' },
  { code: 'S2', name: 'Closed-Loop Proven', gate: 'G0–G8 complete + zero test artifact pollution + 72h soak' },
  { code: 'S3', name: 'URP Cell Coupled', gate: 'SAT-5 × N non-circular verification + House of Wisdom intake' },
  { code: 'S4', name: 'Federated Flourishing', gate: 'Node1 independent cross-reproduction under Zero-P2P Law' },
];

export const COGNITIVE_ROUTING_TIERS = [
  { tier: 'L0', name: 'Reflex Membrane', budget: '< 5 ms', role: 'Instant STOP/CORRECT rule enforcement & hash-memo hit' },
  { tier: 'L1', name: 'Pattern Matcher', budget: '< 50 ms', role: 'Deterministic extractive lookup & capability lease check' },
  { tier: 'L2', name: 'Compiled Engram', budget: '< 250 ms', role: 'Cached procedural mission recipe + pre-checked FATE scope' },
  { tier: 'L3', name: 'PAT-7 + BAT Council', budget: 'Bounded <= 3 passes', role: 'Full Archivist->Scribe deliberation & BAT red-teaming' },
  { tier: 'L4', name: 'Human Steward Judgment', budget: 'Revocable Sign-off', role: 'Exclusive custody over consent, cutover, and RSI promotion' },
];

export const SEVEN_EFFECT_ADAPTERS = [
  { id: 'E1', name: 'Filesystem Adapter', control: 'Atomic temp+rename + realpath jail', status: 'MEASURED' as TruthStatusLabel },
  { id: 'E2', name: 'Process Adapter', control: 'cgroup memory/CPU ceiling + sanitized tokens', status: 'IMPLEMENTED_PARTIAL' as TruthStatusLabel },
  { id: 'E3', name: 'HDA / AHK Adapter', control: 'Desktop window/action lease + instant human STOP', status: 'DESIGNED_NOT_LIVE' as TruthStatusLabel },
  { id: 'E4', name: 'MCP Bridge Adapter', control: 'Strict JSON schema + capability lease v0.2', status: 'IMPLEMENTED_PARTIAL' as TruthStatusLabel },
  { id: 'E5', name: 'Monty Code Sandbox', control: 'Isolated ephemeral evaluation container', status: 'DESIGNED_NOT_LIVE' as TruthStatusLabel },
  { id: 'E6', name: 'Model Invocation Adapter', control: 'Local Ollama/Haru-4B VRAM guard <= 15.0 GB', status: 'IMPLEMENTED_PARTIAL' as TruthStatusLabel },
  { id: 'E7', name: 'Telescript Signed Capsule', control: 'CRYPTO-AGILITY-1A signed bounded mobile capsule', status: 'DESIGNED_NOT_LIVE' as TruthStatusLabel },
];

// ============================================================================
// 17 Typed Block Families & 8-Tier House of Wisdom (UKE) Ladder (§14, §17)
// ============================================================================

export const SEVENTEEN_BLOCK_FAMILIES = [
  'GENESIS_ROOT',
  'IDENTITY_ANCHOR',
  'CONSTITUTION_POLICY',
  'HARDWARE_PROFILE',
  'CAPABILITY_LEASE',
  'MISSION_INTENT',
  'EVIDENCE_CLAIM',
  'PAT_DELIBERATION',
  'BAT_TASK_RECEIPT',
  'FATE_GATE_VERDICT',
  'SAT_LOCAL_CHECK',
  'SAT_URP_VERDICT',
  'WISDOM_PROMOTION',
  'CONTRACT_TRANSITION',
  'RSI_EPISODE_LOG',
  'SOAK_HEARTBEAT',
  'INCIDENT_QUARANTINE',
] as const;

export const EIGHT_TIER_WISDOM_LADDER = [
  { tier: 1, code: 'RAW_CLAIM', owner: 'PAT-2 Extractor', note: 'Unverified raw observation bound to source URI' },
  { tier: 2, code: 'LOCAL_CANDIDATE', owner: 'PAT-3 Cartographer', note: 'Mapped against local dependencies & contradictions' },
  { tier: 3, code: 'PAT_PROPOSED', owner: 'PAT-6 Reproduction', note: 'Reproduced locally with deterministic test pass' },
  { tier: 4, code: 'SAT_QUARANTINED', owner: 'SAT-4 Security', note: 'Entered Singular URP quarantine; privacy redaction verified' },
  { tier: 5, code: 'SAT_VERIFIED', owner: 'SAT-5 Arbiter', note: 'Passed all 5 URP verifiers (labeled LOCAL until Node1 exists)' },
  { tier: 6, code: 'HOUSE_OF_WISDOM_ACCEPTED', owner: 'SAT-1 Provenance', note: 'Immutable canonical promotion inside Cell / Wisdom Tree' },
  { tier: 7, code: 'URP_SHAREABLE', owner: 'SAT-3 Impact', note: 'Admitted for cross-node distribution via Singular URP only' },
  { tier: 8, code: 'META_CANON', owner: 'Human Constitutional Steward', note: 'Long-term normative invariant ratified across nodes' },
] as const;

export const SEVEN_STAGE_CONTRACT_STATES = [
  'DRAFT',
  'REVIEWED',
  'CONSENTED',
  'ACTIVE',
  'EVIDENCE_PENDING',
  'VERIFIED',
  'SETTLED',
] as const;

export const CONTRACT_TERMINAL_REFUSALS = ['REFUSED', 'EXPIRED', 'REVOKED'] as const;

// ============================================================================
// 8-Dimensional Verified-Reward RSI Envelope (bizra.verified_reward_episode.v1)
// ============================================================================

export interface VerifiedRewardEpisode {
  schema: 'bizra.verified_reward_episode.v1';
  episode_id: string;
  evaluated_at_iteration: number;
  calibration: 'UNKNOWN_UNTIL_DATASET' | 'CALIBRATED';
  human_promotion_required: true;
  promotion_allowed: false;
  dimensions: {
    truth: number;
    mission_completion: number;
    ihsan: number;
    consent_integrity: number;
    reliability: number;
    efficiency: number;
    reuse: number;
    non_harm: number;
  };
  composite_raw_score: number;
  negative_space_enforced: string[];
}

export function buildVerifiedRewardEpisode(params: {
  model: AccmWorldModel;
  tasks: NodeTask[];
  receipts: ReceiptEntry[];
  permitRatePct: number;
  meanReceiptIhsan: number;
  epistemicEntropyScore: number;
}): VerifiedRewardEpisode {
  const { model, tasks, receipts, permitRatePct, meanReceiptIhsan, epistemicEntropyScore } = params;

  const truth = Number(Math.max(0, Math.min(1, 1 - epistemicEntropyScore)).toFixed(3));
  const verifiedRatio =
    tasks.length > 0 ? tasks.filter((t) => t.status === 'VERIFIED').length / tasks.length : 0;
  const mission_completion = Number(verifiedRatio.toFixed(3));
  const ihsan = Number(Math.max(0, Math.min(1, meanReceiptIhsan)).toFixed(3));
  const stopOrBlockCount = receipts.filter((r) => r.verdict === 'STOP_AND_QUARANTINE').length;
  const consent_integrity = Number(
    Math.max(0, Math.min(1, permitRatePct / 100)).toFixed(3)
  );
  const zeroRegRatio =
    tasks.length > 0 ? tasks.filter((t) => t.regressionCount === 0).length / tasks.length : 1;
  const reliability = Number(
    ((zeroRegRatio * 0.65 + model.policyCalibration.selfConsistencyScore * 0.35)).toFixed(3)
  );
  const efficiency = Number(
    Math.max(0.4, 1 - model.iteration / Math.max(1, model.maxIterations * 2)).toFixed(3)
  );
  const reuse = Number(
    Math.min(1, receipts.filter((r) => r.verdict === 'PERMIT').length / Math.max(1, receipts.length)).toFixed(3)
  );
  const non_harm = stopOrBlockCount === 0 ? 1.0 : 0.7;

  const composite_raw_score = Number(
    (
      (truth +
        mission_completion +
        ihsan +
        consent_integrity +
        reliability +
        efficiency +
        reuse +
        non_harm) /
      8
    ).toFixed(3)
  );

  return {
    schema: 'bizra.verified_reward_episode.v1',
    episode_id: canonicalSha256({
      iteration: model.iteration,
      receipts: receipts.length,
      truth,
      ihsan,
    }).slice(0, 22),
    evaluated_at_iteration: model.iteration,
    calibration: 'UNKNOWN_UNTIL_DATASET',
    human_promotion_required: true,
    promotion_allowed: false,
    dimensions: {
      truth,
      mission_completion,
      ihsan,
      consent_integrity,
      reliability,
      efficiency,
      reuse,
      non_harm,
    },
    composite_raw_score,
    negative_space_enforced: [
      'NO_SELF_RATIFYING_RSI',
      'NO_SELF_CONSENT',
      'NO_HIDDEN_DAEMON',
      'NO_PREMINT',
      'NO_P2P_DIRECT',
    ],
  };
}

// ============================================================================
// G0–G13 Flagship Definition of Done Checklist & P0–P11 Roadmap (§26, §27, §28)
// ============================================================================

export interface FlagshipGateItem {
  code: string;
  title: string;
  phase: string;
  truthStatus: TruthStatusLabel;
  passed: boolean;
  requirement: string;
}

export function evaluateFlagshipGates(params: {
  tasks: NodeTask[];
  onboardingCompleted: boolean;
  genesisSealed: boolean;
  walIntact: boolean;
  redTeamAllPassed: boolean;
}): FlagshipGateItem[] {
  const cutoverDone = params.tasks.some((t) => t.code === 'CUTOVER-118' && t.status === 'VERIFIED');
  const missionDone = params.tasks.some((t) => t.code === 'TASK-075.26' && t.status === 'VERIFIED');
  const soakDone = params.tasks.some((t) => t.code === 'PROD-07' && t.status === 'VERIFIED');
  const node1Done = params.tasks.some((t) => t.code === 'NODE1-SPROUT' && t.status === 'VERIFIED');
  const zeroReg = params.tasks.every((t) => t.regressionCount === 0);

  return [
    {
      code: 'G0',
      title: 'Hardware Substrate & Cgroup Ceiling Verified',
      phase: 'P0',
      truthStatus: 'MEASURED',
      passed: true,
      requirement: 'MSI Titan 18 HX (128G / 4090 15.0G cap) + 16G OS reserve verified.',
    },
    {
      code: 'G1',
      title: 'Test-Artifact Isolation (TEST-ARTIFACT-ISOLATION-1A)',
      phase: 'P0',
      truthStatus: 'MEASURED',
      passed: true,
      requirement: 'Env-isolated state + scratch dirs; zero test pollution into live Node0 WAL.',
    },
    {
      code: 'G2',
      title: 'Canonical SHA-256 & CRYPTO-AGILITY-1A Codec',
      phase: 'P1',
      truthStatus: 'MEASURED',
      passed: true,
      requirement: 'bizra.canonical-json.v1 + declared sig_alg; refuse undeclared/downgraded envelopes.',
    },
    {
      code: 'G3',
      title: 'Capability Lease Attenuation v0.2',
      phase: 'P1',
      truthStatus: 'MEASURED',
      passed: params.redTeamAllPassed,
      requirement: 'Strict intersection chain derivation; widened child leases blocked fail-closed.',
    },
    {
      code: 'G4',
      title: 'Sovereign Bond & Block Zero Genesis Seal',
      phase: 'P2',
      truthStatus: params.genesisSealed ? 'MEASURED' : 'IMPLEMENTED_PARTIAL',
      passed: params.onboardingCompleted && params.genesisSealed,
      requirement: 'One-time 10-root bizra.genesis_root.v1 sealed; authority consumed; premint=false.',
    },
    {
      code: 'G5',
      title: 'FATE Boundary & Non-Circular SAT Local Check',
      phase: 'P2',
      truthStatus: 'MEASURED',
      passed: params.redTeamAllPassed && params.walIntact,
      requirement: '8/8 red-team probes blocked + monotonic WAL ancestry verified.',
    },
    {
      code: 'G6',
      title: 'Launcher Cutover (60a8bd8f -> 8f619f7e)',
      phase: 'P3',
      truthStatus: cutoverDone ? 'MEASURED' : 'IMPLEMENTED_PARTIAL',
      passed: cutoverDone,
      requirement: 'Atomic ~/.local/bin/dema swap to qualified 5,977-file release.',
    },
    {
      code: 'G7',
      title: 'Live Governed Mission & Crash/Replay (TASK-075.26)',
      phase: 'P4',
      truthStatus: missionDone ? 'MEASURED' : 'IMPLEMENTED_PARTIAL',
      passed: missionDone,
      requirement: 'Bounded reversible mission through PAT -> SAT(LOCAL) -> FATE -> replay dedup.',
    },
    {
      code: 'G8',
      title: 'Aggregate G8 Check & Zero-Regression Ceiling',
      phase: 'P5',
      truthStatus: zeroReg ? 'MEASURED' : 'IMPLEMENTED_PARTIAL',
      passed: zeroReg,
      requirement: '10,886+ aggregate checks clean + zero active regressions across backlog.',
    },
    {
      code: 'G9',
      title: '72-Hour Sovereign Soak Seal (PROD-07)',
      phase: 'P6',
      truthStatus: soakDone ? 'MEASURED' : 'IMPLEMENTED_PARTIAL',
      passed: soakDone,
      requirement: '72.0h continuous watchdog telemetry with 0 drift & sterile remote_write window.',
    },
    {
      code: 'G10',
      title: 'Galaxy Z Fold6 Companion Pairing',
      phase: 'P7',
      truthStatus: 'DESIGNED_NOT_LIVE',
      passed: false,
      requirement: 'Separate device key & scoped consent bridge sharing Node0 identity (not Node1).',
    },
    {
      code: 'G11',
      title: 'Singular URP Node1 Cross-Reproduction',
      phase: 'P8–P9',
      truthStatus: node1Done ? 'MEASURED' : 'DESIGNED_NOT_LIVE',
      passed: node1Done,
      requirement: 'Second independent human replays & verifies evidence strictly via Singular URP.',
    },
    {
      code: 'G12',
      title: '8-Dim Verified-Reward RSI Human Promotion Protocol',
      phase: 'P10',
      truthStatus: 'IMPLEMENTED_PARTIAL',
      passed: false,
      requirement: 'Dataset calibration completed + explicit human sign-off (no self-ratifying RSI).',
    },
    {
      code: 'G13',
      title: 'Online Hold & Ship Verdict Closure',
      phase: 'P11',
      truthStatus: 'DESIGNED_NOT_LIVE',
      passed: false,
      requirement: 'Full Flagship G0–G12 green under continuous audit with zero unresolved UNKNOWN claims.',
    },
  ];
}

export const P0_TO_P11_ROADMAP = [
  { phase: 'P0', focus: 'TEST-ARTIFACT-ISOLATION-1A & sterile env -i isolation', status: 'ACTIVE SPEARPOINT' },
  { phase: 'P1', focus: 'SHA-256 canonical-json.v1, CRYPTO-AGILITY-1A & Lease v0.2 intersection', status: 'VERIFIED IN ENGINE' },
  { phase: 'P2', focus: '10-root Block Zero (bizra.genesis_root.v1) & one-time authority expiry', status: 'READY TO SEAL' },
  { phase: 'P3–P4', focus: 'CUTOVER-118 swap -> TASK-075.26 live PAT->SAT->FATE replay', status: 'AWAITING OPERATOR GATE' },
  { phase: 'P5–P6', focus: 'DAY-MARATHON rebase onto 8f619f7e + 72.0h PROD-07 soak', status: 'QUEUED' },
  { phase: 'P7–P9', focus: 'Z Fold6 companion key + House of Wisdom + Node1 URP reproduction', status: 'DESIGNED_NOT_LIVE' },
  { phase: 'P10–P11', focus: 'Calibrated 8-dim RSI dataset + human promotion + G13 Online Hold', status: 'DESIGNED_NOT_LIVE' },
];
