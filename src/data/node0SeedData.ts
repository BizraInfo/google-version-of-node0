import type {
  BlueprintSection,
  FateEvaluationInput,
  LostInNoiseGem,
  NodeTask,
  PatAgentSheet,
  ReceiptEntry,
} from '../types/bizra.ts';
import { GENESIS_ZERO_SHA256, computeDeterministicHash } from '../engine/fateGate.ts';

/**
 * Canonical PAT-7 Persistent Private Cognitive Council (Master Reference v1.0 §8, p.9).
 * Strictly loyal to 1 Human Steward inside the private Node0 membrane.
 */
export const PAT_SEVEN_SHEETS: PatAgentSheet[] = [
  {
    id: 'P1',
    alias: 'Archivist',
    role: 'Lineage & Evidence Preservation',
    domain: 'Source provenance & immutable local references',
    memoryPath: '~/.bizra/pat/p1-archivist/memory.json',
    tools: ['lineage', 'hash', 'provenance'],
    responsibility:
      'Preserves source lineage, local evidence artifacts, and immutable preimage references.',
  },
  {
    id: 'P2',
    alias: 'Extractor',
    role: 'Structured Claim Parsing',
    domain: 'Claims, entities & local retrieval',
    memoryPath: '~/.bizra/pat/p2-extractor/memory.json',
    tools: ['parse', 'embed', 'entity-graph'],
    responsibility:
      'Turns unstructured operator artifacts into verifiable claims, entities, and structured candidates.',
  },
  {
    id: 'P3',
    alias: 'Cartographer',
    role: 'Dependency & Contradiction Mapper',
    domain: 'Concept terrain & mission dependencies',
    memoryPath: '~/.bizra/pat/p3-cartographer/memory.json',
    tools: ['graph', 'diff', 'topology'],
    responsibility:
      'Maps concepts, dependencies, contradictions, and bounded Node0 mission terrain.',
  },
  {
    id: 'P4',
    alias: 'Scout',
    role: 'Capability & Gap Discovery',
    domain: 'Prior art, external evidence & open gaps',
    memoryPath: '~/.bizra/pat/p4-scout/memory.json',
    tools: ['search', 'audit', 'inventory'],
    responsibility:
      'Finds prior art, verified runtime capabilities, external evidence, and unresolved gaps.',
  },
  {
    id: 'P5',
    alias: 'Applicability Engineer',
    role: 'Context Fit & FATE Pre-Checks',
    domain: 'Prerequisites, exclusions & constitutional constraints',
    memoryPath: '~/.bizra/pat/p5-applicability/memory.json',
    tools: ['verify', 'lease', 'consent'],
    responsibility:
      'Determines context fit, FATE prerequisites (ZANN_ZERO, Ihsān >= 0.95), exclusions, and blast radius.',
  },
  {
    id: 'P6',
    alias: 'Reproduction Engineer',
    role: 'Deterministic Build & Replay',
    domain: 'Sandboxed tests, benchmarks & isolated builds',
    memoryPath: '~/.bizra/pat/p6-reproduction/memory.json',
    tools: ['test', 'bench', 'sandbox'],
    responsibility:
      'Builds, tests, benchmarks, and reproduces bounded candidates under TEST-ARTIFACT-ISOLATION-1A.',
  },
  {
    id: 'P7',
    alias: 'Scribe',
    role: 'Founder View & Proof Synthesis',
    domain: 'DEMA narrative & human-readable custody',
    memoryPath: '~/.bizra/dema/p7-scribe.json',
    tools: ['orchestrate', 'redact', 'narrative'],
    responsibility:
      'Produces the founder-standing DEMA view, proof narrative, and halts cleanly on UNKNOWN state.',
  },
];

/**
 * Bounded Adaptive/Elastic Task Force (Master Reference §8, p.10).
 * Ephemeral local workers spawned by PAT under attenuated Capability Lease v0.2.
 */
