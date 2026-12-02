import React, { useMemo, useState } from 'react';
import { Cpu, HardDrive, RotateCcw, ShieldAlert, ShieldCheck } from 'lucide-react';
import {
  DEFAULT_WORKLOAD_PROFILE,
  HARU_4B_VOICE_SPEC,
  LIVE_NODE0_RUNTIME,
  STORAGE_PARTITIONS,
  TITAN_18_HX_SPEC,
  evaluateHostAllocation,
  type Node0WorkloadProfile,
} from '../engine/hostSubstrate';

export const HostSubstratePanel: React.FC = () => {
  const [profile, setProfile] = useState<Node0WorkloadProfile>(
    DEFAULT_WORKLOAD_PROFILE
  );

  const check = useMemo(
    () => evaluateHostAllocation(TITAN_18_HX_SPEC, profile),
    [profile]
  );

  const updateField = (
    key: keyof Node0WorkloadProfile,
    value: number
  ) => {
    setProfile((prev) => ({ ...prev, [key]: value }));
  };

  return (
    <section
      aria-label="Node0 Host Hardware Substrate and Realm Budget"
      className="space-y-6"
    >
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="font-mono-tabular text-xs text-[#AD914F]">
            Node0 Physical Substrate · Linux · MMORPG Actor-Shard & Tick Architecture
          </p>
          <h2 className="font-display mt-1 text-2xl font-semibold text-[#F4EFE3] sm:text-3xl">
            MSI Titan 18 HX Resource & Determinism Budget
          </h2>
        </div>

        <button
          type="button"
          onClick={() => setProfile(DEFAULT_WORKLOAD_PROFILE)}
          className="inline-flex items-center gap-1.5 border border-[var(--rule)] bg-[#0F1626] px-3.5 py-2 text-xs font-medium text-[#C8BFA7] whitespace-nowrap shrink-0 hover:border-[#C9A962] hover:text-[#F4EFE3]"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Reset Host Budget
        </button>
      </div>

      {/* Hardware Spec Strip */}
      <div className="grid grid-cols-2 border border-[var(--rule)] bg-[#070C18] lg:grid-cols-4">
        <div className="border-b border-r border-[var(--rule)] p-4 lg:border-b-0">
          <p className="text-xs text-[#9A927B]">Compute Engine</p>
          <p className="mt-1 text-sm font-semibold text-[#F4EFE3]">
            {TITAN_18_HX_SPEC.cpuModel}
          </p>
          <p className="font-mono-tabular mt-1 text-xs text-[#C8BFA7]">
            {TITAN_18_HX_SPEC.cpuCores} Cores · {TITAN_18_HX_SPEC.cpuThreads} Threads
          </p>
        </div>

        <div className="border-b border-[var(--rule)] p-4 lg:border-b-0 lg:border-r">
          <p className="text-xs text-[#9A927B]">System Memory</p>
          <p className="font-mono-tabular mt-1 text-sm font-semibold text-[#F4EFE3]">
            {TITAN_18_HX_SPEC.totalRamGb} GB DDR5
          </p>
          <p className="font-mono-tabular mt-1 text-xs text-[#C8BFA7]">
            {check.ramUsedGb.toFixed(1)} GB assigned · {check.ramOsReserveGb.toFixed(1)} GB OS
          </p>
        </div>

        <div className="border-r border-[var(--rule)] p-4">
          <p className="text-xs text-[#9A927B]">Local Inference GPU</p>
          <p className="mt-1 text-sm font-semibold text-[#F4EFE3]">
            {TITAN_18_HX_SPEC.gpuModel}
          </p>
          <p className="font-mono-tabular mt-1 text-xs text-[#C8BFA7]">
            {check.vramUsedGb.toFixed(2)} / {TITAN_18_HX_SPEC.totalVramGb} GB VRAM
          </p>
        </div>

        <div className="p-4">
          <p className="text-xs text-[#9A927B]">Observed /data NVMe</p>
          <p className="font-mono-tabular mt-1 text-sm font-semibold text-[#F4EFE3]">
            {LIVE_NODE0_RUNTIME.nvmeDataVolume.usedTb} / {LIVE_NODE0_RUNTIME.nvmeDataVolume.totalTb} TB ({LIVE_NODE0_RUNTIME.nvmeDataVolume.usedPct}%)
          </p>
          <p className="font-mono-tabular mt-1 text-xs text-[#7BA098]">
            {LIVE_NODE0_RUNTIME.nvmeDataVolume.freeGb} GB free · {LIVE_NODE0_RUNTIME.nvmeDataVolume.device}
          </p>
        </div>
      </div>

      {/* Live Local Daemons & Soak Snapshot */}
      <div className="grid grid-cols-1 border border-[var(--rule)] bg-[#070C18] sm:grid-cols-2 lg:grid-cols-4">
        {LIVE_NODE0_RUNTIME.services.map((svc, idx) => (
          <div
            key={svc.unit}
            className={`p-4 ${
              idx < LIVE_NODE0_RUNTIME.services.length - 1
                ? 'border-b border-[var(--rule)] lg:border-b-0 lg:border-r'
                : ''
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono-tabular text-[11px] text-[#9A927B]">
                {svc.scope} · {svc.pid !== null ? `PID ${svc.pid}` : 'inactive'}
              </span>
              <span
                className={`font-mono-tabular text-[11px] font-medium ${
                  svc.activeState === 'active'
                    ? 'text-[#7BA098]'
                    : 'text-[#D4A574]'
                }`}
              >
                {svc.activeState.toUpperCase()}
              </span>
            </div>
            <p className="font-mono-tabular mt-1.5 text-xs font-semibold text-[#F4EFE3]">
              {svc.unit}
            </p>
            <p className="mt-1 text-xs text-[#C8BFA7]">{svc.detail}</p>
          </div>
        ))}
      </div>

      {/* Interactive Resource & Tick Budget Controls + Storage Map */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Controls */}
        <div className="min-w-0 space-y-4 border border-[var(--rule)] bg-[#070C18] p-5 lg:col-span-6">
          <div className="flex items-center justify-between border-b border-[var(--rule)] pb-3">
            <div className="flex items-center gap-2">
              <Cpu className="h-4 w-4 text-[#C9A962]" aria-hidden="true" />
              <h3 className="text-sm font-semibold text-[#F4EFE3]">
                VRAM, cgroup RAM & Tick-Rate Tuning
              </h3>
            </div>
            <div className="flex items-center gap-1.5">
              {check.fateResourceVerdict === 'PERMIT' ? (
                <ShieldCheck className="h-4 w-4 text-[#7BA098]" aria-hidden="true" />
              ) : (
                <ShieldAlert className="h-4 w-4 text-[#C38787]" aria-hidden="true" />
              )}
              <span
                className={`font-mono-tabular text-xs font-semibold ${
                  check.fateResourceVerdict === 'PERMIT'
                    ? 'text-[#7BA098]'
                    : 'text-[#C38787]'
                }`}
              >
                {check.fateResourceVerdict}
              </span>
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <label
                htmlFor="vram-model-slider"
                className="flex justify-between text-xs text-[#C8BFA7]"
              >
                <span>Sovereign Local LLM Weights (RTX 4090)</span>
                <span className="font-mono-tabular text-[#C9A962]">
                  {profile.localModelVramGb.toFixed(1)} GB
                </span>
              </label>
              <input
                id="vram-model-slider"
                type="range"
                min={4.0}
                max={14.5}
                step={0.5}
                value={profile.localModelVramGb}
                onChange={(e) =>
                  updateField('localModelVramGb', Number(e.target.value))
                }
                className="mt-1.5 w-full accent-[#C9A962]"
              />
            </div>

            <div>
              <label
                htmlFor="pat-ram-slider"
                className="flex justify-between text-xs text-[#C8BFA7]"
              >
                <span>PAT-7 Actor Shards & L2 Cache (128 GB DDR5)</span>
                <span className="font-mono-tabular text-[#C9A962]">
                  {profile.patShardRamGb} GB
                </span>
              </label>
              <input
                id="pat-ram-slider"
                type="range"
                min={8}
                max={96}
                step={4}
                value={profile.patShardRamGb}
                onChange={(e) =>
                  updateField('patShardRamGb', Number(e.target.value))
                }
                className="mt-1.5 w-full accent-[#C9A962]"
              />
            </div>

            <div>
              <label
                htmlFor="tick-interval-slider"
                className="flex justify-between text-xs text-[#C8BFA7]"
              >
                <span>Deterministic Control Tick Interval</span>
                <span className="font-mono-tabular text-[#7BA098]">
                  {profile.tickIntervalMs} ms ({check.tickRateHz} Hz)
                </span>
              </label>
              <input
                id="tick-interval-slider"
                type="range"
                min={100}
                max={1000}
                step={50}
                value={profile.tickIntervalMs}
                onChange={(e) =>
                  updateField('tickIntervalMs', Number(e.target.value))
                }
                className="mt-1.5 w-full accent-[#C9A962]"
              />
            </div>

            <label className="flex cursor-pointer items-center justify-between border border-[var(--rule)] bg-[#020408] px-3 py-2 text-xs text-[#F4EFE3]">
              <div>
                <span>
                  Mount {HARU_4B_VOICE_SPEC.repo} ({HARU_4B_VOICE_SPEC.frameHz} Hz /{' '}
                  {HARU_4B_VOICE_SPEC.frameMs} ms · +{HARU_4B_VOICE_SPEC.vramEstimateGb.toFixed(1)} GB VRAM)
                </span>
                <p className="mt-0.5 text-[11px] text-[#9A927B]">
                  {HARU_4B_VOICE_SPEC.roleBoundary}. Step sovereign LLM to &lt;= 7.5 GB for RTX 4090 co-residency.
                </p>
              </div>
              <input
                type="checkbox"
                checked={(profile.haruVoiceVramGb ?? 0) > 0}
                onChange={(e) =>
                  updateField(
                    'haruVoiceVramGb',
                    e.target.checked ? HARU_4B_VOICE_SPEC.vramEstimateGb : 0
                  )
                }
                className="ml-3 h-4 w-4 shrink-0 accent-[#C9A962]"
              />
            </label>
          </div>

          {check.warnings.length > 0 ? (
            <div className="border border-[#C38787]/60 bg-[#210F12] p-3 text-xs text-[#F4EFE3]">
              {check.warnings.map((w) => (
                <p key={w}>· {w}</p>
              ))}
            </div>
          ) : (
            <p className="border border-[var(--rule)] bg-[#020408] p-3 text-xs text-[#C8BFA7]">
              Headroom verified: {check.vramHeadroomGb.toFixed(2)} GB VRAM free for display/CUDA guard and {check.ramOsReserveGb.toFixed(1)} GB DDR5 reserved for Linux page cache.
            </p>
          )}
        </div>

        {/* 4 TB NVMe Partition & WAL Layout */}
        <div className="min-w-0 border border-[var(--rule)] bg-[#070C18] p-5 lg:col-span-6">
          <div className="flex items-center gap-2 border-b border-[var(--rule)] pb-3">
            <HardDrive className="h-4 w-4 text-[#7BA098]" aria-hidden="true" />
            <h3 className="text-sm font-semibold text-[#F4EFE3]">
              4 TB NVMe Partitioning · Event-Sourced WAL & Shards
            </h3>
          </div>

          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#0F1626] text-[#C9A962]">
                <tr>
                  <th className="px-3 py-2 font-medium">Mount</th>
                  <th className="px-3 py-2 text-right font-medium">Quota</th>
                  <th className="px-3 py-2 font-medium">Role</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--rule)]">
                {STORAGE_PARTITIONS.map((part) => (
                  <tr key={part.mount} className="hover:bg-[#0F1626]/40">
                    <td className="font-mono-tabular px-3 py-2 whitespace-nowrap text-[#F4EFE3]">
                      {part.mount}
                    </td>
                    <td className="font-mono-tabular px-3 py-2 text-right whitespace-nowrap text-[#C9A962]">
                      {part.quotaGb} GB
                    </td>
                    <td className="px-3 py-2 text-[#C8BFA7]">{part.purpose}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
};
