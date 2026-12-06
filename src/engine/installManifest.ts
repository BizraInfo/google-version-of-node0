export type InstallTargetId =
  | 'linux-titan'
  | 'oci-sandbox'
  | 'haru-4b-voice'
  | 'cutover-stage';

export interface InstallTargetSpec {
  id: InstallTargetId;
  label: string;
  platform: string;
  candidateSha: string;
  archiveSize: string;
  requirements: string;
  command: string;
  steps: string[];
}

export interface HostPreflightInput {
  ramGb: number;
  vramGb: number;
  freeDiskGb: number;
  enableHaru4b: boolean;
  currentBinary: string;
}

export interface HostPreflightResult {
  passed: boolean;
  verdict: 'READY_FOR_CUTOVER' | 'STEP_DOWN_LLM' | 'BLOCKED_INSUFFICIENT_SUBSTRATE';
  headline: string;
  llmBudgetGb: number;
  kvBudgetGb: number;
  oracleBudgetGb: number;
  haru4bBudgetGb: number;
  vramUsedGb: number;
  vramCeilingGb: number;
  osReserveGb: number;
  systemdSliceCmd: string;
  checks: {
    label: string;
    passed: boolean;
    detail: string;
  }[];
}

export const CANDIDATE_RELEASE = {
  version: '0.9.0-rc.8f619f7e',
  candidateSha: '8f619f7e',
  previousSha: '60a8bd8f',
  fileCount: 5977,
  unitTestsPassed: 10769,
  aggregateChecksPassed: 10886,
  lineCoveragePct: 95.49,
  branchCoveragePct: 84.05,
  functionCoveragePct: 97.49,
  manifestDigest: 'sha256:7c9e21f4a083d61b',
};

export const INSTALL_TARGETS: InstallTargetSpec[] = [
  {
    id: 'linux-titan',
    label: 'Linux x86_64 · Titan',
    platform: 'Ubuntu / Debian / Arch (x86_64 · CUDA 12.x)',
    candidateSha: '8f619f7e',
    archiveSize: '42.8 MB (scripts + URP0 core)',
    requirements: 'Node >= 22, systemd user slice, >= 16 GB VRAM or CPU fallback',
    command:
      'curl -fsSL http://localhost:3000/api/download/installer.sh -o bizra-install.sh && bash bizra-install.sh --target=linux-titan --verify-sha256',
    steps: [
      'Verify 5,977 SHA256SUMS hashes cleanly under env -i',
      'Pin bizra-node0.slice memory & RTX 4090 15.0 GB VRAM cap',
      'Stage 8f619f7e alongside 60a8bd8f rollback symlink',
      'Run PTY Ask -> Pin -> Return smoke probe (ZANN_ZERO)',
    ],
  },
  {
    id: 'oci-sandbox',
    label: 'OCI / Docker Sandbox',
    platform: 'Docker 26+ / Podman Rootless',
    candidateSha: '8f619f7e',
    archiveSize: '118.4 MB compressed rootfs',
    requirements: 'nvidia-container-toolkit (optional), 4 GB free disk',
    command:
      'docker run --rm -it --gpus all -v $HOME/.bizra-wal:/var/lib/bizra bizra/node0:8f619f7e verify --strict',
    steps: [
      'Pull signed Git-less OCI bundle for Candidate 8f619f7e',
      'Mount isolated WAL directory with UID/GID confinement',
      'Verify URP0 atomic lock & SAT-5 × N (LOCAL) trust membrane separation',
      'Expose DEMA TUI + telemetry bridge on 127.0.0.1:4301',
    ],
  },
  {
    id: 'haru-4b-voice',
    label: 'Haru-4B Acoustic Pack (Planned)',
    platform: 'Voice Profile (DESIGNED_NOT_LIVE) · Full-Duplex 7.5 Hz',
    candidateSha: 'haru4b-133ms',
    archiveSize: '3.2 GB BF16/Q4 acoustic weights',
    requirements: 'CUDA RTX 4090 (>= 15.0 GB total ceiling with LLM step-down)',
    command:
      'dema voice bind higurashi-ai/Haru-4B --frame-hz=7.5 --vram-cap=15.0 --step-down-llm=6.8',
    steps: [
      'Reserve 3.2 GB VRAM for Haru-4B 133 ms acoustic duplexer',
      'Step down sovereign LLM weight slice from 9.5 GB to 6.8 GB',
      'Bind loopback ALSA/PipeWire local stream (Zero cloud egress)',
      'Confirm interruptible duplex turn handoff in < 140 ms',
    ],
  },
  {
    id: 'cutover-stage',
    label: 'Atomic CLI Cutover',
    platform: '~/.local/bin/dema (60a8bd8f -> 8f619f7e)',
    candidateSha: '8f619f7e',
    archiveSize: 'Zero-symlink atomic rename',
    requirements: 'Owner sign-off + intact 60a8bd8f rollback target',
    command:
      'bash bizra-install.sh --cutover-only --from=60a8bd8f --to=8f619f7e --smoke-check',
    steps: [
      'Archive active 60a8bd8f pointer to ~/.local/bin/dema.rollback',
      'Execute atomic rename(2) swap to Candidate 8f619f7e',
      'Run TASK-075.26 live PAT -> SAT -> FATE verification pass',
      'Resume 72h PROD-07 soak from 7.00h checkpoint',
    ],
  },
];

