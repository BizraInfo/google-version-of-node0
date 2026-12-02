import type {
  BlueprintSection,
  FateEvaluationInput,
  LostInNoiseGem,
  NodeTask,
  PatAgentSheet,
  ReceiptEntry,
} from '../types/bizra';
import { computeDeterministicHash } from '../engine/fateGate';

export const PAT_SEVEN_SHEETS: PatAgentSheet[] = [
  {
    id: 'P1',
    alias: 'ATLAS',
    role: 'Planner / Orientation',
    domain: 'Project maps & dependency graphs',
    memoryPath: '~/.bizra/pat/atlas/memory.json',
    tools: ['graph', 'index', 'roadmap'],
    responsibility:
      'Decomposes human intent into bounded Node0 milestones and topological dependencies.',
  },
  {
    id: 'P2',
    alias: 'ORACLE',
    role: 'Researcher / Retrieval',
    domain: 'Local corpus & prior receipt preimages',
    memoryPath: '~/.bizra/pat/oracle/memory.json',
    tools: ['search', 'embed', 'provenance'],
    responsibility:
      'Recalls verified evidence and binds epistemic state (V/D/A/U) before planning.',
  },
  {
    id: 'P3',
    alias: 'FORGE',
    role: 'Coder / Execution',
    domain: 'Repositories, diffs & build runs',
    memoryPath: '~/.bizra/pat/forge/memory.json',
    tools: ['shell', 'code', 'diff'],
    responsibility:
      'Implements reversible micro-spearpoints within scoped mission contracts.',
  },
  {
    id: 'P4',
    alias: 'JUDGE',
    role: 'Evaluator / Verification',
    domain: 'Audit log & independent test suites',
    memoryPath: '~/.bizra/pat/judge/memory.json',
    tools: ['test', 'diff', 'rubric'],
    responsibility:
      'Runs deterministic unit, build, and regression checks; detects drift or overclaim.',
  },
  {
    id: 'P5',
    alias: 'CROWN',
    role: 'Ethicist / Policy',
    domain: 'Constitutional invariants & FATE pre-checks',
    memoryPath: '~/.bizra/pat/crown/memory.json',
    tools: ['verify', 'enforce', 'consent'],
    responsibility:
      'Enforces CLAIM_MUST_BIND, ZANN_ZERO, RIBA_ZERO, Ihsān >= 0.95, and human sovereignty.',
  },
  {
    id: 'P6',
    alias: 'HERALD',
    role: 'Publisher / Voice',
    domain: 'Scoped outputs & minimized receipts',
    memoryPath: '~/.bizra/pat/herald/memory.json',
    tools: ['format', 'redact', 'emit'],
    responsibility:
      'Presents verified state to DEMA and blocks personal data from crossing to URP.',
  },
  {
    id: 'P7',
    alias: 'NEXUS',
    role: 'Integrator / DEMA-Back',
    domain: 'Council orchestration & closed-loop control',
    memoryPath: '~/.bizra/dema/nexus.json',
    tools: ['orchestrate', 'loop', 'halt'],
    responsibility:
      'Routes requests across P1–P6, enforces bounded iterations, and halts on uncertainty.',
  },
];

export const SAT_FIVE_SEATS = [
  {
    code: 'SAT-1',
    alias: 'CONSENSUS',
    scope: 'Cross-node state agreement & replay ordering',
  },
  {
    code: 'SAT-2',
    alias: 'RESOURCE',
    scope: 'URP compute & shared capability allocation',
  },
  {
    code: 'SAT-3',
    alias: 'PROOF',
    scope: 'Independent pre-effect & post-effect verification',
  },
  {
    code: 'SAT-4',
    alias: 'IMPACT',
    scope: 'Proof of Impact evaluation & Gini <= 0.35 cap',
  },
  {
    code: 'SAT-5',
    alias: 'URP-LEAD',
    scope: 'Commons law enforcement & UKE admission gate',
  },
];

