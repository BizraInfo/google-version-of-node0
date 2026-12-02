export type EpistemicState = 'V' | 'D' | 'A' | 'U';

export type EpistemicLabel =
  | 'VERIFIED'
  | 'DERIVED'
  | 'ASSUMED_WITH_IHSAN'
  | 'UNKNOWN';

export type ReflexRule = 'CORRECT' | 'BUILD' | 'SHARE' | 'STOP';

export type PatId = 'P1' | 'P2' | 'P3' | 'P4' | 'P5' | 'P6' | 'P7';

export type LoopStation =
  | 'PERCEIVE'
  | 'RECALL'
  | 'REASON'
  | 'PLAN'
  | 'GATE_CHECK'
  | 'ACT'
  | 'REMEMBER';

export type FateVerdict =
  | 'PERMIT'
  | 'BLOCKED_BY_UNCERTAINTY'
  | 'STOP_AND_QUARANTINE';

export type TaskStatus = 'VERIFIED' | 'IN_PROGRESS' | 'PENDING' | 'BLOCKED';

export interface FateEvaluationInput {
  claimId: string;
  claimStatement: string;
  epistemicState: EpistemicState;
  claimBound: boolean;
  consentGranted: boolean;
  proofAttached: boolean;
  zannZero: boolean;
  ribaZero: boolean;
  ihsanScore: number;
  giniScore: number;
  regressionCount: number;
  harmDetected: boolean;
}

export interface FateEvaluationResult {
  verdict: FateVerdict;
  reflexRule: ReflexRule;
  failedInvariants: string[];
  reason: string;
  canCrossBoundary: boolean;
  ihsanFloor: number;
  giniCap: number;
}

export interface DodCriterion {
  id: string;
  label: string;
  verificationMethod: string;
  passed: boolean;
  required: boolean;
}

export interface NodeTask {
  id: string;
  code: string;
  title: string;
  ownerAgent: PatId;
  stage: 'SEED' | 'SPROUT' | 'TREE' | 'FOREST';
  status: TaskStatus;
  epistemicState: EpistemicState;
  spearpoint: boolean;
  regressionCount: number;
  ihsanScore: number;
  evidenceRef: string;
  criteria: DodCriterion[];
}

export interface ReceiptEntry {
  id: string;
  sequence: number;
  timestamp: string;
  taskId: string;
  station: LoopStation;
  verdict: FateVerdict;
  reflexRule: ReflexRule;
  epistemicState: EpistemicState;
  ihsanScore: number;
  prevHash: string;
  receiptHash: string;
  summary: string;
}

export interface LoopStepTrace {
  station: LoopStation;
  agent: PatId;
  inputContract: string;
  outputContract: string;
  selfConsistencyDelta: number;
  status: 'PASSED' | 'BLOCKED' | 'PENDING';
}

export interface AccmWorldModel {
  iteration: number;
  maxIterations: number;
  activeStationIndex: number;
  selectedTaskId: string;
  epistemicBeliefs: Record<EpistemicState, number>;
  policyCalibration: {
    ihsanFloor: number;
    giniCap: number;
    zannZeroEnforced: boolean;
    selfConsistencyScore: number;
  };
  traces: LoopStepTrace[];
  lastReflex: ReflexRule;
  converged: boolean;
}

export interface PatAgentSheet {
  id: PatId;
  alias: string;
  role: string;
  domain: string;
  memoryPath: string;
  tools: string[];
  responsibility: string;
}

export interface BlueprintSection {
  id: string;
  number: string;
  title: string;
  consumesFrom: string;
  producesFor: string;
  summary: string;
  specs: {
    heading: string;
    detail: string;
    invariant: string;
  }[];
}

export interface LostInNoiseGem {
  id: string;
  commitOrRef: string;
  title: string;
  gem: string;
  antiPattern: string;
  snrWeight: number;
}

export interface HyperGraphEdge {
  id: string;
  sources: string[];
  relation: string;
  target: string;
  evidenceSha: string;
  verified: boolean;
  signalWeight: number;
  noisePenalty: number;
}

export type HhmmMacroState =
  | 'CANDIDATE_QUALIFICATION'
  | 'CUTOVER_GATE'
  | 'LIVE_GOVERNED_MISSION'
  | 'SEAL_SOAK_PRODUCTION'
  | 'FEDERATION_SPROUT';

export interface HhmmPosterior {
  macroState: HhmmMacroState;
  microStation: LoopStation;
  macroProbabilities: Record<HhmmMacroState, number>;
  hysteresisLocked: boolean;
  quorumVotes: number;
  quorumRequired: number;
  recommendedTransition: string;
}

export interface GotDiffusionStep {
  step: number;
  retainedEdges: number;
  prunedNoiseEdges: number;
  snrRatio: number;
  snrDb: number;
  dominantNode: string;
}

