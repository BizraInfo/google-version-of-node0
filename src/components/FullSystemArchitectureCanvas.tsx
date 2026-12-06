import React, { useEffect, useState } from 'react';
import { Pause, Play, ShieldAlert, ShieldCheck } from 'lucide-react';
import { computeDiffusionTrajectory } from '../engine/researchMonograph';
import type { BondedPersona, FateEvaluationResult, NodeTask, ReceiptEntry } from '../types/bizra';

export type ArchitectureLayerId =
  | 'steward'
  | 'pat7'
  | 'diffusion'
  | 'fate'
  | 'sat3';

interface FullSystemArchitectureCanvasProps {
  persona: BondedPersona;
  tasks: NodeTask[];
  receipts: ReceiptEntry[];
  gateResult?: FateEvaluationResult;
  compact?: boolean;
  onInspectLayer?: (layer: ArchitectureLayerId) => void;
}

const PAT_ORBIT_NODES = [
  { id: 'P1', role: 'Archivist', angleDeg: -90 },
  { id: 'P2', role: 'Extractor', angleDeg: -30 },
  { id: 'P3', role: 'Mapper', angleDeg: 30 },
  { id: 'P4', role: 'Scout', angleDeg: 90 },
  { id: 'P5', role: 'Apply', angleDeg: 150 },
  { id: 'P6', role: 'Repro', angleDeg: 210 },
];

const LOOP_STATIONS = [
  'PERCEIVE',
  'RECALL',
  'REASON',
  'PLAN',
  'FATE GATE',
  'ACT & VERIFY',
  'REMEMBER',
];

const LAYER_INFO: {
  id: ArchitectureLayerId;
  label: string;
  spec: string;
}[] = [
  {
    id: 'steward',
    label: '01 · Steward & Z Fold6',
    spec: 'Human steward owns root identity (Node0 + Galaxy Z Fold6 companion with separate key, NOT Node1); Haru-4B 7.5 Hz audio is budgeted (+3.2 GB VRAM, DESIGNED_NOT_LIVE).',
  },
  {
    id: 'pat7',
    label: '02 · PAT-7 + BAT',
    spec: 'Archivist, Extractor, Cartographer, Scout, Applicability & Reproduction orbit P7 Scribe alongside ephemeral BAT execution swarms.',
  },
  {
    id: 'diffusion',
    label: '03 · Diffusion SNR',
    spec: 'Exponentially decays unproven overclaims under S3* and locks macro transitions with multi-sample hysteresis.',
  },
  {
    id: 'fate',
    label: '04 · FATE Membrane',
    spec: 'Non-circular Lease v0.2 & Privacy Class Crossing guard enforcing CLAIM_MUST_BIND, ZANN_ZERO, CRYPTO-AGILITY-1A, and Zero-P2P Law.',
  },
  {
    id: 'sat3',
    label: '05 · Singular URP · SAT-5',
    spec: 'One Singular URP hosting SAT-5 × N (LOCAL at Node0 until Node1 exists); commits chained SHA-256 receipts under the 15.0 GB RTX 4090 ceiling.',
  },
];

export const FullSystemArchitectureCanvas: React.FC<
  FullSystemArchitectureCanvasProps
