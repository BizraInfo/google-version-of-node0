import type { TruthStatusLabel } from './canonicalCodec.ts';
import { GALAXY_ZFOLD6_COMPANION } from './genesisCanon.ts';

export interface HostHardwareSpec {
  deviceModel: string;
  companionDevice: string;
  os: string;
  cpuModel: string;
  cpuCores: number;
  cpuThreads: number;
  totalRamGb: number;
  gpuModel: string;
  totalVramGb: number;
  totalStorageTb: number;
}

export interface Node0WorkloadProfile {
  localModelVramGb: number;
  kvCacheVramGb: number;
  embedderVramGb: number;
  haruVoiceVramGb?: number;
  patShardRamGb: number;
  satSandboxRamGb: number;
  walBufferRamGb: number;
  tickIntervalMs: number;
  maxLoopIterations: number;
}

export interface AllocationCheckResult {
  vramUsedGb: number;
  vramHeadroomGb: number;
  vramSafe: boolean;
  ramUsedGb: number;
  ramOsReserveGb: number;
  ramSafe: boolean;
  tickRateHz: number;
  fateResourceVerdict: 'PERMIT' | 'BLOCKED_BY_OVERCOMMIT';
  warnings: string[];
}

export const TITAN_18_HX_SPEC: HostHardwareSpec = {
  deviceModel: 'MSI Titan 18 HX',
  companionDevice: `${GALAXY_ZFOLD6_COMPANION.model} (Companion of Node0, NOT Node1)`,
  os: 'Linux (Kernel Isolated cgroups v2)',
  cpuModel: 'Intel Core i9-14900HX',
  cpuCores: 24,
  cpuThreads: 32,
  totalRamGb: 128,
  gpuModel: 'NVIDIA RTX 4090 Laptop GPU',
  totalVramGb: 16,
  totalStorageTb: 4,
};

export const OLLAMA_BASELINE_MODELS = [
  {
    name: 'gemma4:26b-bizra-16k',
    role: 'Measured Sovereign Node0 Primary Model',
    truthStatus: 'MEASURED' as TruthStatusLabel,
  },
  {
    name: 'gemma4:e4b',
    role: 'Measured Fast Local Triage / Edge Companion Model',
    truthStatus: 'MEASURED' as TruthStatusLabel,
  },
];

export const HARU_4B_VOICE_SPEC = {
  repo: 'higurashi-ai/Haru-4B',
  ggufPort: 'sakasegawa/Haru-4B-GGUF',
  backbone: 'Qwen3.5-4B + VibeVoice + MeanFlow',
  frameHz: 7.5,
  frameMs: 133,
  license: 'Apache-2.0',
  vramEstimateGb: 3.2,
  arabicPrimarySupported: false,
  truthStatus: 'DESIGNED_NOT_LIVE' as TruthStatusLabel,
  roleBoundary:
    'PAT-7 Scribe acoustic scenario only (DESIGNED_NOT_LIVE); FATE + SAT hold gate authority',
};

export const DEFAULT_WORKLOAD_PROFILE: Node0WorkloadProfile = {
  localModelVramGb: 9.5, // Quantized sovereign model profile
  kvCacheVramGb: 3.0, // Bounded context window KV cache
  embedderVramGb: 1.2, // PAT-2 Extractor local vector embedder
  haruVoiceVramGb: 0, // Optional Haru-4B-GGUF scenario (+3.2 GB, DESIGNED_NOT_LIVE)
  patShardRamGb: 32, // Isolated PAT-7 + BAT actor memory + local repos
  satSandboxRamGb: 24, // Isolated SAT-5 (LOCAL) verifier cgroup + test runners
  walBufferRamGb: 16, // Append-only SHA-256 WAL + replay snapshot ring buffer
  tickIntervalMs: 250, // 4 Hz deterministic PD-UMSC control tick
  maxLoopIterations: 3, // Bounded closed-loop pass ceiling
};

export const VRAM_SAFETY_CEILING_GB = 15.0; // Leave 1.0 GB for Linux/display driver stability
export const RAM_OS_RESERVE_MIN_GB = 16.0; // Minimum reserve for Linux kernel & page cache