export const BAT_ELASTIC_SWARM = {
  designation: 'BAT · Bounded Elastic Task Force',
  maxDepth: 2,
  rules: [
    'Ephemeral only — strictly destroyed when bounded subtask closes',
    'Inherits mission ID, parent lease ceiling, and data scope (zero widening)',
    'Cannot access private memory beyond its attenuated Lease v0.2 scope',
  ],
};

/**
 * Canonical SAT-5 × N System-Owned URP Governance Workforce (Master Reference v1.0 §13, p.15).
 * Lives inside One Singular URP, NEVER owned by the private human node.
 * At Node0 prior to Node1, SAT runs locally and every verdict is explicitly stamped locality='LOCAL'.
 */
export const SAT_FIVE_SEATS = [
  {
    code: 'SAT-1',
    alias: 'Provenance (Lorekeeper)',
    localityAtNode0: 'LOCAL' as const,
    scope: 'Source, receipt, identity, transformation, and canonical SHA-256 chain lineage',
  },
  {
    code: 'SAT-2',
    alias: 'Consent & Authority (Gatekeeper)',
    localityAtNode0: 'LOCAL' as const,
    scope: 'Exact human consent, FATE scope, and Capability Lease v0.2 monotonicity',
  },
  {
    code: 'SAT-3',
    alias: 'Impact & Ethics (Guardian)',
    localityAtNode0: 'LOCAL' as const,
    scope: 'Ihsān >= 0.95 floor, human benefit, harm STOP, and economic fairness (Gini <= 0.35)',
  },
  {
    code: 'SAT-4',
    alias: 'Security & Boundary (Sentinel)',
    localityAtNode0: 'LOCAL' as const,
    scope: 'Blocks prompt injection, path/key leakage, Sybil attempts, and direct No-P2P bypass',
  },
  {
    code: 'SAT-5',
    alias: 'Governance & Admissibility (Arbiter)',
    localityAtNode0: 'LOCAL' as const,
    scope: 'Aggregates SAT-1..4 verdicts, holds URP quarantine, and gates House of Wisdom promotion',
  },
];

