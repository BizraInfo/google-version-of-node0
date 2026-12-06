import { BLUEPRINT_SECTIONS, HIDDEN_GOLDEN_GEMS } from '../data/node0SeedData.ts';
import type {
  AccmWorldModel,
  BondedPersona,
  GotDiffusionResult,
  NodeTask,
  ReceiptEntry,
} from '../types/bizra.ts';
import {
  NODE0_HYPERGRAPH_EDGES,
  SNR_S3_VETO_FLOOR,
  runDiffusionGotSnr,
} from './autopoieticKernel.ts';

export interface MonographReference {
  id: string;
  num: number;
  authors: string;
  year: string;
  title: string;
  venue: string;
  anchorId: string;
  backAnchorId: string;
}

export interface MonographFootnote {
  id: string;
  num: number;
  text: string;
  anchorId: string;
  backAnchorId: string;
}

export const MONOGRAPH_REFERENCES: MonographReference[] = [
  {
    id: 'ref-1',
    num: 1,
    authors: 'Beshr, M., & P7 Scribe Council',
    year: '2026',
    title: 'Candidate 8f619f7e Qualification & URP0 Atomic Journal Lock Intent Store',
    venue: 'BIZRA Node0 Build Artifact (10,769 npm test / 10,886 G8 check PASS, 5,977 SHA256SUMS)',
    anchorId: 'bib-8f619f7e',
    backAnchorId: 'cite-8f619f7e',
  },
  {
    id: 'ref-2',
    num: 2,
    authors: 'SAT-5 × N (LOCAL) Non-Circular Verifier Plane',
    year: '2026',
    title: 'Dual-Boundary Verifier Non-Circularity & Capability Claims Binding (0d57be87)',
    venue: 'capability-owners.v1.json · 14/14 Capability Claims',
    anchorId: 'bib-0d57be87',
    backAnchorId: 'cite-0d57be87',
  },
  {
    id: 'ref-3',
    num: 3,
    authors: 'DEMA Sovereign Shell',
    year: '2026',
    title: 'Extractive Ask -> Pin -> Return Verification Under Strict ZANN_ZERO Bounds (37504832)',
    venue: 'PTY Fixture Replay · sha256:38a8bb0e',
    anchorId: 'bib-ask-pin',
    backAnchorId: 'cite-ask-pin',
  },
  {
    id: 'ref-4',
    num: 4,
    authors: 'Higurashi-AI',
    year: '2026',
    title: 'Haru-4B: Low-Latency Full-Duplex Speech-Language Acoustic Interface (7.5 Hz / 133 ms)',
    venue: 'Co-Residency Voice Profile (DESIGNED_NOT_LIVE) · RTX 4090 +3.2 GB VRAM',
    anchorId: 'bib-haru4b',
    backAnchorId: 'cite-haru4b',
  },
  {
    id: 'ref-5',
    num: 5,
    authors: 'Frere, T.',
    year: '2025',
    title: 'Bringing Paper to Life: A Web-Native Architecture for Interactive Scientific Writing',
    venue: 'Distill-Inspired Interactive Monograph Specification · Hugging Face Spaces',
    anchorId: 'bib-distill-template',
    backAnchorId: 'cite-distill-template',
  },
];

export const MONOGRAPH_FOOTNOTES: MonographFootnote[] = [
  {
    id: 'fn-1',
    num: 1,
    text: 'Observed Node0 runtime confirms ~/.local/bin/dema currently resolves to 60a8bd8f while qualified build 8f619f7e sits staged cleanly under Git-less SHA256SUMS verification. NODE0_CLOSED remains false until owner cutover and TASK-075.26 live PAT->SAT->FATE replay pass.',
    anchorId: 'fn-cutover',
    backAnchorId: 'fnref-cutover',
  },
  {
    id: 'fn-2',
    num: 2,
    text: 'MSI Titan 18 HX host cgroup limits reserve >= 16.0 GB DDR5 for the Linux kernel page cache and cap RTX 4090 inference weights + Haru-4B duplexer strictly beneath 15.0 GB VRAM to leave >= 1.0 GB display/CUDA guard.',
    anchorId: 'fn-titan-budget',
    backAnchorId: 'fnref-titan-budget',
  },
  {
    id: 'fn-3',
    num: 3,
    text: 'Under Rule 03 (SHARE) and Rule 04 (STOP), synthetic extractive Q&A never fabricates runtime impact or increments chain receipts; only committed FATE Gate or GENESIS-BOND ceremonies extend the hash-linked receipt ledger.',
    anchorId: 'fn-zann',
    backAnchorId: 'fnref-zann',
  },
];

