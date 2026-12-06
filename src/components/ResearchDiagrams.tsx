import React, { useEffect, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import type { BondedPersona } from '../types/bizra';

interface Node0MembraneFigureProps {
  persona: BondedPersona;
  receiptCount: number;
  verifiedCount: number;
  totalTasks: number;
}

const SHARD_COORDS = [
  { id: 'P1', role: 'Archivist', x: 165, y: 82 },
  { id: 'P2', role: 'Extractor', x: 300, y: 54 },
  { id: 'P3', role: 'Cartographer', x: 435, y: 82 },
  { id: 'P4', role: 'Scout', x: 475, y: 174 },
  { id: 'P5', role: 'Applicability', x: 375, y: 238 },
  { id: 'P6', role: 'Reproduction', x: 225, y: 238 },
  { id: 'SAT', role: 'SAT-5 (LOCAL)', x: 125, y: 174 },
];

export const Node0MembraneFigure: React.FC<Node0MembraneFigureProps> = ({
  persona,
  receiptCount,
  verifiedCount,
  totalTasks,
}) => {
  const [paused, setPaused] = useState(false);
  const [tick, setTick] = useState(1028);

  useEffect(() => {
    if (paused) return;
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    const timer = window.setInterval(() => {
      setTick((prev) => prev + 1);
    }, 650);
    return () => window.clearInterval(timer);
  }, [paused]);

  const activeShardIdx = tick % SHARD_COORDS.length;
  const activeShard = SHARD_COORDS[activeShardIdx];
  const haruActive = persona.voiceMode === 'HARU_4B_DUPLEX';

  return (
    <figure className="mt-6 border border-[var(--rule)] bg-[#070C18] p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[var(--rule)] pb-3 font-mono-tabular text-[11px]">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[#C8BFA7]">
          <span className="text-[#C9A962]">
            tick {tick.toLocaleString()}
          </span>
          <span aria-hidden="true" className="hidden sm:inline">·</span>
          <span>
            active hop: {activeShard.id} {activeShard.role} → P7 SCRIBE
          </span>
          <span aria-hidden="true" className="hidden sm:inline">·</span>
          <span className="text-[#7BA098]">
            {haruActive ? 'Haru-4B Profile (DESIGNED_NOT_LIVE)' : 'Text-First TUI'}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          aria-label={paused ? 'Resume topology telemetry pulse' : 'Pause topology telemetry pulse'}
          className="inline-flex items-center gap-1.5 border border-[var(--rule)] bg-[#020408] px-2.5 py-1 text-[11px] text-[#C8BFA7] hover:border-[#C9A962] hover:text-[#F4EFE3]"
        >
          {paused ? (
            <>
              <Play className="h-3 w-3" aria-hidden="true" />
              Resume
            </>
          ) : (
            <>
              <Pause className="h-3 w-3" aria-hidden="true" />
              Pause
            </>
          )}
        </button>
      </div>

      <div className="mt-3 w-full overflow-hidden">
        <svg
          viewBox="0 0 600 280"
          role="img"
          aria-label="Isometric architecture diagram of BIZRA Node0 PAT-7 shards circling the central P7 SCRIBE and FATE Gate membrane"
          className="mx-auto h-auto w-full max-w-[680px]"
        >
          <defs>
            <pattern
              id="iso-grid"
              width="30"
              height="30"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 30 0 L 0 0 0 30"
                fill="none"
                stroke="rgba(244,239,227,0.04)"
                strokeWidth="1"
              />
            </pattern>
          </defs>

          <rect x="0" y="0" width="600" height="280" fill="url(#iso-grid)" />

          {/* Outer Membrane Ellipse */}
          <ellipse
            cx="300"
            cy="148"
            rx="222"
            ry="104"
            fill="none"
            stroke="rgba(201,169,98,0.22)"
            strokeDasharray="4 4"
            strokeWidth="1"
          />

          {/* Connections from each shard to center SCRIBE/FATE core */}
          {SHARD_COORDS.map((node, idx) => {
            const isActive = idx === activeShardIdx;
            return (
              <line
                key={`edge-${node.id}`}
                x1={node.x}
                y1={node.y}
                x2={300}
                y2={148}
                stroke={isActive ? '#C9A962' : 'rgba(123,160,152,0.24)'}
                strokeWidth={isActive ? 1.8 : 1}
              />
            );
          })}

          {/* Central Sovereign Gate Tower (isometric block) */}
          <g>
            <polygon
              points="300,104 342,126 300,148 258,126"
              fill="#0F1626"
              stroke="#C9A962"
              strokeWidth="1.4"
            />
            <polygon
              points="258,126 300,148 300,188 258,166"
              fill="#070C18"
              stroke="#AD914F"
              strokeWidth="1.2"
            />
            <polygon
              points="342,126 300,148 300,188 342,166"
              fill="#020408"
              stroke="#AD914F"
              strokeWidth="1.2"
            />
            <text
              x="300"
              y="129"
              textAnchor="middle"
              fill="#C9A962"
              fontSize="9"
              fontFamily="IBM Plex Mono, monospace"
              fontWeight="600"
            >
              FATE GATE
            </text>
            <text
              x="300"
              y="170"
              textAnchor="middle"
              fill="#7BA098"
              fontSize="8"
              fontFamily="IBM Plex Mono, monospace"
            >
              P7 SCRIBE
            </text>
          </g>

          {/* 7 Actor/Verifier Shards */}
          {SHARD_COORDS.map((node, idx) => {
            const isActive = idx === activeShardIdx;
            return (
              <g key={node.id}>
                <polygon
                  points={`${node.x},${node.y - 16} ${node.x + 34},${node.y} ${node.x},${node.y + 16} ${node.x - 34},${node.y}`}
                  fill={isActive ? '#172136' : '#0B1120'}
                  stroke={isActive ? '#C9A962' : 'rgba(244,239,227,0.22)'}
                  strokeWidth={isActive ? 1.5 : 1}
                />
                <text
                  x={node.x}
                  y={node.y - 1}
                  textAnchor="middle"
                  fill={isActive ? '#C9A962' : '#F4EFE3'}
                  fontSize="8.5"
                  fontFamily="IBM Plex Mono, monospace"
                  fontWeight="600"
                >
                  {node.id}
                </text>
                <text
                  x={node.x}
                  y={node.y + 9}
                  textAnchor="middle"
                  fill="#9A927B"
                  fontSize="7"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  {node.role}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <figcaption className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--rule)] pt-3 text-xs text-[#9A927B]">
        <span>
          Figure 1 · Sovereign PAT-7 specialist shards synchronized across the Singular URP SAT-5 × N (LOCAL) / FATE verification membrane.
        </span>
        <span className="font-mono-tabular text-[#C8BFA7]">
          {verifiedCount}/{totalTasks} DoD Verified · {receiptCount} Chained Receipts
        </span>
      </figcaption>
    </figure>
  );
};

interface DiffusionExperimentFigureProps {
  diffusionSteps: number;
  injectNoise: boolean;
  onChangeSteps: (steps: number) => void;
  onToggleNoise: (enabled: boolean) => void;
  trajectory: {
    step: number;
    snrPct: number;
    snrDb: number;
    vetoTriggered: boolean;
  }[];
}

export const DiffusionExperimentFigure: React.FC<
  DiffusionExperimentFigureProps
> = ({
  diffusionSteps,
  injectNoise,
  onChangeSteps,
  onToggleNoise,
  trajectory,
}) => {
  const latest = trajectory[trajectory.length - 1] ?? {
    step: 1,
    snrPct: 0,
    snrDb: 0,
    vetoTriggered: false,
  };

  return (
    <figure className="my-6 border border-[var(--rule)] bg-[#070C18] p-5">
      <div className="flex flex-col justify-between gap-4 border-b border-[var(--rule)] pb-4 sm:flex-row sm:items-end">
        <div>
          <p className="font-mono-tabular text-[11px] text-[#AD914F]">
            Interactive Experiment · HyperGraph Diffusion Amplifier
          </p>
          <p className="mt-1 text-sm font-semibold text-[#F4EFE3]">
            Signal-to-Noise Ratio &amp; S3* Veto Boundary Across {diffusionSteps} Diffusion Steps
          </p>
        </div>

        <div className="font-mono-tabular text-xs">
          <span
            className={
              latest.vetoTriggered ? 'text-[#C38787]' : 'text-[#7BA098]'
            }
          >
            {latest.vetoTriggered
              ? `S3* VETO · SNR ${latest.snrPct.toFixed(1)}% (${latest.snrDb.toFixed(1)} dB)`
              : `CLEAN · SNR ${latest.snrPct.toFixed(1)}% (+${latest.snrDb.toFixed(1)} dB)`}
          </span>
        </div>
      </div>

      {/* Interactive Controls */}
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div className="border border-[var(--rule)] bg-[#020408] p-3.5">
          <label
            htmlFor="monograph-diffusion-steps"
            className="flex justify-between text-xs text-[#C8BFA7]"
          >
            <span>Diffusion Relaxation Steps (k)</span>
            <span className="font-mono-tabular text-[#C9A962]">
              {diffusionSteps} steps
            </span>
          </label>
          <input
            id="monograph-diffusion-steps"
            type="range"
            min={2}
            max={6}
            step={1}
            value={diffusionSteps}
            onChange={(e) => onChangeSteps(Number(e.target.value))}
            className="mt-2 w-full accent-[#C9A962]"
          />
        </div>

        <label className="flex cursor-pointer items-center justify-between border border-[var(--rule)] bg-[#020408] p-3.5 text-xs text-[#F4EFE3]">
          <div>
            <span>Inject Unverified Overclaim Noise</span>
            <p className="mt-0.5 text-[11px] text-[#9A927B]">
              Tests Rule 04 exponential S3* decay against premature closure claims
            </p>
          </div>
          <input
            type="checkbox"
            checked={injectNoise}
            onChange={(e) => onToggleNoise(e.target.checked)}
            className="ml-3 h-4 w-4 shrink-0 accent-[#C9A962]"
          />
        </label>
      </div>

      {/* Tabular Bar Plot */}
      <div className="mt-5 grid grid-cols-6 gap-2 border border-[var(--rule)] bg-[#020408] p-4 items-end h-[170px]">
        {Array.from({ length: 6 }, (_, i) => {
          const point = trajectory[i];
          const active = Boolean(point);
          const heightPct = point ? Math.max(8, Math.min(100, point.snrPct)) : 0;
          return (
            <div
              key={`bar-${i + 1}`}
              className="flex h-full flex-col justify-end items-center gap-1.5"
            >
              <span className="font-mono-tabular text-[11px] text-[#C8BFA7]">
                {point ? `${point.snrPct.toFixed(0)}%` : '—'}
              </span>
              <div className="flex w-full max-w-[38px] flex-1 items-end bg-[#0F1626]/50">
                <div
                  className={`w-full transition-all duration-300 ${
                    !active
                      ? 'bg-transparent'
                      : point.vetoTriggered
                        ? 'bg-[#C38787]'
                        : 'bg-[#C9A962]'
                  }`}
                  style={{ height: `${heightPct}%` }}
                />
              </div>
              <span className="font-mono-tabular text-[10px] text-[#9A927B]">
                k={i + 1}
              </span>
            </div>
          );
        })}
      </div>

      <figcaption className="mt-3 text-xs text-[#9A927B]">
        Figure 2 · Empirical HyperGraph SNR trajectory computed live from the BIZRA autopoietic diffusion kernel. Unproven edges trigger S3* suppression automatically.
      </figcaption>
    </figure>
  );
};

