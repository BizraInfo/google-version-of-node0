import type {
  CanonicalSignatureAlg,
  PrivacyClass,
  TruthStatusLabel,
} from '../engine/canonicalCodec.ts';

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
  truthStatus?: TruthStatusLabel;
  contractState?: string;
  spearpointPhase?: string;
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
  sigAlg?: CanonicalSignatureAlg;
  privacyClass?: PrivacyClass;
  evidenceLocality?: 'LOCAL' | 'URP_CROSS_NODE';
  blockFamily?: string;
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

export interface RsiRewardEpisodeSnapshot {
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
  verifiedRewardEpisode?: RsiRewardEpisodeSnapshot;
  fiveRailConsistency?: FiveRailEvaluation;
}

export type PersonaTemperament = 'CONSTITUTIONAL' | 'TERSE_TUI' | 'MENTOR';

export type VoiceBindingMode = 'HARU_4B_DUPLEX' | 'TEXT_FIRST_TUI';

export interface BondedPersona {
  id: string;
  name: string;
  ownerHandle: string;
  nodeName: string;
  hostHardware: string;
  companionDevice?: string;
  defaultPrivacyClass?: PrivacyClass;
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

export interface AskObjectiveDecomposition {
  objectiveId: string;
  intentType:
    | 'DIAGNOSE_BLOCKER'
    | 'RECOMMEND_NEXT_ACTION'
    | 'CHECK_SUBSTRATE'
    | 'VERIFY_CLOSURE'
    | 'SYNTHESIZE_CONTEXT';
  clause: string;
  status: 'ANSWERED' | 'UNRESOLVED' | 'REFUSED';
  citationRef: string | null;
  answerFragment: string;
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
  objectiveDecomposition?: AskObjectiveDecomposition[];
  completenessRatio?: number;
  providerId?: ModelProviderId;
  modelId?: string;
  piLoopPasses?: number;
  latencyMs?: number;
  stagedOutboxId?: string;
  coldConstitutionContract?: {
    executedEffect: false;
    modelRole: 'EXPLAIN_ONLY';
    authorityGranted: false;
  };
}

export type ModelProviderId =
  | 'cold-extractive'
  | 'local-ollama'
  | 'local-llamacpp'
  | 'gemini'
  | 'openai'
  | 'anthropic'
  | 'openrouter';

export type ModelLocality = 'LOCAL_EDGE' | 'COLD_CONSTITUTION' | 'FRONTIER_API';

export type ModelConnectionMode =
  | 'LOCAL_DAEMON'
  | 'APP_SUBSCRIPTION_CLI'
  | 'APP_LOOPBACK_BRIDGE'
  | 'OAUTH_ACCOUNT'
  | 'SERVER_ENV_API'
  | 'COLD_CONSTITUTION';

export type SubscriptionEcosystem =
  | 'local-edge'
  | 'chatgpt-plus'
  | 'claude-pro'
  | 'google-ai-pro'
  | 'copilot-pro'
  | 'openrouter-oauth'
  | 'api-only';

export type SubscriptionCliBinary = 'claude' | 'codex' | 'gemini';

export interface ModelProfileSpec {
  id: string;
  label: string;
  providerId: ModelProviderId;
  locality: ModelLocality;
  runtimeModelTag: string;
  paramsSummary: string;
  activeParamsSummary: string;
  quantization: string;
  weightGb: number;
  kvCacheGb: number;
  architectureNote: string;
  supportsPiLoopAdapter: boolean;
  piLoopAdapterRepo?: string;
  pullCommand: string;
  connectionMode?: ModelConnectionMode;
  subscriptionEcosystem?: SubscriptionEcosystem;
  subscriptionTierLabel?: string;
  cliBinaryName?: SubscriptionCliBinary;
  cliCommandHint?: string;
  loopbackEndpointUrl?: string;
  dailyQuotaCap?: number;
  isCustom?: boolean;
}

export interface SubscriptionUsageRecord {
  dateIso: string;
  callsUsed: number;
}

export interface SubscriptionCliBridgeStatus {
  installed: boolean;
  version: string | null;
}

export interface ModelDeploymentFit {
  model: ModelProfileSpec;
  enableHaru4bVoice: boolean;
  gpuVramUsedGb: number;
  gpuVramCeilingGb: number;
  hostRamOffloadGb: number;
  voiceVramGb: number;
  fitsPureGpu: boolean;
  fitsHybridTitanHost: boolean;
  deploymentMode:
    | 'PURE_RTX4090_GPU'
    | 'HYBRID_GPU_DDR5_OFFLOAD'
    | 'CLOUD_ZERO_LOCAL_VRAM'
    | 'BLOCKED_SUBSTRATE';
  advisory: string;
}

export interface HostTelemetrySnapshot {
  cpuModel: string;
  cpuCores: number;
  totalRamGb: number;
  freeRamGb: number;
  gpuName: string | null;
  gpuVramTotalGb: number | null;
  gpuVramUsedGb: number | null;
  gpuTempCelsius: number | null;
  source: 'nvidia-smi' | 'os-only';
}

export interface ProviderStatusSnapshot {
  checkedAt: string;
  localOllamaReachable: boolean;
  localOllamaEndpoint: string;
  localOllamaModels: string[];
  localLlamaCppReachable: boolean;
  geminiConfigured: boolean;
  openaiConfigured: boolean;
  anthropicConfigured: boolean;
  openrouterConfigured: boolean;
  openrouterOAuthConnected?: boolean;
  cliBridges?: {
    claude: SubscriptionCliBridgeStatus;
    codex: SubscriptionCliBridgeStatus;
    gemini: SubscriptionCliBridgeStatus;
  };
  loopbackBridgeReachable?: Record<string, boolean>;
  hostTelemetry?: HostTelemetrySnapshot;
}

export interface VaultChunk {
  chunkId: string;
  docId: string;
  filename: string;
  docHash: string;
  lineStart: number;
  lineEnd: number;
  text: string;
  tokens: string[];
}

export interface VaultDocument {
  id: string;
  filename: string;
  mimeType: string;
  sizeBytes: number;
  contentHash: string;
  addedAt: string;
  lineCount: number;
  chunkCount: number;
  preview: string;
  content: string;
}

export type OutboxActionStatus = 'STAGED' | 'EXECUTED' | 'ROLLED_BACK';

export interface OutboxAction {
  id: string;
  createdAt: string;
  updatedAt: string;
  title: string;
  kind: 'ACTION_BRIEF' | 'CHECKLIST_PATCH' | 'KNOWLEDGE_SEAL';
  targetPath: string;
  blastRadius: string;
  reversibilityNote: string;
  artifactContent: string;
  artifactHash: string;
  status: OutboxActionStatus;
  sourceAskId?: string;
  receiptHash?: string;
  rollbackReceiptHash?: string;
  executionMode?: 'WAL_ONLY' | 'DISK_SANDBOX';
  diskRealizedPath?: string;
  diskSha256?: string;
  diskBytes?: number;
}

export type BelnapTruthValue = 'T' | 'F' | 'N' | 'B';

export type RaslGateId = 'K1' | 'K2' | 'K3' | 'K4' | 'K5' | 'K6' | 'K7';

export interface RaslGateCheck {
  gate: RaslGateId;
  label: string;
  passed: boolean;
  reasonCode: string;
  detail: string;
}

export interface OrthogonalStatusSnapshot {
  belnapTruth: BelnapTruthValue;
  belnapLabel: 'Supported' | 'Refuted' | 'Unknown' | 'Contradictory';
  authority: 'Granted' | 'Denied' | 'Expired' | 'Revoked';
  subjectBinding: 'Bound' | 'WrongSubject';
  freshness: 'Valid' | 'Expired' | 'FutureDated' | 'MissingTimestamp';
  budgetState: 'Affordable' | 'PricedOut';
  operationalFault: 'Nominal' | 'IncidentHold';
  thermalState: 'Nominal' | 'ThermalAbort90C' | 'SensorInvalid';
  finalDisposition:
    | 'VERIFIED_PERMIT'
    | 'PURCHASE_OFFER'
    | 'INCIDENT_HOLD'
    | 'THERMAL_ABORT_90C'
    | 'BLOCKED_FAIL_CLOSED';
}

export interface AtomicPermitEvalResult {
  permitGranted: boolean;
  winnerContenderId: string | null;
  contendersEvaluated: number;
  blockedContenders: { contenderId: string; reasonCode: string }[];
  failedGate: RaslGateId | null;
  gates: RaslGateCheck[];
  orthogonalStatus: OrthogonalStatusSnapshot;
  receiptDigest: string;
}

export interface CrashRecoveryReconciliation {
  phase: 'PRE_EFFECT' | 'POST_EFFECT';
  recoveryVerdict: 'UNKNOWN' | 'VERIFIED' | 'ARTIFACT_HASH_MISMATCH';
  autoRetryAllowed: false;
  duplicateDispatches: 0;
  detail: string;
}

export interface SeasonMigrationResult {
  seasonId: string;
  fromCommit: string;
  toCommit: string;
  preservedAskCount: number;
  preservedPinnedCount: number;
  consentInherited: false;
  revokedGrantCount: number;
  authorityRevalidationRequired: true;
  migrationDigest: string;
  summary: string;
}

export interface FiveRailEvaluation {
  ontological: boolean;
  constitutional: boolean;
  structural: boolean;
  empirical: boolean;
  temporal: boolean;
  rlvrBinaryGate: 0 | 1;
  passedCount: number;
  failedRails: string[];
}

export interface GenesisRootStateSnapshot {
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

export interface Node0FullState {
  version: number;
  onboarding: OnboardingState;
  persona: BondedPersona;
  tasks: NodeTask[];
  receipts: ReceiptEntry[];
  gateInput: FateEvaluationInput;
  model: AccmWorldModel;
  askHistory: AskTurn[];
  genesisRoot?: GenesisRootStateSnapshot;
  seasonMigration?: SeasonMigrationResult;
  vaultDocuments?: VaultDocument[];
  outboxActions?: OutboxAction[];
  selectedModelId?: string;
  customModels?: ModelProfileSpec[];
  subscriptionUsage?: Record<string, SubscriptionUsageRecord>;
}
