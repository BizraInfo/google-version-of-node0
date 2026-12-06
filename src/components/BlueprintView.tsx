import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  Copy,
  Download,
  FileText,
} from 'lucide-react';
import {
  BLUEPRINT_SECTIONS,
  HIDDEN_GOLDEN_GEMS,
  INITIAL_NODE0_TASKS,
  INITIAL_RECEIPTS,
} from '../data/node0SeedData';
import {
  NODE0_HYPERGRAPH_EDGES,
  runDiffusionGotSnr,
} from '../engine/autopoieticKernel';
import { DEFAULT_BONDED_PERSONA } from '../engine/demaLifecycle';
import { createInitialLoopState } from '../engine/loopOrchestrator';
import {
  MONOGRAPH_FOOTNOTES,
  MONOGRAPH_REFERENCES,
  buildBibtexCitation,
  buildMonographMarkdown,
  computeDiffusionTrajectory,
} from '../engine/researchMonograph';
import type {
  AccmWorldModel,
  BondedPersona,
  NodeTask,
  ReceiptEntry,
} from '../types/bizra';
import { FullSystemArchitectureCanvas } from './FullSystemArchitectureCanvas';
import { DiffusionExperimentFigure } from './ResearchDiagrams';

interface BlueprintViewProps {
  model?: AccmWorldModel;
  tasks?: NodeTask[];
  receipts?: ReceiptEntry[];
  persona?: BondedPersona;
}

const TOC_ITEMS = [
  { id: 'mono-abstract', label: 'Abstract & Premise', sub: false },
  { id: 'sec-1', label: '01 · Anatomical Deconstruction', sub: false },
  { id: 'sec-2', label: '02 · Diagnostic Taxonomy', sub: false },
  { id: 'sec-3', label: '03 · ACCM & Diffusion SNR', sub: false },
  { id: 'sec-4', label: '04 · Spearpoint & Cutover', sub: false },
  { id: 'sec-5', label: '05 · SDLC & Golden Gems', sub: false },
  { id: 'mono-citation', label: 'Citation & References', sub: false },
];