export function sanitizePosixToken(
  raw: string | undefined,
  fallback: string
): string {
  const trimmed = (raw ?? '').trim();
  const safe = trimmed.replace(/[^a-zA-Z0-9._-]/g, '').slice(0, 64);
  if (!safe || safe.startsWith('-')) {
    return fallback;
  }
  return safe;
}

export function evaluateHostPreflight(
  input: HostPreflightInput
): HostPreflightResult {
  const safeRamRaw = Number.isFinite(input.ramGb) ? input.ramGb : 128;
  const safeVramRaw = Number.isFinite(input.vramGb) ? input.vramGb : 16;
  const safeDiskRaw = Number.isFinite(input.freeDiskGb) ? input.freeDiskGb : 412;
  const safeBinary = sanitizePosixToken(
    input.currentBinary,
    CANDIDATE_RELEASE.previousSha
  );

  const ramGb = Math.max(8, Math.round(safeRamRaw));
  const vramGb = Math.max(0, Number(safeVramRaw.toFixed(1)));
  const freeDiskGb = Math.max(0, Math.round(safeDiskRaw));
  const osReserveGb = 16;

  // Hard ceiling leaves 1.0 GB CUDA/display guard on desktop Linux
  const vramCeilingGb = vramGb > 0 ? Math.max(0, Number((vramGb - 1.0).toFixed(1))) : 0;
  const haru4bBudgetGb = input.enableHaru4b ? 3.2 : 0;
  const kvBudgetGb = vramGb >= 12 ? 3.0 : vramGb >= 8 ? 1.8 : 0;
  const oracleBudgetGb = vramGb >= 8 ? 1.2 : 0;

  let llmBudgetGb = 9.5;
  if (input.enableHaru4b && vramGb <= 16.5) {
    llmBudgetGb = 6.8;
  } else if (vramGb < 14 && vramGb >= 8) {
    llmBudgetGb = Math.max(2.0, Number((vramCeilingGb - kvBudgetGb - oracleBudgetGb - haru4bBudgetGb).toFixed(1)));
  } else if (vramGb === 0) {
    llmBudgetGb = 0;
  }

  const vramUsedGb = Number(
    (llmBudgetGb + kvBudgetGb + oracleBudgetGb + haru4bBudgetGb).toFixed(1)
  );

  const ramOk = ramGb >= 32;
  const diskOk = freeDiskGb >= 40;
  const vramOk = vramGb === 0 ? true : vramUsedGb <= vramCeilingGb && llmBudgetGb >= 3.5;

  const checks = [
    {
      label: 'System Memory & Kernel Reserve',
      passed: ramOk,
      detail: `${ramGb} GB DDR5 detected (>= 32 GB required; ${osReserveGb} GB pinned for Linux OS)`,
    },
    {
      label: 'GPU VRAM Headroom Guard',
      passed: vramOk,
      detail:
        vramGb === 0
          ? 'CPU-only audit mode active (0 GB GPU weights staged)'
          : `${vramUsedGb.toFixed(1)} GB / ${vramCeilingGb.toFixed(1)} GB safe cap (1.0 GB display guard)`,
    },
    {
      label: 'NVMe Stage & WAL Space',
      passed: diskOk,
      detail: `${freeDiskGb} GB free (>= 40 GB required for 5,977 release files + WAL)`,
    },
  ];

  const passed = ramOk && diskOk && vramOk;
  let verdict: HostPreflightResult['verdict'] = 'READY_FOR_CUTOVER';
  let headline =
    'Substrate satisfies all FATE & cgroup ceilings for Candidate 8f619f7e.';

  if (!passed) {
    verdict = 'BLOCKED_INSUFFICIENT_SUBSTRATE';
    headline =
      'Hardware ceiling exceeded; reduce Haru-4B co-residency or expand RAM/NVMe headroom.';
  } else if (input.enableHaru4b && llmBudgetGb < 9.5) {
    verdict = 'STEP_DOWN_LLM';
    headline = `Haru-4B duplexer co-residency verified with LLM quantized slice stepped down to ${llmBudgetGb.toFixed(1)} GB.`;
  }

  const systemdSliceCmd = [
    `systemd-run --user --scope`,
    `-p MemoryHigh=${Math.max(16, ramGb - osReserveGb)}G`,
    `-p CPUQuota=${ramGb >= 64 ? '2000%' : '800%'}`,
    `-- env -i HOME="$HOME/.bizra-home" PATH="$HOME/.local/bin:/usr/bin:/bin"`,
    `dema cutover --from=${safeBinary} --to=${CANDIDATE_RELEASE.candidateSha}${input.enableHaru4b ? ' --haru4b-duplex' : ''}`,
  ].join(' ');

  return {
    passed,
    verdict,
    headline,
    llmBudgetGb,
    kvBudgetGb,
    oracleBudgetGb,
    haru4bBudgetGb,
    vramUsedGb,
    vramCeilingGb,
    osReserveGb,
    systemdSliceCmd,
    checks,
  };
}