> = ({ persona, tasks, receipts, gateResult, compact = false }) => {
  const [playing, setPlaying] = useState(true);
  const [injectNoise, setInjectNoise] = useState(false);
  const [activeLayer, setActiveLayer] = useState<ArchitectureLayerId>('fate');
  const [phase, setPhase] = useState(0); // continuous 0..1000 cycle

  useEffect(() => {
    if (!playing) return;
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(64, now - lastTs);
      lastTs = now;
      setPhase((prev) => (prev + dt * 0.14) % 1000);
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [playing]);

  const activeOrbitIndex = Math.floor((phase / 1000) * PAT_ORBIT_NODES.length);
  const activeStationIndex = Math.floor((phase / 1000) * LOOP_STATIONS.length);
  const haruActive = persona.voiceMode === 'HARU_4B_DUPLEX';
  const verifiedCount = tasks.filter((t) => t.status === 'VERIFIED').length;

  const trajectory = computeDiffusionTrajectory({
    maxSteps: 4,
    injectOverclaimNoise: injectNoise,
  });
  const latestSnr = trajectory[trajectory.length - 1];
  const packetProgress = (phase % 250) / 250; // 0 -> 1 crossing cycle

  // Signal packet traveling from P7 (430,220) to FATE Membrane (585,220) then either SAT-3 (775,220) or bounces back
  const gateBlocked = injectNoise || gateResult?.verdict === 'STOP_AND_QUARANTINE';
  let packetX = 430;
  let packetColor = '#C9A962';
  let packetStatusText = 'CROSSING FATE';

  if (gateBlocked) {
    // Travels to gate x=570 then deflects back toward P7 for Rule 01 correction
    if (packetProgress < 0.55) {
      packetX = 430 + (packetProgress / 0.55) * 140;
      packetColor = '#C9A962';
      packetStatusText = 'INSPECTING PROOF';
    } else {
      const backRatio = (packetProgress - 0.55) / 0.45;
      packetX = 570 - backRatio * 140;
      packetColor = '#C38787';
      packetStatusText = 'S3* VETO · CORRECT';
    }
  } else {
    packetX = 430 + packetProgress * 335;
    packetColor = packetProgress > 0.48 ? '#7BA098' : '#C9A962';
    packetStatusText = packetProgress > 0.48 ? 'SAT-5 (LOCAL)' : 'CROSSING FATE';
  }

  // Secondary packet from Steward (236,220) -> P7 (390,220)
  const inboundProgress = ((phase + 110) % 250) / 250;
  const inboundX = 236 + inboundProgress * 154;

  // Center coordinates for PAT-7 ring
  const cx = 430;
  const cy = 220;
  const rOrbit = 98;

  // Titan VRAM stack percentages
  const llmGb = haruActive ? 6.8 : 9.5;
  const kvGb = 3.0;
  const oracleGb = 1.2;
  const haruGb = haruActive ? 3.2 : 0;

  return (
    <section
      aria-label="Live Complete Node0 System Architecture"
      className="border border-[var(--rule)] bg-[#070C18]"
    >
      {/* Interactive Telemetry & Control Ribbon */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--rule)] px-4 py-3 sm:px-6">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono-tabular text-xs">
          <span className="font-semibold text-[#C9A962]">
            LIVE TOPOLOGY · {LOOP_STATIONS[activeStationIndex]}
          </span>
          <span
            className={
              gateBlocked ? 'text-[#C38787]' : 'text-[#7BA098]'
            }
          >
            {gateBlocked
              ? `MEMBRANE BLOCKED · SNR ${latestSnr.snrPct.toFixed(1)}%`
              : `PERMIT PATH · SNR ${latestSnr.snrPct.toFixed(1)}% (+${latestSnr.snrDb.toFixed(1)} dB)`}
          </span>
          <span className="text-[#C8BFA7]">
            {verifiedCount}/{tasks.length} DoD · {receipts.length} Receipts
            {gateResult && gateResult.verdict !== 'PERMIT' && !injectNoise
              ? ' · Custody Pending'
              : ''}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setInjectNoise((v) => !v)}
            aria-pressed={injectNoise}
            className={`inline-flex items-center gap-1.5 border px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
              injectNoise
                ? 'border-[#C38787] bg-[#210F12] text-[#F4EFE3]'
                : 'border-[var(--rule)] bg-[#020408] text-[#C8BFA7] hover:border-[#C38787]'
            }`}
          >
            {injectNoise ? (
              <ShieldAlert className="h-3.5 w-3.5 text-[#C38787]" aria-hidden="true" />
            ) : (
              <ShieldCheck className="h-3.5 w-3.5 text-[#7BA098]" aria-hidden="true" />
            )}
            {injectNoise ? 'Clear Overclaim Noise' : 'Inject Overclaim Noise'}
          </button>

          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            aria-label={playing ? 'Pause system architecture animation' : 'Resume system architecture animation'}
            className="inline-flex items-center gap-1.5 border border-[var(--rule)] bg-[#020408] px-3 py-1.5 text-xs font-medium text-[#C8BFA7] whitespace-nowrap hover:border-[#C9A962] hover:text-[#F4EFE3]"
          >
            {playing ? (
              <>
                <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                Pause
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                Play
              </>
            )}
          </button>
        </div>
      </div>

      {/* Main Animated Complete System Diagram */}
      <div className={`w-full overflow-hidden bg-[#020408] ${compact ? 'px-2 py-3' : 'px-3 py-4 sm:px-6 sm:py-5'}`}>
        <svg
          viewBox="0 0 1120 420"
          role="img"
          aria-label="Animated end-to-end BIZRA Node0 architecture showing Steward & Galaxy Z Fold6 companion, Haru-4B voice budget, PAT-7 Scribe ring & BAT swarm, Diffusion & HHMM reasoning, non-circular FATE Gate membrane, One Singular URP SAT-5 x N (LOCAL), SHA-256 WAL ledger, and MSI Titan 18 HX VRAM budget"
          className="mx-auto h-auto w-full max-w-[1180px]"
        >
          <defs>
            <pattern
              id="arch-grid"
              width="28"
              height="28"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 28 0 L 0 0 0 28"
                fill="none"
                stroke="rgba(244,239,227,0.035)"
                strokeWidth="1"
              />
            </pattern>
          </defs>

          <rect x="0" y="0" width="1120" height="420" fill="url(#arch-grid)" />

          {/* ZONE CONTAINERS */}
          {/* 1. Steward + Haru-4B Zone */}
          <g
            onClick={() => setActiveLayer('steward')}
            className="cursor-pointer"
          >
            <rect
              x="20"
              y="32"
              width="216"
              height="356"
              fill={activeLayer === 'steward' ? '#0C1426' : '#070C18'}
              stroke={activeLayer === 'steward' ? '#C9A962' : 'rgba(244,239,227,0.14)'}
              strokeWidth={activeLayer === 'steward' ? 1.5 : 1}
            />
            <text
              x="34"
              y="56"
              fill="#AD914F"
              fontSize="10"
              fontFamily="IBM Plex Mono, monospace"
            >
              01 · STEWARD &amp; VOICE
            </text>

            {/* Steward Node */}
            <rect
              x="34"
              y="76"
              width="188"
              height="74"
              fill="#020408"
              stroke="rgba(201,169,98,0.45)"
              strokeWidth="1"
            />
            <text
              x="46"
              y="100"
              fill="#F4EFE3"
              fontSize="11.5"
              fontWeight="600"
              fontFamily="IBM Plex Mono, monospace"
            >
              {persona.name} ({persona.bondStatus})
            </text>
            <text
              x="46"
              y="120"
              fill="#C8BFA7"
              fontSize="9.5"
              fontFamily="IBM Plex Mono, monospace"
            >
              {persona.ownerHandle}
            </text>
            <text
              x="46"
              y="138"
              fill="#7BA098"
              fontSize="9"
              fontFamily="IBM Plex Mono, monospace"
            >
              Ask -&gt; Pin -&gt; WAL Custody
            </text>

            {/* Haru-4B Live Animated Acoustic Waveform Box */}
            <rect
              x="34"
              y="174"
              width="188"
              height="122"
              fill="#020408"
              stroke={haruActive ? 'rgba(123,160,152,0.5)' : 'rgba(244,239,227,0.14)'}
              strokeWidth="1"
            />
            <text
              x="46"
              y="196"
              fill="#7BA098"
              fontSize="9.5"
              fontFamily="IBM Plex Mono, monospace"
            >
              {haruActive ? 'HARU-4B (DESIGNED 7.5Hz)' : 'TEXT-FIRST TUI MODE'}
            </text>
            {Array.from({ length: 16 }, (_, idx) => {
              const barX = 48 + idx * 10.1;
              const wave = haruActive
                ? Math.abs(Math.sin((phase / 32) + idx * 0.55)) * 42 + 8
                : 4;
              const barY = 258 - wave;
              return (
                <rect
                  key={`wave-${idx}`}
                  x={barX}
                  y={barY}
                  width="6"
                  height={wave}
                  fill={haruActive ? (idx % 3 === 0 ? '#C9A962' : '#7BA098') : '#3D3A30'}
                />
              );
            })}
            <text
              x="46"
              y="282"
              fill="#9A927B"
              fontSize="8.5"
              fontFamily="IBM Plex Mono, monospace"
            >
              {haruActive ? '133 ms profile · Not live here' : '0.0 GB acoustic allocation'}
            </text>

            {/* Zero Egress Seal */}
            <rect
              x="34"
              y="314"
              width="188"
              height="54"
              fill="#020408"
              stroke="rgba(244,239,227,0.14)"
            />
            <text
              x="46"
              y="335"
              fill="#C8BFA7"
              fontSize="9.5"
              fontFamily="IBM Plex Mono, monospace"
            >
              Z FOLD6 COMPANION (NODE0)
            </text>
            <text
              x="46"
              y="353"
              fill="#9A927B"
              fontSize="8.5"
              fontFamily="IBM Plex Mono, monospace"
            >
              PRIVATE_LOCAL · Separate Key
            </text>
          </g>

          {/* 2 & 3. PAT-7 Closed Loop + Diffusion Core */}
          <g
            onClick={() => setActiveLayer('pat7')}
            className="cursor-pointer"
          >
            <rect
              x="260"
              y="32"
              width="310"
              height="356"
              fill={
                activeLayer === 'pat7' || activeLayer === 'diffusion'
                  ? '#0B1324'
                  : '#070C18'
              }
              stroke={
                activeLayer === 'pat7' || activeLayer === 'diffusion'
                  ? '#C9A962'
                  : 'rgba(244,239,227,0.14)'
              }
              strokeWidth={
                activeLayer === 'pat7' || activeLayer === 'diffusion' ? 1.5 : 1
              }
            />
            <text
              x="276"
              y="56"
              fill="#C9A962"
              fontSize="9.5"
              fontFamily="IBM Plex Mono, monospace"
            >
              02 · DESIGN A · PAT-7 + BAT SWARM
            </text>

            {/* Orbital Loop Ring */}
            <circle
              cx={cx}
              cy={cy}
              r={rOrbit}
              fill="none"
              stroke="rgba(201,169,98,0.22)"
              strokeDasharray="4 4"
              strokeWidth="1.2"
            />
            {/* Active sweep arc */}
            <circle
              cx={cx}
              cy={cy}
              r={rOrbit}
              fill="none"
              stroke="#C9A962"
              strokeWidth="2"
              strokeDasharray="78 540"
              strokeDashoffset={-(phase / 1000) * 616}
              opacity="0.7"
            />

            {/* Edges from orbit shards to P7 Scribe */}
            {PAT_ORBIT_NODES.map((node, idx) => {
              const rad = (node.angleDeg * Math.PI) / 180;
              const nx = cx + Math.cos(rad) * rOrbit;
              const ny = cy + Math.sin(rad) * rOrbit;
              const isActive = idx === activeOrbitIndex;
              return (
                <g key={node.id}>
                  <line
                    x1={nx}
                    y1={ny}
                    x2={cx}
                    y2={cy}
                    stroke={isActive ? '#C9A962' : 'rgba(123,160,152,0.25)'}
                    strokeWidth={isActive ? 1.8 : 1}
                  />
                  <rect
                    x={nx - 32}
                    y={ny - 15}
                    width="64"
                    height="30"
                    fill={isActive ? '#172136' : '#020408'}
                    stroke={isActive ? '#C9A962' : 'rgba(244,239,227,0.24)'}
                    strokeWidth={isActive ? 1.5 : 1}
                  />
                  <text
                    x={nx}
                    y={ny - 2}
                    textAnchor="middle"
                    fill={isActive ? '#C9A962' : '#F4EFE3'}
                    fontSize="9"
                    fontWeight="600"
                    fontFamily="IBM Plex Mono, monospace"
                  >
                    {node.id}
                  </text>
                  <text
                    x={nx}
                    y={ny + 9}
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

            {/* P7 Scribe Core & HyperGraph SNR Hub */}
            <g
              onClick={(e) => {
                e.stopPropagation();
                setActiveLayer('diffusion');
              }}
            >
              <polygon
                points={`${cx},${cy - 34} ${cx + 38},${cy} ${cx},${cy + 34} ${cx - 38},${cy}`}
                fill="#0F1626"
                stroke={gateBlocked ? '#C38787' : '#C9A962'}
                strokeWidth="1.8"
              />
              <text
                x={cx}
                y={cy - 4}
                textAnchor="middle"
                fill="#C9A962"
                fontSize="9.5"
                fontWeight="600"
                fontFamily="IBM Plex Mono, monospace"
              >
                P7 SCRIBE
              </text>
              <text
                x={cx}
                y={cy + 9}
                textAnchor="middle"
                fill={gateBlocked ? '#C38787' : '#7BA098'}
                fontSize="8.5"
                fontFamily="IBM Plex Mono, monospace"
              >
                SNR {latestSnr.snrPct.toFixed(0)}%
              </text>
            </g>

            {/* Bottom Closed-Loop Bar inside Zone 2 */}
            <text
              x="415"
              y="368"
              textAnchor="middle"
              fill="#C8BFA7"
              fontSize="9.5"
              fontFamily="IBM Plex Mono, monospace"
            >
              {LOOP_STATIONS[activeStationIndex]} · BAT EPHEMERAL SWARM
            </text>
          </g>

          {/* Inbound Signal Conduit (Steward -> PAT-7) */}
          <line
            x1="236"
            y1="220"
            x2="390"
            y2="220"
            stroke="rgba(201,169,98,0.35)"
            strokeDasharray="3 3"
            strokeWidth="1.5"
          />
          <circle cx={inboundX} cy={220} r="4.5" fill="#C9A962" />

          {/* 4. FATE GATE CRYPTOGRAPHIC MEMBRANE */}
          <g
            onClick={() => setActiveLayer('fate')}
            className="cursor-pointer"
          >
            <rect
              x="592"
              y="32"
              width="124"
              height="356"
              fill={gateBlocked ? '#1D0C10' : '#091518'}
              stroke={gateBlocked ? '#C38787' : '#7BA098'}
              strokeDasharray="5 3"
              strokeWidth={activeLayer === 'fate' ? 2 : 1.4}
            />
            <text
              x="654"
              y="58"
              textAnchor="middle"
              fill={gateBlocked ? '#C38787' : '#7BA098'}
              fontSize="10.5"
              fontWeight="600"
              fontFamily="IBM Plex Mono, monospace"
            >
              FATE GATE
            </text>
            <text
              x="654"
              y="76"
              textAnchor="middle"
              fill="#C8BFA7"
              fontSize="8.5"
              fontFamily="IBM Plex Mono, monospace"
            >
              MEMBRANE
            </text>

            {/* Membrane Gate Checkpoints */}
            {[
              { y: 110, label: 'CLAIM BIND' },
              { y: 152, label: 'ZANN ZERO' },
              { y: 194, label: 'IHSAN >= .95' },
              { y: 236, label: 'GINI <= .35' },
              { y: 278, label: 'CONSENT LEASE' },
            ].map((chk) => (
              <g key={chk.label}>
                <rect
                  x="604"
                  y={chk.y}
                  width="100"
                  height="28"
                  fill="#020408"
                  stroke={gateBlocked ? 'rgba(195,135,135,0.45)' : 'rgba(123,160,152,0.4)'}
                />
                <text
                  x="654"
                  y={chk.y + 18}
                  textAnchor="middle"
                  fill={gateBlocked ? '#C38787' : '#F4EFE3'}
                  fontSize="8.5"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  {chk.label}
                </text>
              </g>
            ))}

            <text
              x="654"
              y="344"
              textAnchor="middle"
              fill={gateBlocked ? '#C38787' : '#7BA098'}
              fontSize="9.5"
              fontWeight="600"
              fontFamily="IBM Plex Mono, monospace"
            >
              {gateBlocked ? 'VETO / BLOCKED' : 'PERMITTED'}
            </text>
            <text
              x="654"
              y="362"
              textAnchor="middle"
              fill="#9A927B"
              fontSize="8.5"
              fontFamily="IBM Plex Mono, monospace"
            >
              {packetStatusText}
            </text>
          </g>

          {/* Crossing Signal Conduit & Live Animated Packet */}
          <line
            x1="468"
            y1="220"
            x2="758"
            y2="220"
            stroke={gateBlocked ? 'rgba(195,135,135,0.4)' : 'rgba(123,160,152,0.4)'}
            strokeWidth="2"
          />
          <circle cx={packetX} cy={220} r="6" fill={packetColor} />
          <circle
            cx={packetX}
            cy={220}
            r="11"
            fill="none"
            stroke={packetColor}
            strokeWidth="1"
            opacity="0.55"
          />

          {/* 5. SAT-3 VERIFIERS + URP0 WAL + MSI TITAN 18 HX */}
          <g
            onClick={() => setActiveLayer('sat3')}
            className="cursor-pointer"
          >
            <rect
              x="742"
              y="32"
              width="354"
              height="356"
              fill={activeLayer === 'sat3' ? '#0C1426' : '#070C18'}
              stroke={activeLayer === 'sat3' ? '#7BA098' : 'rgba(244,239,227,0.14)'}
              strokeWidth={activeLayer === 'sat3' ? 1.5 : 1}
            />
            <text
              x="758"
              y="56"
              fill="#7BA098"
              fontSize="9.5"
              fontFamily="IBM Plex Mono, monospace"
            >
              05 · ONE SINGULAR URP · SAT-5 × N (LOCAL)
            </text>

            {/* SAT-5 x N Verifier Cluster */}
            <rect
              x="758"
              y="72"
              width="322"
              height="74"
              fill="#020408"
              stroke="rgba(123,160,152,0.45)"
            />
            <text
              x="772"
              y="95"
              fill="#7BA098"
              fontSize="10.5"
              fontWeight="600"
              fontFamily="IBM Plex Mono, monospace"
            >
              SAT-5 × N CELL 0 (LOCAL) · NO-P2P LAW
            </text>
            <text
              x="772"
              y="114"
              fill="#C8BFA7"
              fontSize="8.5"
              fontFamily="IBM Plex Mono, monospace"
            >
              Provenance · Consent · Ethics · Security · Gov
            </text>
            <text
              x="772"
              y="132"
              fill="#9A927B"
              fontSize="8.5"
              fontFamily="IBM Plex Mono, monospace"
            >
              Quarantined until Node1 cross-reproduction
            </text>

            {/* Hash-Chained URP0 WAL Ledger */}
            <rect
              x="758"
              y="162"
              width="322"
              height="94"
              fill="#020408"
              stroke="rgba(201,169,98,0.35)"
            />
            <text
              x="772"
              y="184"
              fill="#C9A962"
              fontSize="10"
              fontWeight="600"
              fontFamily="IBM Plex Mono, monospace"
            >
              URP0 ATOMIC SHA-256 WAL ({receipts.length} RECEIPTS)
            </text>
            {[0, 1, 2].map((bIdx) => {
              const bx = 772 + bIdx * 98;
              const rcpt = receipts[bIdx];
              const isHead = bIdx === 0;
              return (
                <g key={`blk-${bIdx}`}>
                  <rect
                    x={bx}
                    y="196"
                    width="88"
                    height="46"
                    fill={isHead ? '#0F1626' : '#070C18'}
                    stroke={isHead ? '#C9A962' : 'rgba(244,239,227,0.2)'}
                  />
                  <text
                    x={bx + 8}
                    y="214"
                    fill={isHead ? '#C9A962' : '#F4EFE3'}
                    fontSize="9"
                    fontWeight="600"
                    fontFamily="IBM Plex Mono, monospace"
                  >
                    #{rcpt ? rcpt.sequence : bIdx + 1}
                  </text>
                  <text
                    x={bx + 8}
                    y="231"
                    fill="#9A927B"
                    fontSize="7.5"
                    fontFamily="IBM Plex Mono, monospace"
                  >
                    {rcpt ? `${rcpt.receiptHash.slice(0, 13)}` : 'sha256:chain'}
                  </text>
                </g>
              );
            })}

            {/* MSI Titan 18 HX Live Hardware VRAM Partition Bar */}
            <rect
              x="758"
              y="272"
              width="322"
              height="98"
              fill="#020408"
              stroke="rgba(244,239,227,0.16)"
            />
            <text
              x="772"
              y="293"
              fill="#F4EFE3"
              fontSize="10"
              fontWeight="600"
              fontFamily="IBM Plex Mono, monospace"
            >
              RTX 4090 16 GB VRAM CEILING (15.0 GB CAP)
            </text>

            {/* Stacked Visual Partition Bar (width 294px == 16 GB) */}
            <rect
              x="772"
              y="306"
              width="294"
              height="20"
              fill="#0F1626"
              stroke="rgba(244,239,227,0.2)"
            />
            <rect
              x="772"
              y="306"
              width={(llmGb / 16) * 294}
              height="20"
              fill="#C9A962"
            />
            <rect
              x={772 + (llmGb / 16) * 294}
              y="306"
              width={(kvGb / 16) * 294}
              height="20"
              fill="#AD914F"
            />
            <rect
              x={772 + ((llmGb + kvGb) / 16) * 294}
              y="306"
              width={(oracleGb / 16) * 294}
              height="20"
              fill="#D4A574"
            />
            {haruActive && (
              <rect
                x={772 + ((llmGb + kvGb + oracleGb) / 16) * 294}
                y="306"
                width={(haruGb / 16) * 294}
                height="20"
                fill="#7BA098"
              />
            )}

            <text
              x="772"
              y="344"
              fill="#C8BFA7"
              fontSize="9"
              fontFamily="IBM Plex Mono, monospace"
            >
              LLM {llmGb.toFixed(1)}G · KV {kvGb.toFixed(1)}G · P2 {oracleGb.toFixed(1)}G
              {haruActive ? ` · Haru-4B ${haruGb.toFixed(1)}G` : ' · Guard 2.3G'}
            </text>
            <text
              x="772"
              y="359"
              fill="#9A927B"
              fontSize="8.5"
              fontFamily="IBM Plex Mono, monospace"
            >
              i9-14900HX · 128 GB DDR5 (16 GB OS reserve) · 1.9 TB NVMe
            </text>
          </g>
        </svg>
      </div>

      {/* Interactive Layer Selector Strip */}
      <div className="border-t border-[var(--rule)] bg-[#070C18] px-4 py-3 sm:px-6">
        <div className="flex flex-wrap gap-2">
          {LAYER_INFO.map((layer) => {
            const active = activeLayer === layer.id;
            return (
              <button
                key={layer.id}
                type="button"
                onClick={() => setActiveLayer(layer.id)}
                className={`flex-1 min-w-[140px] border px-3 py-2 text-left text-xs transition-colors whitespace-nowrap ${
                  active
                    ? 'border-[#C9A962] bg-[#0F1626] text-[#C9A962] font-semibold'
                    : 'border-[var(--rule)] bg-[#020408] text-[#C8BFA7] hover:text-[#F4EFE3]'
                }`}
              >
                {layer.label}
              </button>
            );
          })}
        </div>
        <p className="mt-2.5 text-xs text-[#C8BFA7]">
          <span className="font-mono-tabular font-semibold text-[#F4EFE3]">
            {LAYER_INFO.find((l) => l.id === activeLayer)?.label}:{' '}
          </span>
          {LAYER_INFO.find((l) => l.id === activeLayer)?.spec}
        </p>
      </div>
    </section>
  );
};