export const BlueprintView: React.FC<BlueprintViewProps> = ({
  model: modelProp,
  tasks: tasksProp,
  receipts: receiptsProp,
  persona: personaProp,
}) => {
  const tasks = tasksProp ?? INITIAL_NODE0_TASKS;
  const receipts = receiptsProp ?? INITIAL_RECEIPTS;
  const persona = personaProp ?? DEFAULT_BONDED_PERSONA;
  const model = useMemo(
    () => modelProp ?? createInitialLoopState(tasks[0].id, tasks),
    [modelProp, tasks]
  );

  const [layoutMode, setLayoutMode] = useState<'article' | 'paper'>('article');
  const [activeTocId, setActiveTocId] = useState<string>('mono-abstract');
  const [readProgress, setReadProgress] = useState<number>(0);
  const [diffusionSteps, setDiffusionSteps] = useState<number>(4);
  const [injectNoise, setInjectNoise] = useState<boolean>(false);
  const [copiedKey, setCopiedKey] = useState<'uri' | 'bib' | null>(null);

  const verifiedCount = tasks.filter((t) => t.status === 'VERIFIED').length;

  const gotSummary = useMemo(
    () =>
      runDiffusionGotSnr({
        edges: NODE0_HYPERGRAPH_EDGES,
        diffusionSteps,
      }),
    [diffusionSteps]
  );

  const trajectory = useMemo(
    () =>
      computeDiffusionTrajectory({
        maxSteps: diffusionSteps,
        injectOverclaimNoise: injectNoise,
      }),
    [diffusionSteps, injectNoise]
  );

  const bibtexText = useMemo(() => buildBibtexCitation(persona), [persona]);

  useEffect(() => {
    const onScroll = () => {
      const docEl = document.documentElement;
      const scrollTop = window.scrollY || docEl.scrollTop;
      const scrollHeight = docEl.scrollHeight - window.innerHeight;
      if (scrollHeight > 0) {
        setReadProgress(
          Math.max(0, Math.min(100, Math.round((scrollTop / scrollHeight) * 100)))
        );
      }
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const els = TOC_ITEMS.map((item) => document.getElementById(item.id)).filter(
      (el): el is HTMLElement => Boolean(el)
    );
    if (els.length === 0 || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible.length > 0 && visible[0].target.id) {
          setActiveTocId(visible[0].target.id);
        }
      },
      { rootMargin: '-96px 0px -65% 0px', threshold: 0.05 }
    );

    for (const el of els) observer.observe(el);
    return () => observer.disconnect();
  }, [layoutMode]);

  const scrollToAnchor = (id: string) => {
    const target = document.getElementById(id);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setActiveTocId(id);
    }
  };

  const handleCopy = (kind: 'uri' | 'bib', value: string) => {
    navigator.clipboard?.writeText(value).catch(() => {
      // Clipboard might be restricted; still confirm locally
    });
    setCopiedKey(kind);
    window.setTimeout(() => {
      setCopiedKey((prev) => (prev === kind ? null : prev));
    }, 1800);
  };

  const handleExportJson = () => {
    const payload = {
      title:
        'Bringing Bounded Agency to Life: A Formal & Physical Blueprint for Sovereign BIZRA Node0',
      generatedAt: new Date().toISOString(),
      persona: {
        name: persona.name,
        ownerHandle: persona.ownerHandle,
        bondStatus: persona.bondStatus,
        temperament: persona.temperament,
      },
      sections: BLUEPRINT_SECTIONS,
      goldenGems: HIDDEN_GOLDEN_GEMS,
      hypergraphSnr: gotSummary,
      bibtex: bibtexText,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'bizra-node0-research-monograph.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportMarkdown = () => {
    const md = buildMonographMarkdown({ persona, model, tasks, receipts });
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'bizra-node0-architecture-monograph.md';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="relative">
      {/* Subtle Top Reading Progress Track */}
      <div
        aria-hidden="true"
        className="sticky top-[57px] z-30 h-[2px] w-full bg-[#070C18]"
      >
        <div
          className="h-full bg-[#C9A962] transition-[width] duration-150"
          style={{ width: `${readProgress}%` }}
        />
      </div>

      <div className="mx-auto max-w-[1360px] space-y-12 px-4 py-10 sm:px-8">
        {/* Centered Distill-Inspired Research Paper Hero */}
        <header className="mx-auto max-w-[920px] space-y-5 text-center">
          <p className="font-mono-tabular text-xs tracking-wider text-[#AD914F]">
            Research Monograph · BIZRA Living Architecture Atlas v6.1 · Proof-Bound Edition
          </p>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-[#F4EFE3] sm:text-5xl [text-wrap:balance]">
            Bringing Bounded Agency to Life: A Formal &amp; Physical Blueprint for Sovereign Node0
          </h1>
          <p className="mx-auto max-w-2xl text-sm leading-relaxed text-[#C8BFA7] sm:text-base">
            An interactive, web-native scientific specification uniting MSI Titan 18 HX actor shards, deterministic FATE boundary gates, and commissioned DEMA stewardship under ZANN_ZERO provenance.
          </p>

          {/* Layout Variant Switcher inspired by tfrere/research-article-template */}
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <div
              role="group"
              aria-label="Monograph reader layout mode"
              className="inline-flex border border-[var(--rule)] bg-[#070C18] p-1 text-xs"
            >
              <button
                type="button"
                onClick={() => setLayoutMode('article')}
                className={`px-3.5 py-1.5 font-medium transition-colors ${
                  layoutMode === 'article'
                    ? 'bg-[#0F1626] text-[#C9A962]'
                    : 'text-[#9A927B] hover:text-[#F4EFE3]'
                }`}
              >
                Article Layout (TOC + Margin Notes)
              </button>
              <button
                type="button"
                onClick={() => setLayoutMode('paper')}
                className={`px-3.5 py-1.5 font-medium transition-colors ${
                  layoutMode === 'paper'
                    ? 'bg-[#0F1626] text-[#C9A962]'
                    : 'text-[#9A927B] hover:text-[#F4EFE3]'
                }`}
              >
                Single-Column Paper
              </button>
            </div>
          </div>

          <div className="text-left">
            <FullSystemArchitectureCanvas
              persona={persona}
              tasks={tasks}
              receipts={receipts}
              compact
            />
          </div>
        </header>

        {/* 4-Column Academic Article Metadata Hairline Grid */}
        <section
          aria-label="Article metadata and export resources"
          className="mx-auto max-w-[1160px] grid grid-cols-1 border-y border-[var(--rule)] text-xs sm:grid-cols-2 lg:grid-cols-4"
        >
          <div className="border-b border-[var(--rule)] px-4 py-4 sm:border-r lg:border-b-0">
            <p className="font-mono-tabular text-[11px] text-[#9A927B]">AUTHOR &amp; STEWARD</p>
            <p className="mt-1.5 font-semibold text-[#F4EFE3]">{persona.ownerHandle}</p>
            <p className="font-mono-tabular mt-0.5 text-[#C8BFA7]">
              {persona.name} · {persona.bondStatus}
            </p>
          </div>

          <div className="border-b border-[var(--rule)] px-4 py-4 lg:border-b-0 lg:border-r">
            <p className="font-mono-tabular text-[11px] text-[#9A927B]">SUBSTRATE &amp; COUNCIL</p>
            <p className="mt-1.5 font-semibold text-[#F4EFE3]">
              Bizra-Node0 · MSI Titan 18 HX
            </p>
            <p className="font-mono-tabular mt-0.5 text-[#C8BFA7]">
              PAT-7 Local × SAT-5 × N (LOCAL)
            </p>
          </div>

          <div className="border-b border-[var(--rule)] px-4 py-4 sm:border-b-0 sm:border-r">
            <p className="font-mono-tabular text-[11px] text-[#9A927B]">PROVENANCE &amp; URI</p>
            <p className="mt-1.5 text-[#F4EFE3]">Dec. 2026 · 14 min read</p>
            <div className="mt-1 flex items-center gap-2 font-mono-tabular text-[#AD914F]">
              <span>sha256:8f619f7e</span>
              <button
                type="button"
                onClick={() => handleCopy('uri', 'bizra://node0/atlas/v6.1/8f619f7e')}
                className="border border-[var(--rule)] bg-[#070C18] px-2 py-0.5 text-[10px] text-[#C8BFA7] hover:border-[#C9A962] hover:text-[#F4EFE3]"
              >
                {copiedKey === 'uri' ? 'Copied' : 'Copy URI'}
              </button>
            </div>
          </div>

          <div className="px-4 py-4">
            <p className="font-mono-tabular text-[11px] text-[#9A927B]">RESOURCES</p>
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                aria-label="Jump to BibTeX citation"
                onClick={() => scrollToAnchor('mono-citation')}
                className="inline-flex items-center gap-1 border border-[var(--rule)] bg-[#070C18] px-2.5 py-1 text-[11px] font-medium text-[#F4EFE3] hover:border-[#C9A962]"
              >
                <BookOpen className="h-3 w-3 text-[#C9A962]" aria-hidden="true" />
                Cite
              </button>
              <button
                type="button"
                aria-label="Download Markdown paper"
                onClick={handleExportMarkdown}
                className="inline-flex items-center gap-1 border border-[var(--rule)] bg-[#070C18] px-2.5 py-1 text-[11px] font-medium text-[#F4EFE3] hover:border-[#C9A962]"
              >
                <FileText className="h-3 w-3 text-[#7BA098]" aria-hidden="true" />
                MD
              </button>
              <button
                type="button"
                aria-label="Download Monograph JSON specification"
                onClick={handleExportJson}
                className="inline-flex items-center gap-1 border border-[#AD914F] bg-[#C9A962] px-2.5 py-1 text-[11px] font-semibold text-[#020408] hover:bg-[#F4EFE3]"
              >
                <Download className="h-3 w-3" aria-hidden="true" />
                JSON
              </button>
            </div>
          </div>
        </section>

        {/* Three-Column Distill Reading Body (Collapses cleanly in Paper Mode) */}
        <div
          className={
            layoutMode === 'article'
              ? 'grid gap-10 lg:grid-cols-[220px_minmax(0,1fr)] xl:grid-cols-[220px_minmax(0,74ch)_270px] xl:justify-center'
              : 'mx-auto max-w-[74ch]'
          }
        >
          {/* Left Sticky Contents Rail (Article Mode) */}
          {layoutMode === 'article' && (
            <aside className="hidden lg:block">
              <nav
                aria-label="Monograph table of contents"
                className="sticky top-20 space-y-3 border-t border-[var(--rule)] pt-4"
              >
                <div className="flex items-center justify-between font-mono-tabular text-[11px] text-[#AD914F]">
                  <span>CONTENTS</span>
                  <span>{readProgress}%</span>
                </div>
                <ul className="space-y-1.5 text-xs">
                  {TOC_ITEMS.map((item) => {
                    const active = activeTocId === item.id;
                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          onClick={() => scrollToAnchor(item.id)}
                          className={`w-full py-1 text-left transition-colors ${
                            active
                              ? 'font-semibold text-[#C9A962]'
                              : 'text-[#9A927B] hover:text-[#F4EFE3]'
                          }`}
                        >
                          {active ? `› ${item.label}` : item.label}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </nav>
            </aside>
          )}

          {/* Main Center Monograph Column */}
          <article className="min-w-0 space-y-12 text-sm leading-[1.75] text-[#C8BFA7] sm:text-base">
            {/* Abstract */}
            <section id="mono-abstract" className="scroll-mt-24 space-y-4">
              <h2 className="font-display text-2xl font-semibold text-[#F4EFE3] sm:text-3xl">
                Abstract &amp; Epistemic Premise
              </h2>
              <p>
                Autonomous multi-agent runtimes fail when prose fluency outpaces runtime verification
                <button
                  type="button"
                  id="cite-0d57be87"
                  onClick={() => scrollToAnchor('bib-0d57be87')}
                  className="mx-1 font-mono-tabular text-xs text-[#C9A962] underline-offset-4 hover:underline"
                >
                  [2]
                </button>
                . BIZRA Node0 resolves this failure mode by decoupling{' '}
                <strong className="text-[#F4EFE3]">intent ownership</strong> (held by the human steward{' '}
                <span className="font-mono-tabular text-[#F4EFE3]">{persona.ownerHandle}</span> and bonded companion{' '}
                <span className="font-mono-tabular text-[#C9A962]">{persona.name}</span>) from{' '}
                <strong className="text-[#F4EFE3]">crossing authority</strong>, which passes strictly through the deterministic FATE membrane
                <button
                  type="button"
                  id="cite-8f619f7e"
                  onClick={() => scrollToAnchor('bib-8f619f7e')}
                  className="mx-1 font-mono-tabular text-xs text-[#C9A962] underline-offset-4 hover:underline"
                >
                  [1]
                </button>
                .
              </p>
              <p>
                Installed launcher binaries currently bind{' '}
                <span className="font-mono-tabular text-[#D4A574]">60a8bd8f</span> while Release Candidate{' '}
                <span className="font-mono-tabular text-[#7BA098]">8f619f7e</span> stands staged across 5,977 files verified at 10,886/10,886 checks
                <button
                  type="button"
                  id="fnref-cutover"
                  onClick={() => scrollToAnchor('fn-cutover')}
                  className="mx-1 font-mono-tabular text-xs text-[#7BA098] underline-offset-4 hover:underline"
                >
                  [†1]
                </button>
                . Under <span className="font-mono-tabular text-[#F4EFE3]">ZANN_ZERO</span>, every claim remains blocked or provisionally bounded until empirical receipts close both the cutover gate and the 72-hour soak watchdog.
              </p>

              {/* Inline Sidenote fallback for Paper Mode or < xl screens */}
              <div
                className={`border border-[var(--rule)] bg-[#070C18] p-4 text-xs text-[#C8BFA7] ${
                  layoutMode === 'article' ? 'xl:hidden' : ''
                }`}
              >
                <span className="font-mono-tabular font-semibold text-[#AD914F]">
                  Live Telemetry Note:
                </span>{' '}
                ACCM world state currently holds{' '}
                <span className="font-mono-tabular text-[#F4EFE3]">
                  V:{model.epistemicBeliefs.V} · D:{model.epistemicBeliefs.D} · A:{model.epistemicBeliefs.A} · U:{model.epistemicBeliefs.U}
                </span>{' '}
                across {receipts.length} committed ledger entries ({verifiedCount}/{tasks.length} DoD verified).
              </div>
            </section>

            {/* Sections 01 .. 05 */}
            {BLUEPRINT_SECTIONS.map((sec) => (
              <section
                key={sec.id}
                id={sec.id}
                className="scroll-mt-24 space-y-5 border-t border-[var(--rule)] pt-8"
              >
                <div className="space-y-1">
                  <p className="font-mono-tabular text-xs text-[#AD914F]">
                    Section {sec.number} · Consumes {sec.consumesFrom}
                  </p>
                  <h2 className="font-display text-2xl font-semibold text-[#F4EFE3] sm:text-3xl">
                    {sec.number}. {sec.title}
                  </h2>
                </div>

                <p>
                  {sec.summary}
                  {sec.id === 'sec-1' && (
                    <button
                      type="button"
                      id="fnref-titan-budget"
                      onClick={() => scrollToAnchor('fn-titan-budget')}
                      className="mx-1 font-mono-tabular text-xs text-[#7BA098] underline-offset-4 hover:underline"
                    >
                      [†2]
                    </button>
                  )}
                  {sec.id === 'sec-3' && (
                    <>
                      <button
                        type="button"
                        id="cite-ask-pin"
                        onClick={() => scrollToAnchor('bib-ask-pin')}
                        className="mx-1 font-mono-tabular text-xs text-[#C9A962] underline-offset-4 hover:underline"
                      >
                        [3]
                      </button>
                      <button
                        type="button"
                        id="fnref-zann"
                        onClick={() => scrollToAnchor('fn-zann')}
                        className="mx-1 font-mono-tabular text-xs text-[#7BA098] underline-offset-4 hover:underline"
                      >
                        [†3]
                      </button>
                    </>
                  )}
                  {sec.id === 'sec-4' && (
                    <button
                      type="button"
                      id="cite-haru4b"
                      onClick={() => scrollToAnchor('bib-haru4b')}
                      className="mx-1 font-mono-tabular text-xs text-[#C9A962] underline-offset-4 hover:underline"
                    >
                      [4]
                    </button>
                  )}
                  {sec.id === 'sec-5' && (
                    <button
                      type="button"
                      id="cite-distill-template"
                      onClick={() => scrollToAnchor('bib-distill-template')}
                      className="mx-1 font-mono-tabular text-xs text-[#C9A962] underline-offset-4 hover:underline"
                    >
                      [5]
                    </button>
                  )}
                </p>

                {/* Formal Mathematical Specification Box in Section 03 */}
                {sec.id === 'sec-3' && (
                  <>
                    <div className="border border-[var(--rule)] bg-[#070C18] p-5 space-y-3">
                      <p className="font-mono-tabular text-[11px] text-[#AD914F]">
                        DEFINITION 3.1 · EPISTEMIC STABILITY &amp; DIFFUSION SNR RELAXATION
                      </p>
                      <div className="overflow-x-auto font-mono-tabular text-xs text-[#F4EFE3] sm:text-sm space-y-2">
                        <p>
                          S(V, D, A, U) = (1.00·V + 0.72·D + 0.25·A + 0.05·U) / (V + D + A + U) &nbsp;≥&nbsp; 0.95
                        </p>
                        <p className="text-[#7BA098]">
                          E<sub>t+1</sub> = norm( A · E<sub>t</sub> &minus; &lambda;<sub>S3*</sub> · 1<sub>unproven</sub> ), &nbsp; PERMIT &hArr; &Iota; &ge; 0.95 &and; Gini &le; 0.35 &and; Zann = 0
                        </p>
                      </div>
                    </div>

                    <DiffusionExperimentFigure
                      diffusionSteps={diffusionSteps}
                      injectNoise={injectNoise}
                      onChangeSteps={setDiffusionSteps}
                      onToggleNoise={setInjectNoise}
                      trajectory={trajectory}
                    />
                  </>
                )}

                {/* Visual Hardware Partition Diagram in Section 01 */}
                {sec.id === 'sec-1' && (
                  <div className="border border-[var(--rule)] bg-[#070C18] p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 font-mono-tabular text-[11px]">
                      <span className="text-[#AD914F]">
                        VISUAL SCHEMATIC · TITAN 18 HX MEMORY &amp; VRAM ISOLATION
                      </span>
                      <span className="text-[#7BA098]">
                        15.0 GB VRAM CEILING · 16.0 GB OS DDR5 RESERVE
                      </span>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2 text-xs">
                      <div className="border border-[var(--rule)] bg-[#020408] p-3 space-y-2">
                        <div className="flex justify-between font-mono-tabular text-[11px] text-[#C8BFA7]">
                          <span>RTX 4090 GPU (16.0 GB)</span>
                          <span className="text-[#C9A962]">14.2 GB Allocated</span>
                        </div>
                        <div className="flex h-5 w-full overflow-hidden border border-[var(--rule)] bg-[#0F1626]">
                          <div className="bg-[#C9A962]" style={{ width: '42.5%' }} title="LLM 6.8 GB" />
                          <div className="bg-[#AD914F]" style={{ width: '18.75%' }} title="KV 3.0 GB" />
                          <div className="bg-[#D4A574]" style={{ width: '7.5%' }} title="Oracle 1.2 GB" />
                          <div className="bg-[#7BA098]" style={{ width: '20%' }} title="Haru-4B 3.2 GB" />
                        </div>
                        <div className="font-mono-tabular text-[10px] text-[#9A927B]">
                          LLM 6.8G · KV 3.0G · P2 Extractor 1.2G · Haru-4B 3.2G (DESIGNED_NOT_LIVE)
                        </div>
                      </div>
                      <div className="border border-[var(--rule)] bg-[#020408] p-3 space-y-2">
                        <div className="flex justify-between font-mono-tabular text-[11px] text-[#C8BFA7]">
                          <span>Host DDR5 (128.0 GB)</span>
                          <span className="text-[#7BA098]">Linux cgroup Slice</span>
                        </div>
                        <div className="flex h-5 w-full overflow-hidden border border-[var(--rule)] bg-[#0F1626]">
                          <div className="bg-[#7BA098]" style={{ width: '12.5%' }} title="OS 16 GB" />
                          <div className="bg-[#C9A962]" style={{ width: '58%' }} title="Node0 WAL & Weights" />
                        </div>
                        <div className="font-mono-tabular text-[10px] text-[#9A927B]">
                          16 GB OS Page Cache · 112 GB cgroup MemoryHigh Ceiling
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Visual Cutover Progression in Section 04 */}
                {sec.id === 'sec-4' && (
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 text-xs">
                    {[
                      { k: 'STAGE A', v: '5,977 SHA256', note: 'Git-less Verified' },
                      { k: 'STAGE B', v: '60a8bd8f -> 8f619f7e', note: 'Atomic Swap' },
                      { k: 'STAGE C', v: 'TASK-075.26', note: 'PAT -> SAT -> WAL' },
                      { k: 'STAGE D', v: '72.0h Soak', note: 'PROD-07 Seal' },
                    ].map((node) => (
                      <div
                        key={node.k}
                        className="border border-[var(--rule)] bg-[#070C18] p-3"
                      >
                        <div className="font-mono-tabular text-[10px] text-[#AD914F]">
                          {node.k}
                        </div>
                        <div className="font-mono-tabular mt-1 font-semibold text-[#F4EFE3]">
                          {node.v}
                        </div>
                        <div className="mt-0.5 text-[11px] text-[#7BA098]">
                          {node.note}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Stage Specs in Structured 2-Column Visual Matrix */}
                <div className="grid gap-3 md:grid-cols-2">
                  {sec.specs.map((spec) => (
                    <div
                      key={spec.heading}
                      className="flex flex-col justify-between border border-[var(--rule)] bg-[#070C18] p-4 space-y-2.5"
                    >
                      <div className="space-y-1.5">
                        <h3 className="text-sm font-semibold text-[#F4EFE3]">
                          {spec.heading}
                        </h3>
                        <p className="text-xs leading-relaxed text-[#C8BFA7]">
                          {spec.detail}
                        </p>
                      </div>
                      <p className="font-mono-tabular border-t border-[var(--rule)] pt-2 text-[11px] text-[#AD914F]">
                        Invariant: {spec.invariant}
                      </p>
                    </div>
                  ))}
                </div>

                {/* Golden Gems High-SNR Table attached to Section 05 */}
                {sec.id === 'sec-5' && (
                  <div className="space-y-3 pt-2">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="font-display text-xl font-semibold text-[#F4EFE3]">
                        Table 1 · Distilled High-SNR Engineering Invariants
                      </h3>
                      <span className="font-mono-tabular text-xs text-[#7BA098]">
                        Baseline SNR: {(gotSummary.finalSnrRatio * 100).toFixed(1)}% ({gotSummary.finalSnrDb} dB)
                      </span>
                    </div>

                    <div className="overflow-x-auto border border-[var(--rule)] bg-[#070C18]">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-[#0F1626] text-[#C9A962]">
                          <tr>
                            <th className="px-3.5 py-2.5 font-medium">Ref / SNR</th>
                            <th className="px-3.5 py-2.5 font-medium">Invariant Principle</th>
                            <th className="px-3.5 py-2.5 font-medium">Anti-Pattern Rejected</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--rule)]">
                          {HIDDEN_GOLDEN_GEMS.map((gem) => (
                            <tr key={gem.id} className="align-top hover:bg-[#0F1626]/40">
                              <td className="font-mono-tabular px-3.5 py-3 whitespace-nowrap">
                                <div className="text-[#AD914F]">{gem.commitOrRef}</div>
                                <div className="mt-0.5 text-[#7BA098]">
                                  SNR {gem.snrWeight.toFixed(2)}
                                </div>
                              </td>
                              <td className="px-3.5 py-3">
                                <div className="font-semibold text-[#F4EFE3]">
                                  {gem.title}
                                </div>
                                <div className="mt-1 text-[#C8BFA7] leading-relaxed">
                                  {gem.gem}
                                </div>
                              </td>
                              <td className="px-3.5 py-3 text-[#C38787]">
                                {gem.antiPattern}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </section>
            ))}

            {/* Academic Footer inside Prose Column: Citation, BibTeX, References, Footnotes */}
            <section
              id="mono-citation"
              className="scroll-mt-24 space-y-8 border-t border-[var(--rule)] pt-8"
            >
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-display text-2xl font-semibold text-[#F4EFE3]">
                    Citation &amp; BibTeX
                  </h2>
                  <button
                    type="button"
                    onClick={() => handleCopy('bib', bibtexText)}
                    className="inline-flex items-center gap-1.5 border border-[var(--rule)] bg-[#070C18] px-3 py-1.5 text-xs text-[#F4EFE3] hover:border-[#C9A962]"
                  >
                    {copiedKey === 'bib' ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[#7BA098]" aria-hidden="true" />
                        Copied BibTeX
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5 text-[#C9A962]" aria-hidden="true" />
                        Copy BibTeX
                      </>
                    )}
                  </button>
                </div>
                <pre className="overflow-x-auto border border-[var(--rule)] bg-[#070C18] p-4 font-mono-tabular text-xs leading-relaxed text-[#C8BFA7]">
                  {bibtexText}
                </pre>
              </div>

              <div className="space-y-3">
                <h3 className="font-display text-xl font-semibold text-[#F4EFE3]">
                  References
                </h3>
                <ol className="space-y-3 text-xs leading-relaxed text-[#C8BFA7]">
                  {MONOGRAPH_REFERENCES.map((ref) => (
                    <li
                      key={ref.id}
                      id={ref.anchorId}
                      className="scroll-mt-24 border-b border-[var(--rule)] pb-2.5 last:border-b-0"
                    >
                      <span className="font-mono-tabular text-[#C9A962]">
                        [{ref.num}]
                      </span>{' '}
                      <strong className="text-[#F4EFE3]">{ref.authors}</strong> ({ref.year}).{' '}
                      {ref.title}. <span className="italic">{ref.venue}</span>.{' '}
                      <button
                        type="button"
                        onClick={() => scrollToAnchor(ref.backAnchorId)}
                        className="ml-1 font-mono-tabular text-[#7BA098] hover:underline"
                      >
                        ↩ Back to text
                      </button>
                    </li>
                  ))}
                </ol>
              </div>

              <div className="space-y-3">
                <h3 className="font-display text-xl font-semibold text-[#F4EFE3]">
                  Footnotes
                </h3>
                <ol className="space-y-2.5 text-xs leading-relaxed text-[#C8BFA7]">
                  {MONOGRAPH_FOOTNOTES.map((fn) => (
                    <li
                      key={fn.id}
                      id={fn.anchorId}
                      className="scroll-mt-24 border-b border-[var(--rule)] pb-2.5 last:border-b-0"
                    >
                      <span className="font-mono-tabular text-[#7BA098]">
                        [†{fn.num}]
                      </span>{' '}
                      {fn.text}{' '}
                      <button
                        type="button"
                        onClick={() => scrollToAnchor(fn.backAnchorId)}
                        className="ml-1 font-mono-tabular text-[#C9A962] hover:underline"
                      >
                        ↩ Return
                      </button>
                    </li>
                  ))}
                </ol>
              </div>
            </section>
          </article>

          {/* Right Margin Sidenotes Rail (Visible on xl in Article Mode) */}
          {layoutMode === 'article' && (
            <aside
              aria-label="Monograph margin notes"
              className="hidden xl:block space-y-10 text-xs leading-relaxed text-[#9A927B]"
            >
              <div className="border-t border-[var(--rule)] pt-4 space-y-1.5">
                <p className="font-mono-tabular text-[11px] text-[#AD914F]">
                  MARGIN NOTE · LIVE TELEMETRY
                </p>
                <p>
                  ACCM distribution currently holds{' '}
                  <span className="font-mono-tabular text-[#F4EFE3]">
                    V:{model.epistemicBeliefs.V} · D:{model.epistemicBeliefs.D} · A:{model.epistemicBeliefs.A} · U:{model.epistemicBeliefs.U}
                  </span>{' '}
                  across {receipts.length} committed ledger receipts.
                </p>
              </div>

              <div className="border-t border-[var(--rule)] pt-4 space-y-1.5 mt-44">
                <p className="font-mono-tabular text-[11px] text-[#7BA098]">
                  MARGIN NOTE · TITAN 18 HX + Z FOLD6
                </p>
                <p>
                  Haru-4B co-residency (DESIGNED_NOT_LIVE) requires stepping sovereign 4090 weights down to ≤ 7.5 GB so +3.2 GB audio preserves ≥ 1.0 GB CUDA headroom; Galaxy Z Fold6 pairs as companion with its own device key under strict No-P2P Law.
                </p>
              </div>

              <div className="border-t border-[var(--rule)] pt-4 space-y-1.5 mt-56">
                <p className="font-mono-tabular text-[11px] text-[#C9A962]">
                  MARGIN NOTE · NON-CIRCULARITY
                </p>
                <p>
                  Under Singular URP SAT-5 × N (LOCAL) proof discipline, no PAT agent may verify its own state promotion; independent verification crosses the trust membrane.
                </p>
              </div>

              <div className="border-t border-[var(--rule)] pt-4 space-y-1.5 mt-56">
                <p className="font-mono-tabular text-[11px] text-[#D4A574]">
                  MARGIN NOTE · CUTOVER ORDER
                </p>
                <p>
                  Seed → Sprout stays blocked until owner symlink cutover (60a8bd8f → 8f619f7e), TASK-075.26 runtime proof, and PROD-07 72h soak complete.
                </p>
              </div>
            </aside>
          )}
        </div>
      </div>
    </div>
  );
};