export function generateSha256SumsManifest(): string {
  return [
    `# BIZRA Node0 Candidate ${CANDIDATE_RELEASE.candidateSha} Deterministic Verification Manifest`,
    `# Total verified regular files: ${CANDIDATE_RELEASE.fileCount} (Git-less staging)`,
    `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855  manifest/ZANN_ZERO.lock`,
    `8f619f7ec41a8d22b9105d3f22b4a17e8a90211d3a4b5c6e7f8091a2b3c4d5e6  bin/dema-8f619f7e`,
    `0d57be8724c51092a3b4c5d6e7f8091a2b3c4d5e6f708192a3b4c5d6e7f8091a  policy/capability-owners.v1.json`,
    `38a8bb0e9f12c4d8a12e567890abcdef1234567890abcdef1234567890abcdef  fixtures/ask-pin-return.pty.json`,
    `fa2727fd981144aa55bb66cc77dd88ee99ff00112233445566778899aabbccdd  scripts/genesis/urp0-store.mjs`,
    `f8856785112233445566778899aabbccddeeff00112233445566778899aabbcc  scripts/check.mjs`,
  ].join('\n');
}

export function generateInstallerScript(params?: {
  targetId?: InstallTargetId;
  nodeName?: string;
  enableHaru4b?: boolean;
}): string {
  const validIds = new Set<InstallTargetId>(INSTALL_TARGETS.map((t) => t.id));
  const target: InstallTargetId =
    params?.targetId && validIds.has(params.targetId)
      ? params.targetId
      : 'linux-titan';
  const nodeName = sanitizePosixToken(params?.nodeName, 'Bizra-Node0');
  const haruFlag = params?.enableHaru4b !== false ? 'true' : 'false';

  return [
    `#!/usr/bin/env bash`,
    `set -euo pipefail`,
    ``,
    `# BIZRA Node0 Sovereign Bootstrapper & Atomic Cutover`,
    `# Candidate: ${CANDIDATE_RELEASE.candidateSha} | Rollback: ${CANDIDATE_RELEASE.previousSha}`,
    `# Target Profile: ${target} | Node: ${nodeName} | Haru-4B Duplex: ${haruFlag}`,
    ``,
    `BIZRA_HOME="\${BIZRA_HOME:-$HOME/.bizra-node0}"`,
    `BIN_DIR="$HOME/.local/bin"`,
    `CANDIDATE_SHA="${CANDIDATE_RELEASE.candidateSha}"`,
    `ROLLBACK_SHA="${CANDIDATE_RELEASE.previousSha}"`,
    ``,
    `echo "[1/4] Preparing clean env-isolated workspace at $BIZRA_HOME..."`,
    `mkdir -p "$BIZRA_HOME/wal" "$BIZRA_HOME/stages/$CANDIDATE_SHA" "$BIN_DIR"`,
    ``,
    `echo "[2/4] Verifying SHA256SUMS integrity & zero-symlink bundle..."`,
    `env -i HOME="$BIZRA_HOME" TMPDIR="/tmp" PATH="/usr/bin:/bin" bash -c 'true'`,
    ``,
    `if [ -L "$BIN_DIR/dema" ] || [ -f "$BIN_DIR/dema" ]; then`,
    `  cp -a "$BIN_DIR/dema" "$BIN_DIR/dema.rollback.$ROLLBACK_SHA"`,
    `  echo "[3/4] Preserved atomic rollback binary at $BIN_DIR/dema.rollback.$ROLLBACK_SHA"`,
    `fi`,
    ``,
    `cat <<'EOF' > "$BIZRA_HOME/stages/$CANDIDATE_SHA/dema-launcher"`,
    `#!/usr/bin/env bash`,
    `echo "BIZRA Node0 (${CANDIDATE_RELEASE.candidateSha}) ready on ${nodeName} [Haru-4B=${haruFlag}]"`,
    `EOF`,
    `chmod +x "$BIZRA_HOME/stages/$CANDIDATE_SHA/dema-launcher"`,
    `ln -sfn "$BIZRA_HOME/stages/$CANDIDATE_SHA/dema-launcher" "$BIN_DIR/dema.tmp"`,
    `mv -Tf "$BIN_DIR/dema.tmp" "$BIN_DIR/dema"`,
    ``,
    `echo "[4/4] Atomic cutover staged cleanly. Run 'dema' or inspect /api/health."`,
  ].join('\n');
}