export function computeDiffusionTrajectory(params: {
  maxSteps: number;
  injectOverclaimNoise: boolean;
}): {
  step: number;
  snrPct: number;
  snrDb: number;
  vetoTriggered: boolean;
}[] {
  const clampedMax = Math.max(2, Math.min(6, Math.round(params.maxSteps)));
  const res: GotDiffusionResult = runDiffusionGotSnr({
    edges: NODE0_HYPERGRAPH_EDGES,
    diffusionSteps: clampedMax,
    simulateNoiseInjection: params.injectOverclaimNoise,
  });

  return res.steps.map((s) => ({
    step: s.step,
    snrPct: Number((s.snrRatio * 100).toFixed(1)),
    snrDb: s.snrDb,
    vetoTriggered: s.snrRatio < SNR_S3_VETO_FLOOR,
  }));
}

export function buildBibtexCitation(persona: BondedPersona): string {
  return [
    `@article{beshr2026_bizra_node0_living_atlas,`,
    `  title={Bringing Bounded Agency to Life: A Formal and Physical Blueprint for Sovereign BIZRA Node0},`,
    `  author={${persona.ownerHandle} and BIZRA PAT-7 / SAT-5 Council},`,
    `  journal={BIZRA Living Architecture Atlas v6.1},`,
    `  year={2026},`,
    `  note={Candidate Build 8f619f7e; Bond Status: ${persona.bondStatus}; Hardware: MSI Titan 18 HX}`,
    `}`,
  ].join('\n');
}

export function buildMonographMarkdown(params: {
  persona: BondedPersona;
  model: AccmWorldModel;
  tasks: NodeTask[];
  receipts: ReceiptEntry[];
}): string {
  const verifiedCount = params.tasks.filter((t) => t.status === 'VERIFIED').length;
  const sectionsMd = BLUEPRINT_SECTIONS.map(
    (s) =>
      `## ${s.number}. ${s.title}\n\n*Consumes:* ${s.consumesFrom} -> *Produces:* ${s.producesFor}\n\n${s.summary}\n\n` +
      s.specs
        .map(
          (sp) =>
            `### ${sp.heading}\n${sp.detail}\n- **Invariant:** ${sp.invariant}\n`
        )
        .join('\n')
  ).join('\n');

  const gemsMd = HIDDEN_GOLDEN_GEMS.map(
    (g) =>
      `- **${g.title}** (${g.commitOrRef}, SNR ${g.snrWeight.toFixed(2)}): ${g.gem} *(Rejects: ${g.antiPattern})*`
  ).join('\n');

  const headHash =
    params.receipts[params.receipts.length - 1]?.receiptHash ?? 'genesis';

  return [
    `# Bringing Bounded Agency to Life: BIZRA Node0 & DEMA Architecture Monograph`,
    ``,
    `- **Operator / Sovereign Owner:** ${params.persona.ownerHandle}`,
    `- **Companion Bond:** ${params.persona.name} (${params.persona.bondStatus}) · ${params.persona.temperament}`,
    `- **DoD Tasks Verified:** ${verifiedCount} / ${params.tasks.length} · **Receipts:** ${params.receipts.length} (${headHash})`,
    ``,
    sectionsMd,
    `## High-SNR Engineering Invariants (Lost-in-Noise Golden Gems)`,
    gemsMd,
    ``,
    `## BibTeX`,
    '```bibtex',
    buildBibtexCitation(params.persona),
    '```',
  ].join('\n');
}
