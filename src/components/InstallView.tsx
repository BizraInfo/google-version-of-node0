import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  HardDrive,
  RefreshCw,
  ShieldCheck,
  Terminal,
} from 'lucide-react';
import {
  CANDIDATE_RELEASE,
  INSTALL_TARGETS,
  type HostPreflightResult,
  type InstallTargetId,
  evaluateHostPreflight,
} from '../engine/installManifest';
import type { AppView } from './TopBar';

interface InstallViewProps {
  onNavigate: (view: AppView) => void;
}

interface ReleaseDownloadArtifact {
  id: string;
  filename: string;
  url: string;
  sizeLabel: string;
  digest: string;
}

export const InstallView: React.FC<InstallViewProps> = ({ onNavigate }) => {
  const [selectedTargetId, setSelectedTargetId] =
    useState<InstallTargetId>('linux-titan');
  const [ramGb, setRamGb] = useState(128);
  const [vramGb, setVramGb] = useState(16);
  const [freeDiskGb, setFreeDiskGb] = useState(412);
  const [enableHaru4b, setEnableHaru4b] = useState(true);
  const [currentBinary, setCurrentBinary] = useState('60a8bd8f');
  const [copiedCmd, setCopiedCmd] = useState(false);
  const [copiedSlice, setCopiedSlice] = useState(false);

  const [downloads, setDownloads] = useState<ReleaseDownloadArtifact[]>([
    {
      id: 'installer',
      filename: 'bizra-node0-install.sh',
      url: '/api/download/installer.sh',
      sizeLabel: '2.1 KB',
      digest: 'sha256:8f619f7e-bootstrap',
    },
    {
      id: 'sha256sums',
      filename: 'SHA256SUMS-8f619f7e.txt',
      url: '/api/download/SHA256SUMS',
      sizeLabel: '1.2 KB',
      digest: CANDIDATE_RELEASE.manifestDigest,
    },
    {
      id: 'spec-bundle',
      filename: 'bizra-node0-bundle-8f619f7e.json',
      url: '/api/download/spec-bundle.json',
      sizeLabel: 'Live WAL + Spec',
      digest: 'sha256:wal-snapshot',
    },
  ]);

  const [preflight, setPreflight] = useState<HostPreflightResult>(() =>
    evaluateHostPreflight({
      ramGb: 128,
      vramGb: 16,
      freeDiskGb: 412,
      enableHaru4b: true,
      currentBinary: '60a8bd8f',
    })
  );
  const [verifyingServer, setVerifyingServer] = useState(false);
  const [serverVerifiedAt, setServerVerifiedAt] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/releases')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { downloads?: ReleaseDownloadArtifact[] } | null) => {
        if (Array.isArray(data?.downloads) && data.downloads.length > 0) {
          setDownloads(data.downloads);
        }
      })
      .catch(() => {
        // Fallback metadata already present
      });
  }, []);

  const selectedTarget =
    INSTALL_TARGETS.find((t) => t.id === selectedTargetId) ?? INSTALL_TARGETS[0];

  const handleRunServerPreflight = async (nextValues?: {
    ramGb?: number;
    vramGb?: number;
    freeDiskGb?: number;
    enableHaru4b?: boolean;
    currentBinary?: string;
  }) => {
    const payload = {
      ramGb: nextValues?.ramGb ?? ramGb,
      vramGb: nextValues?.vramGb ?? vramGb,
      freeDiskGb: nextValues?.freeDiskGb ?? freeDiskGb,
      enableHaru4b: nextValues?.enableHaru4b ?? enableHaru4b,
      currentBinary: nextValues?.currentBinary ?? currentBinary,
    };
    setPreflight(evaluateHostPreflight(payload));
    setVerifyingServer(true);

    try {
      const res = await fetch('/api/install/verify-host', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'bizra-node0-client',
        },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const remote = (await res.json()) as HostPreflightResult;
        setPreflight(remote);
        setServerVerifiedAt(new Date().toLocaleTimeString());
      }
    } catch {
      // Pure client fallback matches server result identically
    } finally {
      setVerifyingServer(false);
    }
  };

  const handleCopy = (kind: 'cmd' | 'slice', text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    if (kind === 'cmd') {
      setCopiedCmd(true);
      window.setTimeout(() => setCopiedCmd(false), 1800);
    } else {
      setCopiedSlice(true);
      window.setTimeout(() => setCopiedSlice(false), 1800);
    }
  };

  const totalBarGb = Math.max(16, vramGb);

  const runtimeOrigin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'http://localhost:3000';
  const displayCommand =
    selectedTarget.id === 'linux-titan'
      ? `curl -fsSL ${runtimeOrigin}/api/download/installer.sh -o bizra-install.sh && bash bizra-install.sh --target=linux-titan --verify-sha256`
      : selectedTarget.command;

  return (
    <div className="mx-auto max-w-[1280px] space-y-10 px-4 py-8 sm:px-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-[var(--rule)] pb-6 lg:flex-row lg:items-end">
        <div>
          <p className="font-mono-tabular text-xs text-[#AD914F]">
            Release &amp; Sovereign Deployment · Candidate {CANDIDATE_RELEASE.candidateSha}
          </p>
          <h1 className="font-display mt-1 text-3xl font-semibold text-[#F4EFE3] sm:text-4xl">
            Install &amp; Download Center
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-[#C8BFA7]">
            Install the Git-less Node0 release bundle, validate hardware VRAM
            headroom against the backend pre-flight oracle, and download signed
            cutover artifacts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('dema')}
            className="border border-[var(--rule)] bg-[#0F1626] px-4 py-2 text-xs font-medium text-[#F4EFE3] whitespace-nowrap hover:border-[#C9A962]"
          >
            Continue to Bond Wizard
          </button>
          <button
            type="button"
            onClick={() => onNavigate('blueprint')}
            className="border border-[#AD914F] bg-[#C9A962] px-4 py-2 text-xs font-semibold text-[#020408] whitespace-nowrap hover:bg-[#F4EFE3]"
          >
            View Animated Architecture
          </button>
        </div>
      </div>

      {/* Target Profile Selector + 1-Command Terminal Box */}
      <section
        aria-label="Target platform selector and install command"
        className="border border-[var(--rule)] bg-[#070C18] p-6 space-y-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            role="tablist"
            aria-label="Deployment target profiles"
            className="flex flex-wrap gap-1.5 border border-[var(--rule)] bg-[#020408] p-1"
          >
            {INSTALL_TARGETS.map((target) => {
              const active = target.id === selectedTargetId;
              return (
                <button
                  key={target.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedTargetId(target.id)}
                  className={`px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-[#0F1626] text-[#C9A962]'
                      : 'text-[#9A927B] hover:text-[#F4EFE3]'
                  }`}
                >
                  {target.label}
                </button>
              );
            })}
          </div>

          <span className="font-mono-tabular text-xs text-[#7BA098]">
            {selectedTarget.platform} · {selectedTarget.archiveSize}
          </span>
        </div>

        <div className="flex items-center justify-between gap-3 border border-[var(--rule)] bg-[#020408] px-4 py-3.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <Terminal className="h-4 w-4 shrink-0 text-[#C9A962]" aria-hidden="true" />
            <code className="font-mono-tabular truncate text-xs text-[#F4EFE3]">
              {displayCommand}
            </code>
          </div>
          <button
            type="button"
            onClick={() => handleCopy('cmd', displayCommand)}
            className="inline-flex items-center gap-1.5 border border-[var(--rule)] bg-[#0F1626] px-3 py-1.5 font-mono-tabular text-xs text-[#F4EFE3] whitespace-nowrap shrink-0 hover:border-[#C9A962]"
          >
            {copiedCmd ? (
              <Check className="h-3.5 w-3.5 text-[#7BA098]" aria-hidden="true" />
            ) : (
              <Copy className="h-3.5 w-3.5 text-[#C9A962]" aria-hidden="true" />
            )}
            {copiedCmd ? 'Copied Command' : 'Copy Command'}
          </button>
        </div>

        {/* Visual 4-Step Pipeline for Selected Target */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {selectedTarget.steps.map((stepText, idx) => (
            <div
              key={stepText}
              className="border border-[var(--rule)] bg-[#020408] p-3.5"
            >
              <span className="font-mono-tabular text-[11px] text-[#C9A962]">
                Step 0{idx + 1}
              </span>
              <p className="mt-1 text-xs leading-relaxed text-[#F4EFE3]">
                {stepText}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Real Full-Stack Downloadable Artifacts */}
      <section aria-label="Direct Release Downloads" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="font-mono-tabular text-xs text-[#AD914F]">
              Direct Verification Downloads · Served by Local Express API
            </p>
            <h2 className="font-display text-2xl font-semibold text-[#F4EFE3]">
              Download Sovereign Release Artifacts
            </h2>
          </div>
          <span className="font-mono-tabular text-xs text-[#9A927B]">
            5,977 Files · 95.49% Lines · Git-less Cutover Ready
          </span>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {downloads.map((item) => {
            const href =
              item.id === 'installer'
                ? `${item.url}?target=${selectedTargetId}&haru=${enableHaru4b}`
                : item.url;
            return (
              <div
                key={item.id}
                className="flex flex-col justify-between border border-[var(--rule)] bg-[#070C18] p-5 space-y-4"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between font-mono-tabular text-xs">
                    <span className="text-[#C9A962] font-semibold">
                      {item.filename}
                    </span>
                    <span className="text-[#9A927B]">{item.sizeLabel}</span>
                  </div>
                  <p className="font-mono-tabular text-[11px] text-[#7BA098]">
                    Digest: {item.digest}
                  </p>
                </div>

                <a
                  href={href}
                  download={item.filename}
                  className="inline-flex items-center justify-center gap-2 border border-[#AD914F] bg-[#C9A962] px-4 py-2 text-xs font-semibold text-[#020408] whitespace-nowrap transition-colors hover:bg-[#F4EFE3]"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  Download {item.filename}
                </a>
              </div>
            );
          })}
        </div>
      </section>

      {/* Interactive Backend Host Substrate Pre-Flight Verifier + Live VRAM Map */}
      <section
        aria-label="Host Substrate Pre-Flight Verifier"
        className="border border-[var(--rule)] bg-[#070C18] p-6 space-y-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--rule)] pb-4">
          <div className="flex items-center gap-2.5">
            <HardDrive className="h-4 w-4 text-[#C9A962]" aria-hidden="true" />
            <div>
              <h2 className="text-base font-semibold text-[#F4EFE3]">
                Live Host Pre-Flight &amp; VRAM Partition Verifier
              </h2>
              <p className="text-xs text-[#9A927B]">
                Validates host DDR5, RTX 4090 VRAM ceiling, and Haru-4B co-residency via /api/install/verify-host
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {serverVerifiedAt && (
              <span className="font-mono-tabular text-[11px] text-[#7BA098]">
                API Verified {serverVerifiedAt}
              </span>
            )}
            <button
              type="button"
              onClick={() => handleRunServerPreflight()}
              disabled={verifyingServer}
              className="inline-flex items-center gap-1.5 border border-[var(--rule)] bg-[#020408] px-3 py-1.5 text-xs font-medium text-[#C9A962] hover:border-[#C9A962]"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${verifyingServer ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              Verify Host via API
            </button>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Interactive Host Sliders */}
          <div className="space-y-4 lg:col-span-5">
            <div className="border border-[var(--rule)] bg-[#020408] p-3.5">
              <label
                htmlFor="preflight-ram"
                className="flex justify-between text-xs text-[#C8BFA7]"
              >
                <span>Host DDR5 Memory (GB)</span>
                <span className="font-mono-tabular text-[#C9A962]">{ramGb} GB</span>
              </label>
              <input
                id="preflight-ram"
                type="range"
                min={16}
                max={256}
                step={16}
                value={ramGb}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setRamGb(val);
                  handleRunServerPreflight({ ramGb: val });
                }}
                className="mt-2 w-full accent-[#C9A962]"
              />
            </div>

            <div className="border border-[var(--rule)] bg-[#020408] p-3.5">
              <label
                htmlFor="preflight-vram"
                className="flex justify-between text-xs text-[#C8BFA7]"
              >
                <span>GPU VRAM Capacity (GB)</span>
                <span className="font-mono-tabular text-[#7BA098]">{vramGb} GB</span>
              </label>
              <input
                id="preflight-vram"
                type="range"
                min={0}
                max={24}
                step={2}
                value={vramGb}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setVramGb(val);
                  handleRunServerPreflight({ vramGb: val });
                }}
                className="mt-2 w-full accent-[#C9A962]"
              />
            </div>

            <div className="border border-[var(--rule)] bg-[#020408] p-3.5">
              <label
                htmlFor="preflight-disk"
                className="flex justify-between text-xs text-[#C8BFA7]"
              >
                <span>Free NVMe Staging Space (GB)</span>
                <span className="font-mono-tabular text-[#F4EFE3]">
                  {freeDiskGb} GB
                </span>
              </label>
              <input
                id="preflight-disk"
                type="range"
                min={10}
                max={1000}
                step={10}
                value={freeDiskGb}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setFreeDiskGb(val);
                  handleRunServerPreflight({ freeDiskGb: val });
                }}
                className="mt-2 w-full accent-[#C9A962]"
              />
            </div>

            <label className="flex cursor-pointer items-center justify-between border border-[var(--rule)] bg-[#020408] p-3.5 text-xs text-[#F4EFE3]">
              <div>
                <span>Bind Haru-4B Voice Profile (DESIGNED_NOT_LIVE · +3.2 GB)</span>
                <p className="mt-0.5 text-[11px] text-[#9A927B]">
                  Automatically steps down LLM weights to stay below VRAM guard
                </p>
              </div>
              <input
                type="checkbox"
                checked={enableHaru4b}
                onChange={(e) => {
                  const checked = e.target.checked;
                  setEnableHaru4b(checked);
                  handleRunServerPreflight({ enableHaru4b: checked });
                }}
                className="ml-3 h-4 w-4 accent-[#C9A962]"
              />
            </label>

            <div className="border border-[var(--rule)] bg-[#020408] p-3.5">
              <label
                htmlFor="preflight-binary"
                className="block text-xs text-[#C8BFA7]"
              >
                Current Live Launcher Hash (Rollback Target)
              </label>
              <input
                id="preflight-binary"
                type="text"
                value={currentBinary}
                onChange={(e) => {
                  setCurrentBinary(e.target.value);
                  handleRunServerPreflight({ currentBinary: e.target.value });
                }}
                className="font-mono-tabular mt-1.5 w-full border border-[var(--rule)] bg-[#070C18] px-3 py-1.5 text-xs text-[#F4EFE3]"
              />
            </div>
          </div>

          {/* Right: Visual Partition Bar + Pre-flight Checklist + Systemd Slice Command */}
          <div className="space-y-4 lg:col-span-7">
            <div className="border border-[var(--rule)] bg-[#020408] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-mono-tabular text-xs font-semibold text-[#F4EFE3]">
                  <ShieldCheck
                    className={`h-4 w-4 ${
                      preflight.passed ? 'text-[#7BA098]' : 'text-[#C38787]'
                    }`}
                    aria-hidden="true"
                  />
                  {preflight.verdict}
                </span>
                <span className="font-mono-tabular text-xs text-[#C9A962]">
                  {preflight.vramUsedGb.toFixed(1)} GB / {preflight.vramCeilingGb.toFixed(1)} GB safe ceiling
                </span>
              </div>

              <p className="text-xs text-[#C8BFA7]">{preflight.headline}</p>

              {/* Visual Stacked Memory Partition Bar */}
              <div className="space-y-1.5 pt-1">
                <div className="flex h-6 w-full overflow-hidden border border-[var(--rule)] bg-[#0F1626]">
                  <div
                    style={{
                      width: `${(preflight.llmBudgetGb / totalBarGb) * 100}%`,
                    }}
                    className="bg-[#C9A962] transition-all duration-300"
                    title={`LLM ${preflight.llmBudgetGb} GB`}
                  />
                  <div
                    style={{
                      width: `${(preflight.kvBudgetGb / totalBarGb) * 100}%`,
                    }}
                    className="bg-[#AD914F] transition-all duration-300"
                    title={`KV Cache ${preflight.kvBudgetGb} GB`}
                  />
                  <div
                    style={{
                      width: `${(preflight.oracleBudgetGb / totalBarGb) * 100}%`,
                    }}
                    className="bg-[#D4A574] transition-all duration-300"
                    title={`P2 Oracle ${preflight.oracleBudgetGb} GB`}
                  />
                  {preflight.haru4bBudgetGb > 0 && (
                    <div
                      style={{
                        width: `${(preflight.haru4bBudgetGb / totalBarGb) * 100}%`,
                      }}
                      className="bg-[#7BA098] transition-all duration-300"
                      title={`Haru-4B ${preflight.haru4bBudgetGb} GB`}
                    />
                  )}
                </div>

                <div className="flex flex-wrap gap-x-4 gap-y-1 font-mono-tabular text-[11px] text-[#C8BFA7]">
                  <span className="text-[#C9A962]">
                    LLM {preflight.llmBudgetGb.toFixed(1)} GB
                  </span>
                  <span className="text-[#AD914F]">
                    KV {preflight.kvBudgetGb.toFixed(1)} GB
                  </span>
                  <span className="text-[#D4A574]">
                    P2 Embed {preflight.oracleBudgetGb.toFixed(1)} GB
                  </span>
                  <span className="text-[#7BA098]">
                    Haru-4B {preflight.haru4bBudgetGb.toFixed(1)} GB
                  </span>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              {preflight.checks.map((chk) => (
                <div
                  key={chk.label}
                  className="flex flex-wrap items-center justify-between gap-2 border border-[var(--rule)] bg-[#020408] px-3.5 py-2.5 text-xs"
                >
                  <span className="font-medium text-[#F4EFE3]">{chk.label}</span>
                  <span
                    className={`font-mono-tabular ${
                      chk.passed ? 'text-[#7BA098]' : 'text-[#C38787]'
                    }`}
                  >
                    {chk.passed ? 'PASS' : 'BLOCK'} · {chk.detail}
                  </span>
                </div>
              ))}
            </div>

            <div className="border border-[var(--rule)] bg-[#020408] p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-mono-tabular text-[11px] text-[#AD914F]">
                  GENERATED SYSTEMD CGROUP + CUTOVER COMMAND
                </span>
                <button
                  type="button"
                  onClick={() => handleCopy('slice', preflight.systemdSliceCmd)}
                  className="font-mono-tabular text-[11px] text-[#C9A962] hover:underline"
                >
                  {copiedSlice ? 'Copied Slice' : 'Copy Slice'}
                </button>
              </div>
              <pre className="overflow-x-auto whitespace-pre-wrap font-mono-tabular text-xs leading-relaxed text-[#F4EFE3]">
                {preflight.systemdSliceCmd}
              </pre>
            </div>
          </div>
        </div>
      </section>

      {/* Local-First Model Weights, Hugging Face Pi-Loop & MoE Commands */}
      <section
        aria-label="Local Sovereign LLM Provisioning Commands"
        className="border border-[var(--rule)] bg-[#070C18] p-6 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--rule)] pb-3">
          <div>
            <p className="font-mono-tabular text-xs text-[#AD914F]">
              Local-First Inference · Ollama &amp; llama.cpp Modelfiles
            </p>
            <h2 className="text-base font-semibold text-[#F4EFE3]">
              Install Local Models (Gemma 4 12B · Qwen 3.8 27B + HF Pi-Loop · Qwen 4 35B-A3B MoE)
            </h2>
          </div>
          <span className="font-mono-tabular text-[11px] text-[#7BA098]">
            RTX 4090 15.0 GB Cap + 128 GB DDR5 Hybrid
          </span>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {[
            {
              title: 'Gemma 4 12B · Q4_K_M',
              tag: '9.8 GB Pure GPU · Co-Resident Haru-4B',
              snippet: `ollama pull gemma4:12b-q4_k_m\nOLLAMA_MAX_LOADED_MODELS=2 OLLAMA_GPU_OVERHEAD=1073741824 ollama serve`,
            },
            {
              title: 'Qwen 3.8 27B + Pi-Loop HF',
              tag: '11.4 GB GPU + 8.2 GB DDR5 · 2-Pass',
              snippet: `FROM qwen3.8:27b-instruct-q4_K_M\nADAPTER https://huggingface.co/piloop-adapters/qwen3.8-27b-pi-loop\nPARAMETER num_ctx 32768`,
            },
            {
              title: 'Qwen 4 35B-A3B Sparse MoE',
              tag: '3B Active · Hot Attn GPU + Cold Experts DDR5',
              snippet: `llama-server -hf Qwen/Qwen4-35B-A3B-GGUF:Q4_K_M \\\n  --ctx-size 32768 --n-gpu-layers 28 -ot "exps=CPU" --port 8080`,
            },
          ].map((item) => (
            <div
              key={item.title}
              className="flex flex-col justify-between border border-[var(--rule)] bg-[#020408] p-4 space-y-3"
            >
              <div className="space-y-1">
                <p className="font-mono-tabular text-xs font-semibold text-[#C9A962]">
                  {item.title}
                </p>
                <p className="font-mono-tabular text-[11px] text-[#7BA098]">
                  {item.tag}
                </p>
              </div>
              <pre className="overflow-x-auto whitespace-pre-wrap border border-[var(--rule)] bg-[#070C18] p-2.5 font-mono-tabular text-[11px] leading-relaxed text-[#E9DFC5]">
                {item.snippet}
              </pre>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
