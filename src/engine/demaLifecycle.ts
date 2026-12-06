import {
  INITIAL_GATE_INPUT,
  INITIAL_NODE0_TASKS,
  INITIAL_RECEIPTS,
} from '../data/node0SeedData.ts';
import type {
  AccmWorldModel,
  AskTurn,
  BondedPersona,
  Node0FullState,
  NodeTask,
  OnboardingState,
  PersonaTemperament,
  ReceiptEntry,
  VoiceBindingMode,
} from '../types/bizra.ts';
import type { PrivacyClass } from './canonicalCodec.ts';
import { computeDeterministicHash, GENESIS_ZERO_SHA256 } from './fateGate.ts';
import {
  buildGenesisRootEnvelope,
  GALAXY_ZFOLD6_COMPANION,
} from './genesisCanon.ts';
import { LIVE_NODE0_RUNTIME, TITAN_18_HX_SPEC } from './hostSubstrate.ts';
import { createInitialLoopState } from './loopOrchestrator.ts';
import {
  createStagedOutboxAction,
  ingestUserDocument,
} from './memoryVault.ts';
import {
  decomposeAndSynthesizeCompoundAsk,
  migrateSeasonKnowledgeAcrossUpgrade,
} from './raslLifecycle.ts';

export const DEFAULT_BONDED_PERSONA: BondedPersona = {
  id: 'dema-node0-bond-01',
  name: 'DEMA',
  ownerHandle: 'm.beshr@bizra.info',
  nodeName: 'Bizra-Node0',
  hostHardware: `${TITAN_18_HX_SPEC.deviceModel} · RTX 4090 16 GB · 128 GB DDR5`,
  companionDevice: `${GALAXY_ZFOLD6_COMPANION.model} (Companion of Node0, NOT Node1)`,
  defaultPrivacyClass: 'PRIVATE_LOCAL',
  archetype: 'PAT-7 Scribe × PAT-2 Extractor Sovereign Face',
  temperament: 'CONSTITUTIONAL',
  voiceMode: 'HARU_4B_DUPLEX',
  ihsanFloor: 0.95,
  giniCap: 0.35,
  bondStatus: 'PROVISIONAL',
  signatureHash: computeDeterministicHash(
    'PROVISIONAL|m.beshr@bizra.info|Bizra-Node0|DEMA'
  ),
  bondedAt: null,
  cognitiveWeights: {
    verifyRigour: 0.96,
    latencyBudgetMs: 250,
    proactiveThreshold: 0.85,
  },
};

export const DEFAULT_ONBOARDING_STATE: OnboardingState = {
  completed: false,
  currentStep: 1,
  checklist: {
    identityBound: true,
    personaCalibrated: false,
    covenantSigned: false,
    genesisSealed: false,
  },
  completedAt: null,
};

export const INITIAL_ASK_HISTORY: AskTurn[] = [
  {
    id: 'ask-seed-0001',
    timestamp: '2026-12-01T14:27:23Z',
    query: 'What is the verified cutover and Node0 closure state right now?',
    answer:
      'Candidate 8f619f7e passed 10,769 unit tests and 10,886 aggregate checks (95.49% lines, 5,977 files staged). Installed ~/.local/bin/dema still points to 60a8bd8f; NODE0_CLOSED remains false until owner cutover, TASK-075.26 live PAT->SAT->FATE replay, and PROD-07 72h soak completion.',
    epistemicState: 'V',
    verdict: 'PERMIT',
    personaMode: 'CONSTITUTIONAL',
    pinned: true,
    providerId: 'cold-extractive',
    modelId: 'cold-extractive',
    citations: [
      {
        id: 'cit-8f619f7e',
        sourceRef: 'RESULT.json (8f619f7e) · sha256:38a8bb0e',
        excerpt:
          '10,769 npm test & 10,886 check PASS; PTY Ask->Pin->Return verified; installed launcher resolves to 60a8bd8f.',
        snrScore: 0.99,
        verified: true,
      },
    ],
  },
];

export const INITIAL_VAULT_DOCUMENTS = [
  ingestUserDocument({
    filename: 'node0-local-model-charter.md',
    mimeType: 'text/markdown',
    timestamp: '2026-12-01T14:00:00Z',
    content: [
      '# BIZRA Node0 Local-First Inference & Voice Charter',
      'Cold Constitution decides every gate permit; Warm Local or Frontier models only explain grounded excerpts.',
      'Primary 100% pure-GPU profile: Gemma 4 12B (Q4_K_M, 9.8 GB) co-resident with Haru-4B voice duplexer (+3.2 GB) at 13.0 GB <= 15.0 GB RTX 4090 ceiling.',
      'Deep Reasoning Hybrid profiles on MSI Titan 18 HX (128 GB DDR5):',
      '- Qwen 3.8 27B + Hugging Face Pi-Loop LoRA Adapter for 2-pass recursive self-critique gain.',
      '- Qwen 4 35B-A3B Sparse MoE (3B active parameters per token) keeping shared attention on GPU and cold FFN experts on DDR5.',
      'Optional cloud frontier providers (Gemini 4 Hydrogen, OpenAI, Anthropic Claude, OpenRouter) execute strictly through server-side proxy env secrets.',
    ].join('\n'),
  }),
];