export const INITIAL_NODE0_TASKS: NodeTask[] = [
  {
    id: 'n0-task-075-26',
    code: 'TASK-075.26',
    title: 'Source-cited Node0 status brief through one governed mission (PROD-05/06)',
    ownerAgent: 'P3',
    stage: 'SEED',
    status: 'IN_PROGRESS',
    epistemicState: 'D',
    spearpoint: true,
    regressionCount: 0,
    ihsanScore: 0.97,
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
        label: 'Live PAT proposal passes independent SAT verification & exact FATE consent lease',
        verificationMethod: 'urp0-independent-sat-verifier + fate.ts lease (post-cutover)',
        passed: false,
        required: true,
      },
      {
        id: 't07526-c3',
        label: 'Reversible bounded write emits runtime receipt & survives crash/replay with zero duplication',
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
    ownerAgent: 'P1',
    stage: 'SEED',
    status: 'PENDING',
    epistemicState: 'A',
    spearpoint: false,
    regressionCount: 0,
    ihsanScore: 0.95,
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
    title: 'UKE Knowledge Admission & Node1 Federation Handshake',
    ownerAgent: 'P6',
    stage: 'SPROUT',
    status: 'BLOCKED',
    epistemicState: 'U',
    spearpoint: false,
    regressionCount: 1,
    ihsanScore: 0.89,
    evidenceRef: 'Blocked: NODE0_CLOSED == false (pending TASK-075.26 + PROD-07)',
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
        label: 'Two distinct humans complete mutual FATE receipt exchange & cross-node replay',
        verificationMethod: 'Cross-node proof replay',
        passed: false,
        required: true,
      },
    ],
  },
];

export const INITIAL_GATE_INPUT: FateEvaluationInput = {
  claimId: 'TASK-075.26',
  claimStatement:
    'Authorize launcher cutover (60a8bd8f -> 8f619f7e) and execute TASK-075.26 live PAT -> independent SAT -> FATE -> reversible write mission.',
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

const genesisPrev = 'b3:0000000000000000';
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
    summary:
      'NODE0_CLOSED = false. Extractive Ask->Pin->Return fixture replay passed (sha256:38a8bb0e); launcher cutover 60a8bd8f->8f619f7e and live PAT->SAT->FATE execution await owner consent.',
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
    summary:
      'Capability correspondence reconciled: capability-owners.v1.json binds 14/14 capability claims and 7 external_runtime commands above fetched main 2075a5f4.',
  },
];