export const INITIAL_NODE0_TASKS: NodeTask[] = [
  {
    id: 'n0-task-075-26',
    code: 'TASK-075.26',
    title: 'Source-cited Node0 status brief through one governed mission (PROD-05/06)',
    ownerAgent: 'P6',
    stage: 'SEED',
    status: 'IN_PROGRESS',
    epistemicState: 'D',
    spearpoint: true,
    regressionCount: 0,
    ihsanScore: 0.97,
    truthStatus: 'IMPLEMENTED_PARTIAL',
    contractState: 'CONSENTED',
    spearpointPhase: 'P4',
    evidenceRef:
      '/home/bizra-operating-system/bizra-home/docs/superpowers/specs/2026-10-02-dema-status-brief-mission-design.md',
    criteria: [
      {
        id: 't07526-c1',
        label: 'Owner spec binds source, consent, writer, receipt & recovery owners (NODE0_CLOSED remains false)',
        verificationMethod: 'Written mission spec + inward repair baseline (459a0850)',
        passed: true,
        required: true,
      },
      {
        id: 't07526-c2',
        label: 'Live PAT proposal passes non-circular SAT (LOCAL) verification & Lease v0.2 consent',
        verificationMethod: 'urp0-independent-sat-verifier + fate.ts lease (post-cutover)',
        passed: false,
        required: true,
      },
      {
        id: 't07526-c3',
        label: 'Reversible bounded write emits SHA-256 receipt & survives crash/replay with zero duplication',
        verificationMethod: 'PROD-06 effect observation + recovery replay audit',
        passed: false,
        required: true,
      },
    ],
  },
  {
    id: 'n0-cutover-117-118',
    code: 'CUTOVER-118',
    title: 'Approve Launcher Cutover from 60a8bd8f to Qualified Release 8f619f7e',
    ownerAgent: 'P7',
    stage: 'SEED',
    status: 'IN_PROGRESS',
    epistemicState: 'D',
    spearpoint: false,
    regressionCount: 0,
    ihsanScore: 0.98,
    truthStatus: 'IMPLEMENTED_PARTIAL',
    contractState: 'REVIEWED',
    spearpointPhase: 'P3',
    evidenceRef: '/data/bizra/logs/first-light-117-118-qual.PFmXP2/CUTOVER-PREVIEW.md',
    criteria: [
      {
        id: 'cut-c1',
        label: 'Aggregate qualification clean: 10,769 npm test & 10,886 check (95.49% L / 84.05% B / 97.49% F)',
        verificationMethod: 'RESULT.json G8 Gate Exit 0',
        passed: true,
        required: true,
      },
      {
        id: 'cut-c2',
        label: 'Git-less stage verified (5,977 files, mission-inventory.js byte-identical, PTY Ask->Pin->Return PASS)',
        verificationMethod: 'sha256sum SHA256SUMS + scratch launcher swap/rollback',
        passed: true,
        required: true,
      },
      {
        id: 'cut-c3',
        label: 'Release owner approves atomic ~/.local/bin/dema symlink swap + isolated smoke test',
        verificationMethod: 'Operator cutover sign-off (currently pointing to 60a8bd8f)',
        passed: false,
        required: true,
      },
    ],
  },
  {
    id: 'n0-p0-isolation-1a',
    code: 'P0-ISOLATION-1A',
    title: 'Enforce TEST-ARTIFACT-ISOLATION-1A & Zero Test Pollution into Live Node0 WAL',
    ownerAgent: 'P6',
    stage: 'SEED',
    status: 'VERIFIED',
    epistemicState: 'V',
    spearpoint: false,
    regressionCount: 0,
    ihsanScore: 0.99,
    truthStatus: 'MEASURED',
    contractState: 'VERIFIED',
    spearpointPhase: 'P0',
    evidenceRef: 'Master Reference §26 P0 · env -i isolated HOME/TMPDIR + post-test reset guard',
    criteria: [
      {
        id: 'iso-c1',
        label: 'All tests execute inside ephemeral temp directories & reset synthetic mutations',
        verificationMethod: 'env -i HOME=$(mktemp -d) + atomic WAL state isolation',
        passed: true,
        required: true,
      },
      {
        id: 'iso-c2',
        label: 'Canonical SHA-256 + CRYPTO-AGILITY-1A + Lease v0.2 checks reject undeclared downgrade inputs',
        verificationMethod: 'src/engine/node0Engine.test.ts canonical crypto suite',
        passed: true,
        required: true,
      },
    ],
  },
  {
    id: 'n0-task-117-118',
    code: 'TASK-117/118',
    title: 'Local Convergence, Consent Ledger (14/14) & Atomic Journal Lock (8f619f7e)',
    ownerAgent: 'P4',
    stage: 'SEED',
    status: 'VERIFIED',
    epistemicState: 'V',
    spearpoint: false,
    regressionCount: 0,
    ihsanScore: 0.98,
    truthStatus: 'MEASURED',
    contractState: 'SETTLED',
    spearpointPhase: 'P1',
    evidenceRef: '/data/bizra/logs/first-light-117-118-qual.PFmXP2/RESULT.json',
    criteria: [
      {
        id: 't118-c1',
        label: 'urp0-store.mjs publishes journal lock intents atomically across 100 concurrent contention reruns',
        verificationMethod: 'mission-lease-autopilot.test.js C1 contenders stress pass',
        passed: true,
        required: true,
      },
      {
        id: 't118-c2',
        label: 'capability-owners.v1.json binds 14/14 claims & 7 external_runtime commands above 24c950e3',
        verificationMethod: '0d57be87 correspondence audit + 37504832 guided Ask scope check',
        passed: true,
        required: true,
      },
      {
        id: 't118-c3',
        label: 'Aggregate npm run check passes 10,886/10,886 assertions cleanly in DEMA_HOME-free env',
        verificationMethod: 'G8 classifier wrapper Exit 0',
        passed: true,
        required: true,
      },
    ],
  },
  {
    id: 'n0-marathon-3326',
    code: 'DAY-MARATHON',
    title: 'Rebase slice/bok-governance-1a (33261c72) onto 8f619f7e & Re-Qualify',
    ownerAgent: 'P3',
    stage: 'SEED',
    status: 'PENDING',
    epistemicState: 'A',
    spearpoint: false,
    regressionCount: 0,
    ihsanScore: 0.95,
    truthStatus: 'IMPLEMENTED_PARTIAL',
    contractState: 'DRAFT',
    spearpointPhase: 'P5',
    evidenceRef: 'slice/bok-governance-1a · Dema-clean (8f7e84f9) isolated in 1,166-file backup',
    criteria: [
      {
        id: 'mar-c1',
        label: 'Rebase stand.js provenance parser, 173 review gates & DEMA-GATE-SLO-1A cleanly onto 8f619f7e',
        verificationMethod: 'Git worktree rebase without touching 192 dirty paths in Dema-clean',
        passed: false,
        required: true,
      },
      {
        id: 'mar-c2',
        label: 'Execute full post-rebase npm run check and verify bizra-companion:latest contract',
        verificationMethod: 'Aggregate G8 gate after rebase',
        passed: false,
        required: true,
      },
    ],
  },
  {
    id: 'n0-prod-07-soak',
    code: 'PROD-07',
    title: '72h Node0 Soak Seal (7.00h / 72.0h) & Sterile remote_write Window',
    ownerAgent: 'P5',
    stage: 'SEED',
    status: 'BLOCKED',
    epistemicState: 'U',
    spearpoint: false,
    regressionCount: 1,
    ihsanScore: 0.91,
    truthStatus: 'IMPLEMENTED_PARTIAL',
    contractState: 'EVIDENCE_PENDING',
    spearpointPhase: 'P6',
    evidenceRef: 'soak-72h-20261130-0121 (inactive: 85 samples, 0 drift, /data 412G free)',
    criteria: [
      {
        id: 'p07-c1',
        label: 'Resume bizra-node0-soak.service from 7.00h (85 samples, c67c333e) to full 72h HEALTHY seal',
        verificationMethod: 'dema-node0-soak-watchdog.timer continuous sample log',
        passed: false,
        required: true,
      },
      {
        id: 'p07-c2',
        label: 'Run sterile remote_write window (clear UDP 5353/41641 listeners) & trim /data pressure (78% used)',
        verificationMethod: 'Clean host packet/listener audit + NVMe headroom check',
        passed: false,
        required: true,
      },
    ],
  },
  {
    id: 'n0-node1-sprout',
    code: 'NODE1-SPROUT',
    title: 'UKE House of Wisdom Promotion & Node1 URP Cross-Reproduction (No-P2P)',
    ownerAgent: 'P1',
    stage: 'SPROUT',
    status: 'BLOCKED',
    epistemicState: 'U',
    spearpoint: false,
    regressionCount: 1,
    ihsanScore: 0.89,
    truthStatus: 'DESIGNED_NOT_LIVE',
    contractState: 'DRAFT',
    spearpointPhase: 'P8–P9',
    evidenceRef: 'Blocked: NODE0_CLOSED == false (pending TASK-075.26 + PROD-07 + Singular URP)',
    criteria: [
      {
        id: 'n01-c1',
        label: 'NODE0_CLOSED == true with verified TASK-075.26 runtime receipt and 72h soak seal',
        verificationMethod: 'Prerequisite closure of TASK-075.26 and PROD-07',
        passed: false,
        required: true,
      },
      {
        id: 'n01-c2',
        label: 'Second distinct human reproduces evidence strictly via One Singular URP (No-P2P Law)',
        verificationMethod: 'Cross-node SAT-5 URP replay',
        passed: false,
        required: true,
      },
    ],
  },
];