export const INITIAL_OUTBOX_ACTIONS = [
  createStagedOutboxAction({
    title: 'Cutover Pre-Flight Action Brief (8f619f7e)',
    kind: 'ACTION_BRIEF',
    targetPath: 'outbox/cutover-preflight-8f619f7e.md',
    blastRadius: 'Local brief artifact only (zero side effects on live binary)',
    reversibilityNote: '1-click Rollback clears brief and appends STOP receipt to WAL.',
    artifactContent: [
      '# Staged Node0 Cutover Pre-Flight Brief',
      '- Candidate: 8f619f7e (10,769 unit tests · 95.49% lines)',
      '- Live Launcher: 60a8bd8f -> awaiting steward explicit execution',
      '- Next Bounded Spearpoint: Complete TASK-075.26 live PAT->SAT->FATE replay and soak PROD-07.',
    ].join('\n'),
    sourceAskId: 'ask-seed-0001',
    timestamp: '2026-12-01T14:27:23Z',
  }),
];

export function buildInitialFullState(): Node0FullState {
  return {
    version: 1,
    onboarding: DEFAULT_ONBOARDING_STATE,
    persona: DEFAULT_BONDED_PERSONA,
    tasks: INITIAL_NODE0_TASKS,
    receipts: INITIAL_RECEIPTS,
    gateInput: INITIAL_GATE_INPUT,
    model: createInitialLoopState(
      INITIAL_NODE0_TASKS[0].id,
      INITIAL_NODE0_TASKS
    ),
    askHistory: INITIAL_ASK_HISTORY,
    genesisRoot: buildGenesisRootEnvelope({
      ownerHandle: DEFAULT_BONDED_PERSONA.ownerHandle,
      nodeName: DEFAULT_BONDED_PERSONA.nodeName,
      hardwareLabel: DEFAULT_BONDED_PERSONA.hostHardware,
      companionModel: GALAXY_ZFOLD6_COMPANION.model,
      consumed: false,
      sealedAt: null,
    }),
    vaultDocuments: INITIAL_VAULT_DOCUMENTS,
    outboxActions: INITIAL_OUTBOX_ACTIONS,
    selectedModelId: 'gemma4-12b-local',
  };
}

export interface OnboardingStepValidation {
  valid: boolean;
  error: string | null;
}

export function validateOnboardingStep(params: {
  step: 1 | 2 | 3 | 4;
  ownerHandle: string;
  nodeName: string;
  personaName: string;
  covenantSigned: boolean;
}): OnboardingStepValidation {
  if (params.step === 1) {
    if (!params.ownerHandle.trim() || !params.nodeName.trim()) {
      return {
        valid: false,
        error:
          'Both Human Node Handle and Sovereign Node Name are required before advancing.',
      };
    }
  }
  if (params.step === 2) {
    if (!params.personaName.trim()) {
      return {
        valid: false,
        error: 'Bonded Persona Name cannot be empty (e.g. DEMA).',
      };
    }
  }
  if (params.step === 3 && !params.covenantSigned) {
    return {
      valid: false,
      error:
        'Constitutional Covenant acknowledgement (ZANN_ZERO, Ihsān >= 0.95, Four Rules) is mandatory.',
    };
  }
  return { valid: true, error: null };
}

