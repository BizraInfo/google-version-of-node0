import {
  HIDDEN_GOLDEN_GEMS,
  INITIAL_GATE_INPUT,
  INITIAL_NODE0_TASKS,
  INITIAL_RECEIPTS,
} from '../data/node0SeedData';
import type {
  AccmWorldModel,
  AskCitation,
  AskTurn,
  BondedPersona,
  Node0FullState,
  NodeTask,
  OnboardingState,
  PersonaTemperament,
  ReceiptEntry,
  VoiceBindingMode,
} from '../types/bizra';
import { NODE0_HYPERGRAPH_EDGES } from './autopoieticKernel';
import { computeDeterministicHash } from './fateGate';
import {
  HARU_4B_VOICE_SPEC,
  LIVE_NODE0_RUNTIME,
  TITAN_18_HX_SPEC,
} from './hostSubstrate';
import { createInitialLoopState } from './loopOrchestrator';

export const DEFAULT_BONDED_PERSONA: BondedPersona = {
  id: 'dema-node0-bond-01',
  name: 'DEMA',
  ownerHandle: 'm.beshr@bizra.info',
  nodeName: 'Bizra-Node0',
  hostHardware: `${TITAN_18_HX_SPEC.deviceModel} · RTX 4090 16 GB · 128 GB DDR5`,
  archetype: 'P7 NEXUS × P6 HERALD Sovereign Face',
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

  const signatureHash = computeDeterministicHash(
    `GENESIS_BOND|${cleanHandle}|${cleanNode}|${cleanPersona}|${params.temperament}|${params.voiceMode}`
  );

  const persona: BondedPersona = {
    id: `bond-${signatureHash.slice(3, 11)}`,
    name: cleanPersona,
    ownerHandle: cleanHandle,
    nodeName: cleanNode,
    hostHardware: `${TITAN_18_HX_SPEC.deviceModel} · RTX 4090 16 GB · 128 GB DDR5`,
    archetype: 'P7 NEXUS × P6 HERALD Sovereign Face',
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
      : 'b3:0000000000000000';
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
    summary: `Sovereign genesis bond sealed between ${cleanHandle} (${cleanNode}) and ${cleanPersona} [${params.temperament} / ${params.voiceMode}] (${signatureHash}).`,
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
 * Node0 seed tasks, HyperGraph evidence, Golden Gems, and Hardware specs (ZANN_ZERO).
 */
export function runDemaExtractiveAsk(params: {
  query: string;
  persona: BondedPersona;
  tasks: NodeTask[];
  receipts: ReceiptEntry[];
  timestamp: string;
}): AskTurn {
  const q = params.query.trim();
  const lower = q.toLowerCase();
  const citations: AskCitation[] = [];

  const rawTokens = lower
    .replace(/[^a-z0-9.\-_]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 4 && w !== 'what' && w !== 'with' && w !== 'that' && w !== 'state' && w !== 'claim');

  for (const t of params.tasks) {
    const hay = `${t.code} ${t.title} ${t.evidenceRef} ${t.status}`.toLowerCase();
    const hayWords = new Set(hay.replace(/[^a-z0-9.\-_]/g, ' ').split(/\s+/));
    if (
      rawTokens.some((w) => hayWords.has(w) || (w.length >= 5 && hay.includes(w))) ||
      (lower.includes('cutover') && t.code === 'CUTOVER-118') ||
      (lower.includes('soak') && t.code === 'PROD-07') ||
      (lower.includes('status') && t.code === 'TASK-075.26')
    ) {
      citations.push({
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
      citations.push({
        id: `cit-${gem.id}`,
        sourceRef: gem.commitOrRef,
        excerpt: `${gem.title}: ${gem.gem}`,
        snrScore: gem.snrWeight,
        verified: true,
      });
    }
  }

  if (lower.includes('haru') || lower.includes('voice') || lower.includes('gpu') || lower.includes('vram')) {
    citations.push({
      id: 'cit-haru-4b',
      sourceRef: `${HARU_4B_VOICE_SPEC.repo} · ${TITAN_18_HX_SPEC.gpuModel}`,
      excerpt: `${HARU_4B_VOICE_SPEC.backbone} (${HARU_4B_VOICE_SPEC.frameHz} Hz / ${HARU_4B_VOICE_SPEC.frameMs} ms, +${HARU_4B_VOICE_SPEC.vramEstimateGb} GB VRAM). ${HARU_4B_VOICE_SPEC.roleBoundary}.`,
      snrScore: 0.97,
      verified: true,
    });
  }

  if (citations.length === 0 && (lower.includes('node0') || lower.includes('dema') || lower.includes('health'))) {
    const edge = NODE0_HYPERGRAPH_EDGES[2];
    citations.push({
      id: `cit-${edge.id}`,
      sourceRef: `HyperGraph:${edge.evidenceSha}`,
      excerpt: `${edge.relation} -> ${edge.target} (installed launcher: ${LIVE_NODE0_RUNTIME.installedLauncherCommit}, staged: ${LIVE_NODE0_RUNTIME.stagedCandidateCommit}, NODE0_CLOSED=${LIVE_NODE0_RUNTIME.node0Closed}).`,
      snrScore: 0.98,
      verified: true,
    });
  }

  const deduped = citations.slice(0, 3);
  const hasMatches = deduped.length > 0;
  const allVerified = hasMatches && deduped.every((c) => c.verified);
  const epistemicState = !hasMatches ? 'U' : allVerified ? 'V' : 'D';
  const verdict = hasMatches ? 'PERMIT' : 'BLOCKED_BY_UNCERTAINTY';

  let answer = '';
  if (!hasMatches) {
    answer = `[ZANN_ZERO :: UNKNOWN] ${params.persona.name} cannot verify "${q}" against local Node0 receipts or HyperGraph evidence. Bind a source file, task ID, or receipt hash rather than inferring from memory.`;
  } else if (params.persona.temperament === 'TERSE_TUI') {
    answer = deduped
      .map((c) => `> ${c.sourceRef} :: ${c.excerpt}`)
      .join('\n');
  } else if (params.persona.temperament === 'MENTOR') {
    answer = `${params.persona.name} verified ${deduped.length} source record(s) for ${params.persona.ownerHandle}: ${deduped[0].excerpt} Recommended next move: verify CUTOVER-118 cleanly before executing TASK-075.26.`;
  } else {
    answer = `[${params.persona.name} · ${params.persona.bondStatus}] Bound ${deduped.length} source citation(s) across ${params.receipts.length} ledger receipts: ${deduped.map((c) => c.excerpt).join(' | ')}`;
  }

  return {
    id: `ask-${computeDeterministicHash(`${params.timestamp}|${q}`).slice(3, 11)}`,
    timestamp: params.timestamp,
    query: q,
    answer,
    epistemicState,
    verdict,
    personaMode: params.persona.temperament,
    citations: deduped,
    pinned: false,
  };
}