export const INITIAL_GATE_INPUT: FateEvaluationInput = {
  claimId: 'TASK-075.26',
  claimStatement:
    'Authorize launcher cutover (60a8bd8f -> 8f619f7e) and execute TASK-075.26 live PAT -> SAT (LOCAL) -> FATE -> reversible write mission.',
  epistemicState: 'D',
  claimBound: true,
  consentGranted: false,
  proofAttached: false,
  zannZero: true,
  ribaZero: true,
  ihsanScore: 0.97,
  giniScore: 0.24,
  regressionCount: 0,
  harmDetected: false,
};

const genesisPrev = GENESIS_ZERO_SHA256;
const firstHash = computeDeterministicHash(
  `1|0d57be87|GATE_CHECK|PERMIT|${genesisPrev}`
);
const secondHash = computeDeterministicHash(
  `2|TASK-117/118|ACT|PERMIT|${firstHash}`
);
const thirdHash = computeDeterministicHash(
  `3|TASK-075.26|GATE_CHECK|BLOCKED_BY_UNCERTAINTY|${secondHash}`
);

export const INITIAL_RECEIPTS: ReceiptEntry[] = [
  {
    id: 'rcpt-0003',
    sequence: 3,
    timestamp: '2026-12-01T14:27:23Z',
    taskId: 'TASK-075.26',
    station: 'GATE_CHECK',
    verdict: 'BLOCKED_BY_UNCERTAINTY',
    reflexRule: 'CORRECT',
    epistemicState: 'D',
    ihsanScore: 0.97,
    prevHash: secondHash,
    receiptHash: thirdHash,
    sigAlg: 'ed25519-sim-v0.2',
    privacyClass: 'LOCAL_PROOF',
    evidenceLocality: 'LOCAL',
    blockFamily: 'FATE_GATE_VERDICT',
    summary:
      'NODE0_CLOSED = false. Extractive Ask->Pin->Return fixture replay passed (sha256:38a8bb0e); launcher cutover 60a8bd8f->8f619f7e and live PAT->SAT(LOCAL)->FATE execution await owner consent.',
  },
  {
    id: 'rcpt-0002',
    sequence: 2,
    timestamp: '2026-12-01T14:19:41Z',
    taskId: 'TASK-117/118',
    station: 'ACT',
    verdict: 'PERMIT',
    reflexRule: 'BUILD',
    epistemicState: 'V',
    ihsanScore: 0.98,
    prevHash: firstHash,
    receiptHash: secondHash,
    sigAlg: 'ed25519-sim-v0.2',
    privacyClass: 'LOCAL_PROOF',
    evidenceLocality: 'LOCAL',
    blockFamily: 'BAT_TASK_RECEIPT',
    summary:
      'Candidate 8f619f7e qualified: 10,769 npm test + 10,886 check assertions (95.49% L / 84.05% B / 97.49% F), 100 atomic lock reruns, and 5,977 staged files verified.',
  },
  {
    id: 'rcpt-0001',
    sequence: 1,
    timestamp: '2026-12-01T14:05:12Z',
    taskId: '0d57be87',
    station: 'GATE_CHECK',
    verdict: 'PERMIT',
    reflexRule: 'BUILD',
    epistemicState: 'V',
    ihsanScore: 0.98,
    prevHash: genesisPrev,
    receiptHash: firstHash,
    sigAlg: 'ed25519-sim-v0.2',
    privacyClass: 'LOCAL_PROOF',
    evidenceLocality: 'LOCAL',
    blockFamily: 'SAT_LOCAL_CHECK',
    summary:
      'Capability correspondence reconciled: capability-owners.v1.json binds 14/14 capability claims and 7 external_runtime commands above fetched main 2075a5f4.',
  },
];