export function commissionBondedPersona(params: {
  ownerHandle: string;
  nodeName: string;
  personaName: string;
  temperament: PersonaTemperament;
  voiceMode: VoiceBindingMode;
  companionDevice?: string;
  defaultPrivacyClass?: PrivacyClass;
  verifyRigour: number;
  latencyBudgetMs: number;
  proactiveThreshold: number;
  covenantSigned: boolean;
  receipts: ReceiptEntry[];
  model: AccmWorldModel;
  timestamp: string;
}): {
  persona: BondedPersona;
  onboarding: OnboardingState;
  newReceipt: ReceiptEntry | null;
  nextModel: AccmWorldModel;
  error: string | null;
} {
  const cleanHandle = params.ownerHandle.trim();
  const cleanNode = params.nodeName.trim();
  const cleanPersona = params.personaName.trim();

  if (!cleanHandle || !cleanNode || !cleanPersona || !params.covenantSigned) {
    return {
      persona: DEFAULT_BONDED_PERSONA,
      onboarding: DEFAULT_ONBOARDING_STATE,
      newReceipt: null,
      nextModel: params.model,
      error:
        'Cannot seal sovereign bond: handle, node name, persona name, and explicit covenant signature are required.',
    };
  }

  const companionDevice =
    params.companionDevice?.trim() ||
    `${GALAXY_ZFOLD6_COMPANION.model} (Companion of Node0, NOT Node1)`;
  const defaultPrivacyClass = params.defaultPrivacyClass ?? 'PRIVATE_LOCAL';

  const signatureHash = computeDeterministicHash(
    `GENESIS_BOND|${cleanHandle}|${cleanNode}|${cleanPersona}|${params.temperament}|${params.voiceMode}|${companionDevice}`
  );

  const persona: BondedPersona = {
    id: `bond-${signatureHash.slice(7, 15)}`,
    name: cleanPersona,
    ownerHandle: cleanHandle,
    nodeName: cleanNode,
    hostHardware: `${TITAN_18_HX_SPEC.deviceModel} · RTX 4090 16 GB · 128 GB DDR5`,
    companionDevice,
    defaultPrivacyClass,
    archetype: 'PAT-7 Scribe × PAT-2 Extractor Sovereign Face',
    temperament: params.temperament,
    voiceMode: params.voiceMode,
    ihsanFloor: 0.95,
    giniCap: 0.35,
    bondStatus: 'BONDED',
    signatureHash,
    bondedAt: params.timestamp,
    cognitiveWeights: {
      verifyRigour: Number(Math.max(0.9, Math.min(1, params.verifyRigour)).toFixed(2)),
      latencyBudgetMs: Math.max(100, Math.min(1000, params.latencyBudgetMs)),
      proactiveThreshold: Number(
        Math.max(0.75, Math.min(0.99, params.proactiveThreshold)).toFixed(2)
      ),
    },
  };

  const onboarding: OnboardingState = {
    completed: true,
    currentStep: 4,
    checklist: {
      identityBound: true,
      personaCalibrated: true,
      covenantSigned: true,
      genesisSealed: true,
    },
    completedAt: params.timestamp,
  };

  const seq = params.receipts.length + 1;
  const prevHash =
    params.receipts.length > 0
      ? params.receipts[0].receiptHash
      : GENESIS_ZERO_SHA256;
  const receiptHash = computeDeterministicHash(
    `${seq}|${cleanNode}|GATE_CHECK|PERMIT|${prevHash}|${signatureHash}`
  );

  const newReceipt: ReceiptEntry = {
    id: `rcpt-${String(seq).padStart(4, '0')}`,
    sequence: seq,
    timestamp: params.timestamp,
    taskId: 'GENESIS-BOND',
    station: 'GATE_CHECK',
    verdict: 'PERMIT',
    reflexRule: 'BUILD',
    epistemicState: 'V',
    ihsanScore: Math.max(0.96, persona.cognitiveWeights.verifyRigour),
    prevHash,
    receiptHash,
    sigAlg: 'ed25519-sim-v0.2',
    privacyClass: 'LOCAL_PROOF',
    evidenceLocality: 'LOCAL',
    blockFamily: 'IDENTITY_ANCHOR',
    summary: `Sovereign genesis bond sealed between ${cleanHandle} (${cleanNode} + ${companionDevice}) and ${cleanPersona} [${params.temperament} / ${params.voiceMode}] (${signatureHash.slice(0, 22)}...).`,
  };

  const nextModel: AccmWorldModel = {
    ...params.model,
    epistemicBeliefs: {
      ...params.model.epistemicBeliefs,
      V: params.model.epistemicBeliefs.V + 1,
    },
    policyCalibration: {
      ...params.model.policyCalibration,
      selfConsistencyScore: Math.min(
        1,
        Number((params.model.policyCalibration.selfConsistencyScore + 0.01).toFixed(3))
      ),
    },
  };

  return {
    persona,
    onboarding,
    newReceipt,
    nextModel,
    error: null,
  };
}

/**
 * Deterministic extractive Ask -> Pin -> Return query handler grounded strictly in
 * Node0 seed tasks, HyperGraph evidence, Golden Gems, and Hardware specs (ZANN_ZERO),
 * with Trilogy Compound-Intent Completeness & Cold/Warm Truth Contract enforcement.
 */
export function runDemaExtractiveAsk(params: {
  query: string;
  persona: BondedPersona;
  tasks: NodeTask[];
  receipts: ReceiptEntry[];
  timestamp: string;
}): AskTurn {
  return decomposeAndSynthesizeCompoundAsk(params);
}

/**
 * A³RE Release Cutover Migration: Knowledge continuity != Execution authority continuity.
 * Preserves Season history and pinned asks while explicitly invalidating prior bond consent.
 */
export function upgradeNode0SeasonRelease(params: {
  persona: BondedPersona;
  onboarding: OnboardingState;
  askHistory: AskTurn[];
  fromCommit: string;
  toCommit: string;
  timestamp: string;
}) {
  const { migration, preservedAskHistory } = migrateSeasonKnowledgeAcrossUpgrade({
    fromCommit: params.fromCommit,
    toCommit: params.toCommit,
    askHistory: params.askHistory,
    priorConsentGranted: params.onboarding.checklist.covenantSigned,
    timestamp: params.timestamp,
  });

  const revalidationPersona: BondedPersona = {
    ...params.persona,
    bondStatus: 'PROVISIONAL',
    bondedAt: null,
  };

  const revalidationOnboarding: OnboardingState = {
    ...params.onboarding,
    completed: false,
    currentStep: 3,
    checklist: {
      ...params.onboarding.checklist,
      covenantSigned: false,
    },
    completedAt: null,
  };

  return {
    migration,
    preservedAskHistory,
    revalidationPersona,
    revalidationOnboarding,
  };
}