export function evaluateHostAllocation(
  spec: HostHardwareSpec,
  profile: Node0WorkloadProfile
): AllocationCheckResult {
  const vramUsedGb = Number(
    (
      profile.localModelVramGb +
      profile.kvCacheVramGb +
      profile.embedderVramGb +
      (profile.haruVoiceVramGb ?? 0)
    ).toFixed(2)
  );
  const vramHeadroomGb = Number((spec.totalVramGb - vramUsedGb).toFixed(2));
  const vramSafe = vramUsedGb <= VRAM_SAFETY_CEILING_GB;

  const ramUsedGb = Number(
    (
      profile.patShardRamGb +
      profile.satSandboxRamGb +
      profile.walBufferRamGb
    ).toFixed(1)
  );
  const ramOsReserveGb = Number((spec.totalRamGb - ramUsedGb).toFixed(1));
  const ramSafe = ramOsReserveGb >= RAM_OS_RESERVE_MIN_GB;

  const tickRateHz = Number((1000 / Math.max(50, profile.tickIntervalMs)).toFixed(2));

  const warnings: string[] = [];
  if (!vramSafe) {
    warnings.push(
      `VRAM allocation (${vramUsedGb.toFixed(2)} GB) exceeds ${VRAM_SAFETY_CEILING_GB.toFixed(1)} GB safe ceiling on RTX 4090 16 GB.`
    );
  }
  if (!ramSafe) {
    warnings.push(
      `OS reserve (${ramOsReserveGb.toFixed(1)} GB) falls below ${RAM_OS_RESERVE_MIN_GB.toFixed(0)} GB Linux kernel safety floor.`
    );
  }
  if (profile.maxLoopIterations > 5) {
    warnings.push(
      `Max loop iterations (${profile.maxLoopIterations}) exceeds recommended bounded RSI cap (5).`
    );
  }

  const fateResourceVerdict =
    vramSafe && ramSafe && profile.maxLoopIterations <= 5
      ? 'PERMIT'
      : 'BLOCKED_BY_OVERCOMMIT';

  return {
    vramUsedGb,
    vramHeadroomGb,
    vramSafe,
    ramUsedGb,
    ramOsReserveGb,
    ramSafe,
    tickRateHz,
    fateResourceVerdict,
    warnings,
  };
}

export const STORAGE_PARTITIONS = [
  {
    mount: '/var/lib/bizra/wal-ledger',
    quotaGb: 512,
    purpose: 'Append-only WAL, SHA-256 canonical-json.v1 receipt chain & deterministic replay log',
  },
  {
    mount: '/var/lib/bizra/pat-shards',
    quotaGb: 1024,
    purpose: 'Encrypted PAT-7 per-agent character sheets, repos, and local vector indices',
  },
  {
    mount: '/var/lib/bizra/models',
    quotaGb: 512,
    purpose: 'Pinned sovereign local weights (GGUF/Ollama) verified by SHA-256 manifest',
  },
  {
    mount: '/var/lib/bizra/sat-sandbox',
    quotaGb: 1024,
    purpose: 'Ephemeral SAT-5 (LOCAL) verification containers, snapshots & build artifacts',
  },
  {
    mount: '/home/node0-host',
    quotaGb: 928,
    purpose: 'Linux OS root, swapless emergency guard & user sovereign workspace',
  },
];

export interface LiveSystemdUnit {
  unit: string;
  scope: 'user' | 'system';
  activeState: 'active' | 'inactive';
  subState: string;
  pid: number | null;
  detail: string;
}

export const LIVE_NODE0_RUNTIME = {
  node0Closed: false,
  installedLauncherCommit: '60a8bd8f',
  installedLauncherPath:
    '/home/bizra-operating-system/.local/share/bizra/releases/node0-task-118-first-light-1b-60a8bd8f/Dema/bin/dema',
  stagedCandidateBranch: 'slice/first-light-117-118-1a',
  stagedCandidateCommit: '8f619f7e',
  stagedCandidateFiles: 5977,
  qualificationSummary: '10,769 unit · 10,886 check · 95.49% lines · Exit 0',
  companionDevice: GALAXY_ZFOLD6_COMPANION,
  nvmeDataVolume: {
    mount: '/data',
    device: '/dev/nvme1n1p1',
    totalTb: 1.9,
    usedTb: 1.5,
    freeGb: 412,
    usedPct: 78,
  },
  soakState: {
    runId: 'soak-72h-20261130-0121',
    active: false,
    samples: 85,
    observedHours: 7.0,
    targetHours: 72.0,
    frozenCommit: 'c67c333e',
    driftCount: 0,
    lastVerdict: 'CLEAN',
  },
  services: [
    {
      unit: 'dema-homebase.service',
      scope: 'user',
      activeState: 'active',
      subState: 'running',
      pid: 3607,
      detail: 'dema-ui standalone host',
    },
    {
      unit: 'bizra-urp-genesis-dema-bridge.service',
      scope: 'user',
      activeState: 'active',
      subState: 'running',
      pid: 3627,
      detail: 'genesis-1c-2c loopback bridge (:4301)',
    },
    {
      unit: 'bizra-node0-gateway.service',
      scope: 'system',
      activeState: 'active',
      subState: 'running',
      pid: 2944,
      detail: 'Node0 system gateway daemon',
    },
    {
      unit: 'bizra-node0-soak.service',
      scope: 'system',
      activeState: 'inactive',
      subState: 'dead',
      pid: null,
      detail: '85 samples · 7.00 / 72.0 h · CLEAN',
    },
  ] as LiveSystemdUnit[],
};