export const BLUEPRINT_SECTIONS: BlueprintSection[] = [
  {
    id: 'sec-1',
    number: '01',
    title: 'Agentic Anatomical Deconstruction (One URP & No-P2P Law)',
    consumesFrom: 'MSI Titan 18 HX + Galaxy Z Fold6 Companion + Candidate 8f619f7e',
    producesFor: 'Section 02 · Granular Diagnostic Taxonomy',
    summary:
      'Maps Sovereign Node0 across PAT-7 (Archivist..Scribe) + BAT ephemeral swarm, Constitutional Membrane + Capability Lease v0.2, and One Singular BIZRA URP hosting SAT-5 × N (labeled LOCAL at Node0) under strict Zero-P2P separation.',
    specs: [
      {
        heading: 'Live Daemons & Companion Boundary (Titan 18 HX + Z Fold6)',
        detail:
          '~/.local/bin/dema currently resolves to 60a8bd8f while homebase (PID 3607) and bridge (PID 3627) run locally. Samsung Galaxy Z Fold6 is modeled strictly as a companion cockpit sharing Node0 identity with its own scoped device key—never masquerading as independent Node1.',
        invariant: 'Zero direct P2P Node0 <-> Node1 links; companion keys cannot bypass FATE custody.',
      },
      {
        heading: 'GPU & Memory Partitioning (RTX 4090 16 GB)',
        detail:
          'Pin quantized Ollama inference (e.g. gemma4:26b-bizra-16k / stepped 7B–14B profile), KV cache (~3.0 GB), and P2 Extractor embedder (~1.2 GB) strictly beneath a 15.0 GB VRAM ceiling, preserving 1.0 GB headroom and >= 16.0 GB DDR5 kernel reserve. Haru-4B audio remains DESIGNED_NOT_LIVE.',
        invariant: 'Hard VRAM ceiling <= 15.0 GB prevents CUDA OOM stalls during live loop ticks.',
      },
      {
        heading: 'Canonical SHA-256 & Lease Attenuation v0.2',
        detail:
          'Authoritative receipts, leases, and Block Zero hashes are computed over deterministic bizra.canonical-json.v1 using FIPS 180-4 SHA-256 (`sha256:...`) with `sig_alg` declared inside the signed body (CRYPTO-AGILITY-1A) and strict child-lease intersection.',
        invariant: 'DENIED: lease_chain_required or widened scope/expiry/blast radius fails closed.',
      },
    ],
  },
  {
    id: 'sec-2',
    number: '02',
    title: 'Granular Diagnostic Insights Synthesis (Taxonomy)',
    consumesFrom: 'Section 01 · Hardware Shards, Daemons & Real Failure Traces',
    producesFor: 'Section 03 · Agentic Constructivist Cognition Modeling (ACCM)',
    summary:
      'Captures the real defects resolved and isolated on Bizra-Node0: P0 test-artifact isolation, journal lock contention races, circular consent declarations, DEMA_HOME env hygiene traps, and epistemic overclaim.',
    specs: [
      {
        heading: 'Phase P0 Spearpoint: TEST-ARTIFACT-ISOLATION-1A',
        detail:
          'Test runs must execute inside disposable env-isolated HOME/TMPDIR mounts and never pollute live Node0 state, WAL journals, or House of Wisdom trees with synthetic test receipts.',
        invariant: 'Run aggregate qualification under env -i; fail immediately if live state mutates during CI.',
      },
      {
        heading: 'URP0 Journal Lock Intent Race (Fixed in 8f619f7e)',
        detail:
          'C1 concurrent contenders previously read partial lock files and both declined the same write (0 !== 1). Fixed in scripts/genesis/urp0-store.mjs by publishing lock records atomically via atomicWrite and separating ENOENT from corrupt JSON.',
        invariant: 'All contender locks pass 100 concurrent reruns before release staging.',
      },
      {
        heading: 'Privacy Class Membrane & Truth Labeling',
        detail:
          'Six explicit privacy classes (PRIVATE_LOCAL, LOCAL_PROOF, SHARE_CANDIDATE, URP_VERIFIED, PUBLIC, FORBIDDEN) and six truth labels prevent LOCAL Node0 self-checks or historical bizra-node0-genesis premints from masquerading as distributed truth.',
        invariant: 'PRIVATE_LOCAL never crosses; FORBIDDEN and legacy premint artifacts are hard blocked.',
      },
    ],
  },
  {
    id: 'sec-3',
    number: '03',
    title: 'Agentic Constructivist Cognition Modeling (ACCM)',
    consumesFrom: 'Section 02 · Diagnostic Taxonomy & Enforceable Invariants',
    producesFor: 'Section 04 · Logical Spearpoint Next Step',
    summary:
      'Unites the 5 Cognitive Routing Tiers (L0 Reflex -> L4 Human Judgment), 6 Memory Classes, 7-Station closed loop, S3* Diffusion SNR attenuation, and 8-Dimensional Verified-Reward RSI (no self-ratifying promotion).',
    specs: [
      {
        heading: 'Extractive Ask vs. Governed Mission Boundary',
        detail:
          'The founder Ask->Pin->Return trial (sha256:38a8bb0e) proved deterministic local excerpt matching across Restart, while explicitly keeping LAST_VERIFIED_RECEIPT: UNKNOWN because no live LLM synthesis or live SAT mission executed.',
        invariant: 'Synthetic Ask answers never mint runtime impact or forge chain receipts.',
      },
      {
        heading: '8-Dimensional Verified-Reward RSI (Human Promotion Gate)',
        detail:
          'RSI evaluates truth, mission_completion, ihsan, consent_integrity, reliability, efficiency, reuse, and non_harm with calibration defaulting to UNKNOWN_UNTIL_DATASET and promotion_allowed: false.',
        invariant: 'No self-ratifying RSI weights; human_promotion_required remains strictly true.',
      },
      {
        heading: '17 Typed Block Families & 8-Tier House of Wisdom',
        detail:
          'Promotes knowledge strictly through RAW_CLAIM -> LOCAL_CANDIDATE -> PAT_PROPOSED -> SAT_QUARANTINED -> SAT_VERIFIED -> HOUSE_OF_WISDOM_ACCEPTED -> URP_SHAREABLE -> META_CANON via Smart-Contract State transitions.',
        invariant: 'Block Zero initiates with house_of_wisdom_root = sha256:empty and QUARANTINED economy.',
      },
    ],
  },
  {
    id: 'sec-4',
    number: '04',
    title: 'Logical Spearpoint Next Step (P0–P11 & Third Fact Law)',
    consumesFrom: 'Section 03 · Converged ACCM Tick Policy & Bounded Loop',
    producesFor: 'Section 05 · Full-Stack SDLC & Flagship G0–G13 DoD',
    summary:
      'Executes the Standing on the Shoulders of Giants 8-step protocol and Third Fact transition law (Claimed Truth -> Runtime Receipt -> Observed Effect -> Crash/Replay Recovery) along P0–P11.',
    specs: [
      {
        heading: 'Immediate Operator Gate: Cutover 60a8bd8f -> 8f619f7e',
        detail:
          'Confirm RESULT.json and 5,977 SHA256SUMS hashes in /data/bizra/logs/first-light-117-118-qual.PFmXP2, swap ~/.local/bin/dema atomically to the finalized 8f619f7e release, and verify an isolated smoke check.',
        invariant: 'Keep 60a8bd8f intact as immediate atomic rollback target.',
      },
      {
        heading: 'Runtime Spearpoint: TASK-075.26 (PROD-05 / PROD-06)',
        detail:
          'Execute one useful mission—source-cited Node0 status brief—through PAT-7, SAT-5 (LOCAL), Capability Lease v0.2, reversible bounded write, and crash/replay deduplication.',
        invariant: 'NODE0_CLOSED remains false until live effect + crash recovery pass end to end.',
      },
      {
        heading: 'One-Time Block Zero Seal & Economy Quarantine',
        detail:
          'Assemble all 10 roots into bizra.genesis_root.v1 (`premint: false`), consume one-time Genesis authority permanently on seal, and defer multi-node URP federation strictly until G11.',
        invariant: 'Genesis authority cannot be re-used once Block Zero seals.',
      },
    ],
  },
  {
    id: 'sec-5',
    number: '05',
    title: 'Full-Stack SDLC & G0–G13 Flagship Definition of Done',
    consumesFrom: 'Section 04 · Verified Spearpoint & Acceptance Criteria',
    producesFor: 'Autonomous Node0 Operations & Stage 2 Sprout Readiness',
    summary:
      'Enforces Cross-Repo Authority (`Dema` cockpit vs `bizra-data-lake` kernel vs `BIZRA_URP` commons vs archived `bizra-node0-genesis`), G8 coverage floors, and all 14 Flagship G0–G13 gates.',
    specs: [
      {
        heading: 'G8 Qualification & Coverage Floors',
        detail:
          'Every candidate commit must pass npm test (10,769+) and run-with-classifier aggregate scripts/check.mjs (10,886+) with >= 95% lines, >= 84% branches, and >= 95% functions under strict environment hygiene.',
        invariant: 'Current qualified baseline: 95.49% lines, 84.05% branches, 97.49% functions.',
      },
      {
        heading: 'Cross-Repo Responsibility Boundaries',
        detail:
          'Dema stays strictly the thin UI/consent face; bizra-data-lake hosts node0-runtime and memory; archived bizra-node0-genesis legacy premint artifacts stay permanently excluded.',
        invariant: 'Never merge unverified side-worktrees or legacy premints into v1.0 canon.',
      },
      {
        heading: 'Claim-Must-Bind Closure Discipline',
        detail:
          'Ihsān >= 0.95, Gini <= 0.35, VRAM <= 15.0 GB, OS reserve >= 16.0 GB, Regressions == 0, Drift == 0. Stage 2 Sprout (Node1 federation) stays hard-blocked until PROD-05, PROD-06, PROD-07, and G0–G10 close.',
        invariant: 'Deterministic receipts adjudicate readiness—never prose summaries.',
      },
    ],
  },
];