export interface GotDiffusionResult {
  steps: GotDiffusionStep[];
  finalSnrRatio: number;
  finalSnrDb: number;
  s3VetoTriggered: boolean;
  topChain: string[];
}

export interface SpearpointDistillation {
  id: string;
  title: string;
  minimumProvableCase: string;
  exactCommandOrAction: string;
  rollbackTarget: string;
  idempotencyKey: string;
  bottleneckReason: string;
  snrScore: number;
}

export interface InvokeRequest {
  intentId: string;
  intentStatement: string;
  targetCommitOrRef: string;
  consentLeaseBound: boolean;
  simulateOverclaim?: boolean;
  forceReplayTest?: boolean;
}

export interface InvokeCheckItem {
  phase:
    | 'HASH_DEDUP'
    | 'DIFFUSION_SNR'
    | 'SELF_CRITIQUE'
    | 'SELF_COMPLIANCE'
    | 'SELF_CONSENT';
  passed: boolean;
  detail: string;
}

export interface InvokeResult {
  idempotencyKey: string;
  cacheHit: boolean;
  verdict: FateVerdict;
  reflexRule: ReflexRule;
  checks: InvokeCheckItem[];
  snrRatio: number;
  snrDb: number;
  hhmm: HhmmPosterior;
  spearpoint: SpearpointDistillation;
  receiptHash: string;
  executedEffect: boolean;
}

export type RsiBottleneckCategory =
  | 'GATE_BLOCK'
  | 'EVIDENCE_GAP'
  | 'REGRESSION_PRESSURE'
  | 'DEPENDENCY_ORDER'
  | 'SOAK_OR_CONVERGENCE';

export type RsiRecommendationPriority = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';

export interface RsiOptimizationRecommendation {
  id: string;
  targetTaskId: string;
  targetTaskCode: string;
  priority: RsiRecommendationPriority;
  category: RsiBottleneckCategory;
  recommendedAgent: PatId;
  recommendedStation: LoopStation;
  reflexRule: ReflexRule;
  title: string;
  rationale: string;
  suggestedAction: string;
  evidenceQualityScore: number;
  expectedStabilityGainPct: number;
  confidence: number;
}

export interface RsiSequenceSlot {
  order: number;
  taskId: string;
  taskCode: string;
  title: string;
  currentEpistemicState: EpistemicState;
  evidenceScore: number;
  readiness: 'READY' | 'NEEDS_EVIDENCE' | 'BLOCKED' | 'VERIFIED';
  reason: string;
}

export interface RsiAnalysisReport {
  analyzedAtIteration: number;
  receiptCount: number;
  permitRatePct: number;
  meanReceiptIhsan: number;
  evidenceQualityIndex: number;
  epistemicEntropyScore: number;
  dominantBottleneckStation: LoopStation;
  selfConsistencyTrend: 'IMPROVING' | 'FLAT' | 'DEGRADING';
  recommendedSequence: RsiSequenceSlot[];
  recommendations: RsiOptimizationRecommendation[];
}

export type PersonaTemperament = 'CONSTITUTIONAL' | 'TERSE_TUI' | 'MENTOR';

export type VoiceBindingMode = 'HARU_4B_DUPLEX' | 'TEXT_FIRST_TUI';

export interface BondedPersona {
  id: string;
  name: string;
  ownerHandle: string;
  nodeName: string;
  hostHardware: string;
  archetype: string;
  temperament: PersonaTemperament;
  voiceMode: VoiceBindingMode;
  ihsanFloor: number;
  giniCap: number;
  bondStatus: 'UNBONDED' | 'PROVISIONAL' | 'BONDED';
  signatureHash: string;
  bondedAt: string | null;
  cognitiveWeights: {
    verifyRigour: number;
    latencyBudgetMs: number;
    proactiveThreshold: number;
  };
}

export interface OnboardingState {
  completed: boolean;
  currentStep: 1 | 2 | 3 | 4;
  checklist: {
    identityBound: boolean;
    personaCalibrated: boolean;
    covenantSigned: boolean;
    genesisSealed: boolean;
  };
  completedAt: string | null;
}

export interface AskCitation {
  id: string;
  sourceRef: string;
  excerpt: string;
  snrScore: number;
  verified: boolean;
}

export interface AskTurn {
  id: string;
  timestamp: string;
  query: string;
  answer: string;
  epistemicState: EpistemicState;
  verdict: FateVerdict;
  personaMode: PersonaTemperament;
  citations: AskCitation[];
  pinned: boolean;
}

export interface Node0FullState {
  version: number;
  onboarding: OnboardingState;
  persona: BondedPersona;
  tasks: NodeTask[];
  receipts: ReceiptEntry[];
  gateInput: FateEvaluationInput;
  model: AccmWorldModel;
  askHistory: AskTurn[];
}