export const BLUEPRINT_SECTIONS: BlueprintSection[] = [
  {
    id: 'sec-1',
    number: '01',
    title: 'Agentic Anatomical Deconstruction',
    consumesFrom: 'MSI Titan 18 HX (Bizra-Node0) + Candidate 8f619f7e',
    producesFor: 'Section 02 · Granular Diagnostic Taxonomy',
    summary:
      'Maps the live Node0 runtime (dema-homebase PID 3607, bridge PID 3627, gateway PID 2944, inactive soak 85 samples) and PAT-7 / SAT-5 separation onto Linux cgroups across 24 i9-14900HX cores, 128 GB DDR5, RTX 4090 16 GB VRAM, and /data 1.9 TB NVMe (412 GB free).',
    specs: [
      {
        heading: 'Live Daemons vs. Staged CLI Cutover',
        detail:
          '~/.local/bin/dema currently resolves to 60a8bd8f while homebase (PID 3607) and genesis bridge (PID 3627) run from separate release paths. Candidate 8f619f7e sits staged across 5,977 verified Git-less files preserving mission-inventory.js byte-for-byte.',
        invariant: 'A CLI symlink swap cannot silently mutate running systemd units without explicit service restart.',
      },
      {
        heading: 'GPU & Memory Partitioning (RTX 4090 16 GB)',
        detail:
          'Pin quantized 7B–14B sovereign inference weights (~9.5 GB), bounded KV cache (~3.0 GB), and P2 Oracle embedder (~1.2 GB) strictly beneath a 15.0 GB VRAM ceiling, preserving 1.0 GB headroom and >= 16.0 GB DDR5 kernel page-cache reserve.',
        invariant: 'Hard VRAM ceiling <= 15.0 GB prevents CUDA OOM stalls during live loop ticks.',
      },
      {
        heading: 'Isolated Workspace & Lossless Backup Hygiene',
        detail:
          'Dema-clean (8f7e84f9, 192 dirty entries) stays untouched and losslessly archived in a 1,166-file backup, while slice/first-light-117-118-1a and DAY-MARATHON (33261c72) converge in separate worktrees.',
        invariant: 'Never merge unverified side-worktrees into a qualified release branch without re-running G8 gates.',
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
      'Captures the real defects resolved and isolated on Bizra-Node0: journal lock contention races, circular consent declarations, DEMA_HOME env hygiene traps, kernel rtnl_dumpit stalls, and epistemic overclaim.',
    specs: [
      {
        heading: 'URP0 Journal Lock Intent Race (Fixed in 8f619f7e)',
        detail:
          'C1 concurrent contenders previously read partial lock files and both declined the same write (0 !== 1). Fixed in scripts/genesis/urp0-store.mjs by publishing lock records atomically via atomicWrite and failing only on corrupt JSON rather than ENOENT.',
        invariant: 'All contender locks pass 100 concurrent reruns before release staging.',
      },
      {
        heading: 'Circular Consent Ledger & Env Hygiene (0d57be87)',
        detail:
          'Removing external_runtime declarations blinded consent enforcement on the :4301 bridge. Reconciled via capability-owners.v1.json (14/14 capability claims), while keeping DEMA_HOME unset during strict CI so env-hygiene-check passes Exit 0.',
        invariant: 'Run aggregate qualification under env -i with isolated HOME and TMPDIR.',
      },
      {
        heading: 'Host Kernel & UDP Noise Separation',
        detail:
          'Distinguished prior-boot kworker/rtnl_dumpit soft lockups from clean current-boot execution, and isolated persistent avahi (UDP 5353) / tailscale (UDP 41641) listeners that invalidate non-sterile remote_write metrics.',
        invariant: 'ZANN_ZERO prohibits counting rehearsal telemetry or noisy network windows as PROD-07 closure.',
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
      'Governs PAT-7 deliberation and Ask/Mission separation: deterministic extractive retrieval handles local document queries with zero GPU bloat, reserving live SAT and FATE leases for side-effecting missions.',
    specs: [
      {
        heading: 'Extractive Ask vs. Governed Mission Boundary',
        detail:
          'The founder Ask->Pin->Return trial (sha256:38a8bb0e) proved deterministic local excerpt matching across Restart, while explicitly keeping LAST_VERIFIED_RECEIPT: UNKNOWN because no live LLM synthesis or live SAT mission executed.',
        invariant: 'Synthetic Ask answers never mint runtime impact or forge chain receipts.',
      },
      {
        heading: 'Deterministic 7-Station Tick Loop (PD-UMSC)',
        detail:
          'Every consequential action traverses Perceive -> Recall -> Reason -> Plan -> FATE Gate -> Act & Verify -> Remember in bounded passes (<= 3 iterations), halting with Rule 01 (CORRECT) whenever consent or SAT proof is absent.',
        invariant: 'Atomic tick commits: either full receipt commit or clean rollback.',
      },
      {
        heading: 'Fail-Closed Scope Enforcement (37504832)',
        detail:
          'ask verify now rejects missing --scope paths explicitly and reports skipped_oversize on files exceeding 256 KB instead of silently returning empty reads.',
        invariant: 'Missing scope or oversized blobs always emit explicit diagnostic state.',
      },
    ],
  },
  {
    id: 'sec-4',
    number: '04',
    title: 'Logical Spearpoint Next Step',
    consumesFrom: 'Section 03 · Converged ACCM Tick Policy & Bounded Loop',
    producesFor: 'Section 05 · Full-Stack SDLC & Agentic Engineering BOK Blueprint',
    summary:
      'Defines the exact two-step operational path from qualified build 8f619f7e to genuine Node0 Seed closure: owner cutover approval followed by TASK-075.26 live PAT->SAT->FATE runtime proof.',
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
          'Execute one useful mission—source-cited Node0 status brief—through real local PAT planning, urp0-independent-sat-verifier, FATE consent lease, reversible bounded write, and crash/replay deduplication.',
        invariant: 'NODE0_CLOSED remains false until live effect + crash recovery pass end to end.',
      },
      {
        heading: 'Production Seal Sequencing (PROD-07 & DAY-MARATHON)',
        detail:
          'After TASK-075.26 proves cleanly: (1) rebase DAY-MARATHON 33261c72 onto 8f619f7e and re-run G8, (2) resume soak-72h-20261130-0121 from 7.00h to 72.0h, and (3) execute sterile remote_write cleanup.',
        invariant: 'Never collapse separate soak, rebase, and mission gates into one unverified claim.',
      },
    ],
  },
  {
    id: 'sec-5',
    number: '05',
    title: 'Full-Stack SDLC & Agentic Engineering BOK Blueprint',
    consumesFrom: 'Section 04 · Verified Spearpoint & Acceptance Criteria',
    producesFor: 'Autonomous Node0 Operations & Stage 2 Sprout Readiness',
    summary:
      'Codifies the Git-less release pipeline, aggregate G8 classifier gates, coverage floors, and epistemic honesty contracts enforced across every Node0 iteration.',
    specs: [
      {
        heading: 'G8 Qualification & Coverage Floors',
        detail:
          'Every candidate commit must pass npm test (10,769+) and run-with-classifier aggregate scripts/check.mjs (10,886+) with >= 95% lines, >= 84% branches, and >= 95% functions under strict environment hygiene.',
        invariant: 'Current qualified baseline: 95.49% lines, 84.05% branches, 97.49% functions.',
      },
      {
        heading: 'Git-less Reproducible Staging & PTY Verification',
        detail:
          'Strip .git from release bundles, hash every regular file into SHA256SUMS (5,977 entries), execute clean-home PTY terminal Ask->Pin->Return replay, and rehearse symlink swap + rollback in scratch.',
        invariant: 'zero symlinks inside cutover-stage; byte-level match against SHA256SUMS.',
      },
      {
        heading: 'Claim-Must-Bind Closure Discipline',
        detail:
          'Ihsān >= 0.95, Gini <= 0.35, VRAM <= 15.0 GB, OS reserve >= 16.0 GB, Regressions == 0, Drift == 0. Stage 2 Sprout (Node1 federation) stays hard-blocked until PROD-05, PROD-06, and PROD-07 seal on Node0.',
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
    commitOrRef: 'Codex L2174 · SAT-3',
    title: 'Dual-Boundary Verifier Non-Circularity',
    gem: 'A runtime cannot prove its own binding by echoing its claimed commit SHA back to itself; authority requires two independent verifiers across distinct trust boundaries.',
    antiPattern: 'Self-reported PAT passes treated as independent SAT verdicts.',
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
    commitOrRef: 'f8856785 · stand.js',
    title: 'Structural TAP Trailer & Marker Ordering',
    gem: 'Never grep raw prose substrings like /FAIL/ in test logs (subtest names contain them). Parse structural TAP counts and verify the last completion marker follows any failure marker.',
    antiPattern: 'Regex substring scans raising false positives on clean 10k-test logs.',
    snrWeight: 0.97,
  },
  {
    id: 'gem-5',
    commitOrRef: 'fa2727fd + f8856785',
    title: 'S3* SNR Decay/Veto & ACCM Hysteresis',
    gem: 'Exponentially decay unproven claims under S3* SNR amplification and require ACCM quorum/hysteresis before mutating regime state so noisy spikes cannot flip-flop gates.',
    antiPattern: 'Reacting to single-sample telemetry spikes or unverified logs.',
    snrWeight: 0.96,
  },
  {
    id: 'gem-6',
    commitOrRef: '98a38e4c + env -i hygiene',
    title: 'Zero-Orphan Gate Wiring & Isolated ENV',
    gem: 'Bind all 173 review gates inside the aggregate manifest (0 silent orphans) and run checks under env -i with unset DEMA_* / DEMA_HOME and fresh HOME/TMPDIR.',
    antiPattern: 'Orphaned invariant scripts or ambient env vars leaking between worktrees.',
    snrWeight: 0.97,
  },
];