export const HIDDEN_GOLDEN_GEMS: LostInNoiseGem[] = [
  {
    id: 'gem-1',
    commitOrRef: 'Codex L2023 · 0d57be87',
    title: 'Authority Must Precede State Promotion',
    gem: 'Persistent memory does not preserve mission authority merely by storing the right final state; it must block state promotion until independent evidence exists.',
    antiPattern: 'Mistaking saved files or clean git trees for runtime authority.',
    snrWeight: 0.99,
  },
  {
    id: 'gem-2',
    commitOrRef: 'Master Ref §13 · SAT-5',
    title: 'Non-Circular Boundary & LOCAL Labeling at Node0',
    gem: 'SAT-5 belongs inside One Singular URP, not the user node. When only Node0 exists, local SAT checks must be stamped LOCAL and never claimed cross-node verified.',
    antiPattern: 'Self-reported PAT passes treated as independent federation consensus.',
    snrWeight: 0.98,
  },
  {
    id: 'gem-3',
    commitOrRef: '8f619f7e · urp0-store.mjs',
    title: 'Atomic Lock Intent Publication',
    gem: 'Publish journal lock intents via atomic temp+rename and separate ENOENT from corrupt JSON so concurrent C1 contenders share one debit deterministically.',
    antiPattern: 'Partial lock writes letting competing processes both decline.',
    snrWeight: 0.99,
  },
  {
    id: 'gem-4',
    commitOrRef: 'Master Ref §17 · Lease v0.2',
    title: 'Attenuation-by-Intersection & Crypto Agility',
    gem: 'Every delegated child lease is computed strictly by set/min intersection over parent capabilities, scope, expiry, and blast radius with sig_alg declared inside the SHA-256 canonical body.',
    antiPattern: 'Implicit capability inheritance or unsigned algorithm switching.',
    snrWeight: 0.98,
  },
  {
    id: 'gem-5',
    commitOrRef: 'Master Ref §26 P0 · env -i',
    title: 'TEST-ARTIFACT-ISOLATION-1A & S3* Decay',
    gem: 'Isolate all test suites inside disposable temp dirs so zero synthetic fixtures pollute live Node0 journals, while S3* exponentially decays unproven claims.',
    antiPattern: 'Test artifacts leaking into production state or reactive telemetry chatter.',
    snrWeight: 0.97,
  },
  {
    id: 'gem-6',
    commitOrRef: 'Master Ref §11 & §16 · Block Zero',
    title: 'One-Time Genesis Authority & Zero Self-Ratifying RSI',
    gem: 'Seal Block Zero once with economy.premint = false and QUARANTINED mode, then expire Genesis authority forever; 8-dim RSI rewards require human sign-off to promote.',
    antiPattern: 'Importing archived premints or letting RL loops self-modify production policy.',
    snrWeight: 0.99,
  },
];
