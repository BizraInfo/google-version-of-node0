import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  Copy,
  Download,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import {
  BIZRA_LIVING_COPY,
  BIZRA_SCALE_HORIZON,
  BIZRA_SEVEN_DRIFTS,
  BIZRA_THREE_PILLARS,
  LIVING_SYSTEM_STOPS,
  computeIhsanProduct,
  type IhsanQualityFactors,
  type LivingLocale,
  type SovereignWizardPreset,
  type SwitchChallengeScenario,
  type ThirtySecondWizardLaunchResult,
} from '../engine/bizraCanonInfo';
import type {
  BondedPersona,
  FateEvaluationInput,
  FateEvaluationResult,
  ModelProfileSpec,
  NodeTask,
  OnboardingState,
  OutboxAction,
  ReceiptEntry,
  SubscriptionUsageRecord,
} from '../types/bizra';
import { FullSystemArchitectureCanvas } from './FullSystemArchitectureCanvas';
import { LandingSwitchDuel } from './LandingSwitchDuel';
import { LandingWizard } from './LandingWizard';
import { SeedOfLifeMark, type AppView } from './TopBar';

interface LandingViewProps {
  persona: BondedPersona;
  onboarding: OnboardingState;
  tasks: NodeTask[];
  receipts: ReceiptEntry[];
  gateInput: FateEvaluationInput;
  gateResult: FateEvaluationResult;
  selectedModelId: string;
  customModels?: ModelProfileSpec[];
  subscriptionUsage?: Record<string, SubscriptionUsageRecord>;
  outboxActions: OutboxAction[];
  onSelectModelId: (modelId: string) => void;
  onCommitWizardLaunch: (
    result: ThirtySecondWizardLaunchResult & { usageRecord?: SubscriptionUsageRecord }
  ) => void;
  onAuthorizeOutbox: (actionId: string) => void;
  onRollbackOutbox: (actionId: string) => void;
  onNavigate: (view: AppView) => void;
  onRunLoopPass: () => void;
}

const CUTOVER_PIPELINE = [
  { step: '01', title: 'Verify 5,977 SHA256SUMS', code: '8f619f7e' },
  { step: '02', title: 'Pin Titan VRAM & cgroup', code: '15.0 GB cap' },
  { step: '03', title: 'Atomic Symlink Cutover', code: '60a8bd8f -> 8f619f7e' },
  { step: '04', title: 'TASK-075.26 Live Replay', code: 'PAT -> SAT -> WAL' },
];

const SCENARIO_TO_PRESET: Record<
  SwitchChallengeScenario['id'],
  SovereignWizardPreset['id']
> = {
  'private-contract': 'contract-audit',
  'missing-fact-trap': 'contract-audit',
  'reversible-actions': 'founder-triage',
  'local-plus-frontier': 'research-brief',
};

export const LandingView: React.FC<LandingViewProps> = ({
  persona,
  onboarding,
  tasks,
  receipts,
  gateInput,
  gateResult,
  selectedModelId,
  customModels = [],
  subscriptionUsage = {},
  outboxActions,
  onSelectModelId,
  onCommitWizardLaunch,
  onAuthorizeOutbox,
  onRollbackOutbox,
  onNavigate,
  onRunLoopPass,
}) => {
  const [locale, setLocale] = useState<LivingLocale>('en');
  const [copiedCmd, setCopiedCmd] = useState(false);
  const [chamberImgError, setChamberImgError] = useState(false);

  const [requestedPresetId, setRequestedPresetId] = useState<
    SovereignWizardPreset['id'] | null
  >(null);

  const duelSectionRef = useRef<HTMLDivElement | null>(null);
  const wizardSectionRef = useRef<HTMLElement | null>(null);

  // Living System 7-Stop Selection
  const [selectedStop, setSelectedStop] = useState('04');

  // Interactive Ihsan = 1.0 Constitutional Gate Verifier
  const [ihsanFactors, setIhsanFactors] = useState<IhsanQualityFactors>({
    truth: 1,
    precision: 1,
    executability: 1,
    verification: 1,
    reversibility: 1,
  });

  const ihsanEval = useMemo(
    () => computeIhsanProduct(ihsanFactors),
    [ihsanFactors]
  );

  const copy = BIZRA_LIVING_COPY[locale];

  const origin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'http://localhost:3000';
  const installSnippet = `curl -fsSL ${origin}/api/download/installer.sh | bash -s -- --verify-sha256`;

  const handleCopyInstall = () => {
    navigator.clipboard?.writeText(installSnippet).catch(() => {});
    setCopiedCmd(true);
    window.setTimeout(() => setCopiedCmd(false), 1800);
  };

  const handleJumpToWizard = (scenarioId?: SwitchChallengeScenario['id']) => {
    if (scenarioId) {
      setRequestedPresetId(SCENARIO_TO_PRESET[scenarioId]);
    }
    wizardSectionRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });
  };

  const handleJumpToDuel = () => {
    duelSectionRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });
  };

  const handleToggleIhsanFactor = (key: keyof IhsanQualityFactors) => {
    setIhsanFactors((prev) => ({
      ...prev,
      [key]: prev[key] === 0 ? 1 : 0,
    }));
  };

  return (
    <div className="bg-gradient-to-b from-[#070B11] via-[#04060A] to-[#020408]">
      {/* FIRST-30-SECOND HERO — Clear Value Proposition + Instant Switch Reason */}
      <section
        aria-label="BIZRA Sovereign AI Hero"
        className="border-b border-[var(--rule)]"
      >
        <div className="mx-auto max-w-[1440px] px-4 pt-7 pb-8 sm:px-8 lg:pt-10">
          <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-10">
            {/* Left Column: Instant Clarity Headline & Primary Wizard CTA */}
            <div
              dir={locale === 'ar' ? 'rtl' : 'ltr'}
              className="min-w-0 space-y-5 lg:col-span-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <span
                    className="inline-block h-[1px] w-7 bg-[#AD914F]"
                    aria-hidden="true"
                  />
                  <span
                    className={`text-xs text-[#C9A962] ${
                      locale === 'ar'
                        ? 'font-medium'
                        : 'font-mono-tabular tracking-[0.16em]'
                    }`}
                  >
                    {copy.eyebrow}
                  </span>
                </div>

                {/* Locale Switcher */}
                <div
                  role="group"
                  aria-label="Language selection"
                  className="inline-flex items-center border border-[var(--rule)] bg-[#070C18] p-0.5 text-xs"
                >
                  <button
                    type="button"
                    onClick={() => setLocale('en')}
                    className={`px-2.5 py-1 font-medium whitespace-nowrap transition-colors ${
                      locale === 'en'
                        ? 'bg-[#C9A962] text-[#020408]'
                        : 'text-[#C8BFA7] hover:text-[#F4EFE3]'
                    }`}
                  >
                    English
                  </button>
                  <button
                    type="button"
                    onClick={() => setLocale('ar')}
                    className={`px-2.5 py-1 font-medium whitespace-nowrap transition-colors ${
                      locale === 'ar'
                        ? 'bg-[#C9A962] text-[#020408]'
                        : 'text-[#C8BFA7] hover:text-[#F4EFE3]'
                    }`}
                  >
                    العربية
                  </button>
                </div>
              </div>

              <h1 className="font-display text-4xl font-semibold leading-[1.02] tracking-tight text-[#F4EFE3] sm:text-5xl lg:text-[3.75rem] [text-wrap:balance]">
                {copy.heroLines.map((line) => (
                  <span key={line} className="block">
                    {line}
                  </span>
                ))}
              </h1>

              <p className="max-w-xl text-base leading-relaxed text-[#C8BFA7] sm:text-lg">
                {copy.subtitle}
              </p>

              <div className="space-y-3 pt-1">
                <div className="flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={() => handleJumpToWizard()}
                    className="inline-flex items-center gap-3 rounded-lg border border-[#D8B979] bg-[#CFAF6C] px-7 py-3.5 text-sm font-semibold text-[#0B0D11] whitespace-nowrap shrink-0 transition-colors hover:bg-[#F4EFE3]"
                  >
                    <span>{copy.primaryCta}</span>
                    <ArrowRight
                      className={`h-4 w-4 ${locale === 'ar' ? 'rotate-180' : ''}`}
                      aria-hidden="true"
                    />
                  </button>

                  <button
                    type="button"
                    onClick={handleJumpToDuel}
                    className="px-2 py-2 text-sm font-medium text-[#C8BFA7] underline underline-offset-4 whitespace-nowrap shrink-0 hover:text-[#C9A962]"
                  >
                    {copy.secondaryCtaNew}
                  </button>

                  {onboarding.completed && (
                    <button
                      type="button"
                      onClick={() => onNavigate('dema')}
                      className="px-2 py-2 text-sm font-medium text-[#7BA098] underline underline-offset-4 whitespace-nowrap shrink-0 hover:text-[#F4EFE3]"
                    >
                      {copy.secondaryCtaBonded}
                    </button>
                  )}
                </div>

                <p
                  className={`text-xs text-[#9A927B] ${
                    locale === 'ar' ? 'font-sans' : 'font-mono-tabular'
                  }`}
                >
                  {copy.helperNote}
                </p>
              </div>
            </div>

            {/* Right Column: Sovereign Seed Chamber Visual */}
            <div className="min-w-0 lg:col-span-6">
              <div className="relative mx-auto max-w-[560px] overflow-hidden">
                {chamberImgError ? (
                  <div className="flex aspect-[20/19] flex-col items-center justify-center gap-4 border border-[var(--rule)] bg-[#070C18] p-8 text-center">
                    <SeedOfLifeMark className="h-24 w-24" />
                    <p className="font-display text-2xl text-[#F4EFE3]">
                      Dema&apos;s Living Sanctuary
                    </p>
                    <p className="max-w-sm text-xs text-[#9A927B]">
                      {persona.name} · {persona.bondStatus} · Candidate 8f619f7e
                    </p>
                  </div>
                ) : (
                  <div className="obsidian-feather-mask relative aspect-[20/19] w-full overflow-hidden">
                    <img
                      src="/assets/dema-seed-chamber.png"
                      alt="Dema inside a suspended filigree golden seed chamber with sunlit library shelves, bonsai tree, and circular obsidian plinth"
                      referrerPolicy="no-referrer"
                      onError={() => setChamberImgError(true)}
                      className="h-full w-full object-cover object-center"
                    />
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Three Plain-Language Value Anchors Below the Hero */}
          <div
            dir={locale === 'ar' ? 'rtl' : 'ltr'}
            className="mt-8 grid gap-4 border-t border-[var(--rule)] pt-6 md:grid-cols-3"
          >
            {copy.trustAnchors.map((anchor) => (
              <div
                key={anchor.title}
                className="border border-[var(--rule)] bg-[#070C18] p-4 space-y-1.5"
              >
                <h2 className="text-sm font-semibold text-[#F4EFE3]">
                  {anchor.title}
                </h2>
                <p className="text-xs leading-relaxed text-[#C8BFA7]">
                  {anchor.detail}
                </p>
              </div>
            ))}
          </div>

          {/* Quiet 3-Beat Navigation Anchor Strip */}
          <div
            dir={locale === 'ar' ? 'rtl' : 'ltr'}
            className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--rule)] pt-4 text-xs"
          >
            <div className="flex flex-wrap items-center gap-x-8 gap-y-2">
              {copy.beats.map((beat, idx) => (
                <button
                  key={beat}
                  type="button"
                  onClick={() => handleJumpToWizard()}
                  className="inline-flex items-baseline gap-2.5 text-left text-[#C8BFA7] transition-colors hover:text-[#F4EFE3]"
                >
                  <span className="font-mono-tabular font-semibold text-[#C9A962]">
                    {idx + 1}
                  </span>
                  <span>{beat}</span>
                </button>
              ))}
            </div>

            <span className="font-display text-sm italic text-[#9A927B]">
              {copy.footerTag}
            </span>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[1360px] space-y-14 px-4 py-12 sm:px-8">
        {/* LIVE COMPARISON DUEL — Why Switch From Standard Cloud AI */}
        <div ref={duelSectionRef}>
          <LandingSwitchDuel
            locale={locale}
            heading={copy.duelHeading}
            subheading={copy.duelSubheading}
            onJumpToWizard={handleJumpToWizard}
          />
        </div>

        {/* INTERACTIVE 30-SECOND WIZARD — Real Local Vault + Model Router + Outbox */}
        <LandingWizard
          locale={locale}
          heading={copy.wizardHeading}
          subheading={copy.wizardSubheading}
          persona={persona}
          tasks={tasks}
          receipts={receipts}
          gateInput={gateInput}
          selectedModelId={selectedModelId}
          customModels={customModels}
          subscriptionUsage={subscriptionUsage}
          outboxActions={outboxActions}
          requestedPresetId={requestedPresetId}
          sectionRef={wizardSectionRef}
          onSelectModelId={onSelectModelId}
          onCommitWizardLaunch={onCommitWizardLaunch}
          onAuthorizeOutbox={onAuthorizeOutbox}
          onRollbackOutbox={onRollbackOutbox}
          onNavigate={onNavigate}
        />

        {/* THE LIVING SYSTEM — 7 Constitutional Stops + Live Animated Topology */}
        <section
          aria-label="The Living System Constitutional Spine"
          className="space-y-6"
        >
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl space-y-2">
              <p className="font-mono-tabular text-xs text-[#AD914F]">
                01. The Living System
              </p>
              <h2 className="font-display text-3xl font-semibold text-[#F4EFE3] sm:text-4xl">
                One loop. From human intention to verified impact.
              </h2>
              <p className="text-sm text-[#C8BFA7]">
                Nothing executes without explicit consent. Nothing mints reward
                without deterministic verification and cryptographic receipt.
              </p>
            </div>
            <p className="font-mono-tabular text-xs text-[#9A927B]">
              intention → verified verdict returns home
            </p>
          </div>

          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-7">
            {LIVING_SYSTEM_STOPS.map((stop) => {
              const active = selectedStop === stop.step;
              return (
                <button
                  key={stop.step}
                  type="button"
                  onClick={() => setSelectedStop(stop.step)}
                  className={`flex flex-col justify-between border p-3.5 text-left transition-colors ${
                    active
                      ? 'border-[#C9A962] bg-[#0F1626]'
                      : 'border-[var(--rule)] bg-[#070C18] hover:border-[#C9A962]/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-tabular text-xs font-semibold text-[#C9A962]">
                      {stop.step}
                    </span>
                    <span className="text-xs text-[#9A927B]">{stop.arTitle}</span>
                  </div>
                  <div className="mt-2">
                    <h3 className="font-display text-lg font-semibold text-[#F4EFE3]">
                      {stop.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#C8BFA7]">
                      {stop.role}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          <FullSystemArchitectureCanvas
            persona={persona}
            tasks={tasks}
            receipts={receipts}
            gateResult={gateResult}
          />
        </section>

        {/* THE IHSAN QUALITY GATE (= 1.0) & SEVEN DRIFTS GUARDED */}
        <section
          aria-label="Ihsan Constitutional Gate and Seven Drifts"
          className="grid gap-6 lg:grid-cols-12 items-stretch"
        >
          {/* Left: Interactive Ihsan Quality Formula */}
          <div className="min-w-0 flex flex-col justify-between border border-[var(--rule)] bg-[#070C18] p-6 lg:col-span-7 space-y-5">
            <div className="space-y-2">
              <p className="font-mono-tabular text-xs text-[#AD914F]">
                02. The Ihsān Gate (Quality = 1.0)
              </p>
              <h2 className="font-display text-2xl font-semibold text-[#F4EFE3] sm:text-3xl">
                Before anything leaves this room, five factors multiply.
              </h2>
              <p className="text-sm text-[#C8BFA7]">
                If any single factor falls to zero, the entire product collapses
                to zero. Toggle any axis below to verify fail-closed refusal:
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
              {(
                [
                  ['truth', 'Truth'],
                  ['precision', 'Precision'],
                  ['executability', 'Executability'],
                  ['verification', 'Verification'],
                  ['reversibility', 'Reversibility'],
                ] as [keyof IhsanQualityFactors, string][]
              ).map(([key, label]) => {
                const isOne = ihsanFactors[key] === 1;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handleToggleIhsanFactor(key)}
                    className={`border p-3 text-left transition-colors ${
                      isOne
                        ? 'border-[#7BA098]/60 bg-[#0A1916]'
                        : 'border-[#C38787] bg-[#210F12]'
                    }`}
                  >
                    <div className="text-xs text-[#C8BFA7]">{label}</div>
                    <div
                      className={`font-mono-tabular mt-1 text-xl font-semibold ${
                        isOne ? 'text-[#7BA098]' : 'text-[#C38787]'
                      }`}
                    >
                      {ihsanFactors[key].toFixed(1)}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border border-[var(--rule)] bg-[#020408] px-4 py-3 font-mono-tabular text-xs">
              <span
                className={
                  ihsanEval.passesIhsanOne
                    ? 'font-semibold text-[#7BA098]'
                    : 'font-semibold text-[#C38787]'
                }
              >
                Product = {ihsanEval.product.toFixed(2)} · {ihsanEval.verdictLabel}
              </span>
              {!ihsanEval.passesIhsanOne ? (
                <ShieldAlert className="h-4 w-4 text-[#C38787]" aria-hidden="true" />
              ) : (
                <ShieldCheck className="h-4 w-4 text-[#7BA098]" aria-hidden="true" />
              )}
            </div>

            <div className="border-t border-[var(--rule)] pt-4 text-right" dir="rtl">
              <p className="text-base text-[#C9A962]">
                {copy.arabicMaxims.ihsanHadith}
              </p>
              <p className="mt-1 text-xs text-[#9A927B]" dir="ltr">
                Root Covenant: {copy.arabicMaxims.rootAssumption}
              </p>
            </div>
          </div>

          {/* Right: Seven Drifts Guarded */}
          <div className="min-w-0 flex flex-col justify-between border border-[var(--rule)] bg-[#070C18] p-6 lg:col-span-5 space-y-4">
            <div>
              <p className="font-mono-tabular text-xs text-[#7BA098]">
                Seven Structural Drifts Guarded
              </p>
              <h2 className="font-display mt-1 text-2xl font-semibold text-[#F4EFE3]">
                Why Node0 Cannot Drift Silently
              </h2>
            </div>

            <div className="divide-y divide-[var(--rule)] border border-[var(--rule)] bg-[#020408]">
              {BIZRA_SEVEN_DRIFTS.map((item) => (
                <div
                  key={item.index}
                  className="flex items-start justify-between gap-3 px-3.5 py-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono-tabular text-[#C9A962]">
                        {item.index}
                      </span>
                      <span className="font-medium text-[#F4EFE3]">
                        {item.drift}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-[#9A927B]">
                      {item.constitutionalCountermeasure}
                    </p>
                  </div>
                  <span className="font-mono-tabular shrink-0 text-[11px] text-[#7BA098]">
                    {item.enforcedBy}
                  </span>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() => onNavigate('audit')}
              className="w-full border border-[var(--rule)] bg-[#020408] px-4 py-2 text-xs font-medium text-[#C9A962] hover:border-[#C9A962]"
            >
              Inspect 14/14 Live Red-Team Probes in Health &amp; Audit →
            </button>
          </div>
        </section>

        {/* THREE PILLARS & HONEST SCALE HORIZON */}
        <section
          aria-label="Three Pillars and Honest Scale Horizon"
          className="space-y-6"
        >
          <div className="grid gap-4 md:grid-cols-3">
            {BIZRA_THREE_PILLARS.map((item) => (
              <article
                key={item.pillar}
                className="flex flex-col justify-between border border-[var(--rule)] bg-[#070C18] p-5 space-y-4"
              >
                <div className="space-y-2">
                  <p className="font-mono-tabular text-xs text-[#C9A962]">
                    {item.pillar}
                  </p>
                  <h3 className="font-display text-2xl font-semibold text-[#F4EFE3]">
                    {item.heading}
                  </h3>
                  <p className="text-xs leading-relaxed text-[#C8BFA7]">
                    {item.summary}
                  </p>
                </div>
                <p
                  className={`font-mono-tabular border-t border-[var(--rule)] pt-3 text-[11px] ${
                    item.measured ? 'text-[#7BA098]' : 'text-[#9A927B]'
                  }`}
                >
                  {item.status}
                </p>
              </article>
            ))}
          </div>

          <div className="border border-[var(--rule)] bg-[#070C18] p-6 space-y-5">
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--rule)] pb-4">
              <div>
                <p className="font-mono-tabular text-xs text-[#AD914F]">
                  03. Honest Evidence Horizon
                </p>
                <h2 className="font-display mt-1 text-2xl font-semibold text-[#F4EFE3]">
                  One node is measured here. A billion is drawn hollow until built.
                </h2>
              </div>
              <p className="text-sm text-[#C9A962]" dir="rtl">
                {copy.arabicMaxims.goodTree}
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {BIZRA_SCALE_HORIZON.map((band) => (
                <div
                  key={band.exponent}
                  className={`p-4 ${
                    band.measured
                      ? 'border border-[#C9A962] bg-[#0F1626]'
                      : 'border border-dashed border-[var(--rule)] bg-[#020408]'
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-display text-3xl font-semibold text-[#F4EFE3]">
                      {band.exponent}
                    </span>
                    <span
                      className={`font-mono-tabular text-[11px] ${
                        band.measured ? 'text-[#7BA098]' : 'text-[#9A927B]'
                      }`}
                    >
                      {band.statusLabel}
                    </span>
                  </div>
                  <p className="mt-1 text-xs font-medium text-[#F4EFE3]">
                    {band.nodesLabel}
                  </p>
                  <p className="mt-1 text-[11px] leading-relaxed text-[#9A927B]">
                    {band.detail}
                  </p>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--rule)] pt-3 font-mono-tabular text-xs text-[#C8BFA7]">
              <span>
                The Law: Contribution · Verification · Receipt · Impact → Reward
              </span>
              <span className="text-[#9A927B]">
                No riba · No speculation-first · Proof gates issuance
              </span>
            </div>
          </div>
        </section>

        {/* ASYMMETRIC CONVERSION SPLIT: INSTALL & BONDED COMMISSIONING */}
        <section className="grid gap-6 lg:grid-cols-12 items-stretch">
          <div className="min-w-0 flex flex-col justify-between border border-[var(--rule)] bg-[#070C18] p-6 lg:col-span-7 space-y-6">
            <div className="space-y-2">
              <p className="font-mono-tabular text-xs text-[#AD914F]">
                04. Install &amp; Release Artifacts · Full-Stack Node0 Runtime
              </p>
              <h2 className="font-display text-2xl font-semibold text-[#F4EFE3]">
                Run Locally or Stage Candidate 8f619f7e with Atomic Rollback
              </h2>
              <p className="text-xs leading-relaxed text-[#C8BFA7]">
                Pull the verified Git-less bootstrapper, validate host VRAM/RAM
                limits against the Express backend, and stage cutover without
                interrupting your active 60a8bd8f fallback.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {CUTOVER_PIPELINE.map((item) => (
                <div
                  key={item.step}
                  className="border border-[var(--rule)] bg-[#020408] p-3"
                >
                  <span className="font-mono-tabular text-[11px] text-[#C9A962]">
                    {item.step}
                  </span>
                  <p className="mt-1 text-xs font-medium text-[#F4EFE3]">
                    {item.title}
                  </p>
                  <p className="font-mono-tabular mt-1 text-[11px] text-[#7BA098]">
                    {item.code}
                  </p>
                </div>
              ))}
            </div>

            <div className="space-y-3 border-t border-[var(--rule)] pt-4">
              <div className="flex min-w-0 items-center justify-between gap-2 border border-[var(--rule)] bg-[#020408] px-3 py-2.5">
                <code className="min-w-0 flex-1 font-mono-tabular truncate text-xs text-[#F4EFE3]">
                  {installSnippet}
                </code>
                <button
                  type="button"
                  onClick={handleCopyInstall}
                  aria-label="Copy Node0 install command"
                  className="inline-flex items-center gap-1 border border-[var(--rule)] bg-[#0F1626] px-2.5 py-1 font-mono-tabular text-[11px] text-[#C8BFA7] whitespace-nowrap shrink-0 hover:border-[#C9A962] hover:text-[#F4EFE3]"
                >
                  {copiedCmd ? (
                    <Check className="h-3 w-3 text-[#7BA098]" aria-hidden="true" />
                  ) : (
                    <Copy className="h-3 w-3 text-[#C9A962]" aria-hidden="true" />
                  )}
                  {copiedCmd ? 'Copied' : 'Copy'}
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('install')}
                  className="inline-flex items-center gap-2 border border-[#AD914F] bg-[#C9A962] px-4 py-2 text-xs font-semibold text-[#020408] whitespace-nowrap hover:bg-[#F4EFE3]"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  Open Install &amp; Download Center
                </button>

                <button
                  type="button"
                  onClick={onRunLoopPass}
                  className="text-xs font-medium text-[#C8BFA7] underline underline-offset-4 hover:text-[#F4EFE3]"
                >
                  Run Closed-Loop Pass in Workbench
                </button>
              </div>
            </div>
          </div>

          <div className="min-w-0 flex flex-col justify-between border border-[var(--rule)] bg-[#070C18] p-6 lg:col-span-5 space-y-6">
            <div className="space-y-2">
              <p className="font-mono-tabular text-xs text-[#7BA098]">
                Commissioning Ceremony · 4-Step Persona &amp; Custody Seal
              </p>
              <h2 className="font-display text-2xl font-semibold text-[#F4EFE3]">
                Onboarding &amp; Bonded Wizard
              </h2>
              <p className="text-xs leading-relaxed text-[#C8BFA7]">
                Bind human owner custody, pair your DEMA companion temperament and
                Haru-4B planned acoustic duplexer, sign the Four Rules covenant,
                and mint a deterministic genesis receipt.
              </p>
            </div>

            <div className="space-y-3 border border-[var(--rule)] bg-[#020408] p-4">
              <div className="flex items-center justify-between font-mono-tabular text-xs">
                <span className="text-[#9A927B]">Active Persona</span>
                <span
                  className={
                    persona.bondStatus === 'BONDED'
                      ? 'text-[#7BA098] font-semibold'
                      : 'text-[#D4A574] font-semibold'
                  }
                >
                  {persona.name} · {persona.bondStatus}
                </span>
              </div>

              <div className="grid grid-cols-4 gap-1.5 text-center font-mono-tabular text-[11px]">
                {[
                  { n: '01', name: 'Identity', done: onboarding.checklist.identityBound },
                  { n: '02', name: 'Persona', done: onboarding.checklist.personaCalibrated },
                  { n: '03', name: 'Covenant', done: onboarding.checklist.covenantSigned },
                  { n: '04', name: 'Sealed', done: onboarding.completed },
                ].map((st) => (
                  <div
                    key={st.n}
                    className={`border py-2 ${
                      st.done
                        ? 'border-[#7BA098]/60 bg-[#0A1916] text-[#7BA098]'
                        : 'border-[var(--rule)] bg-[#070C18] text-[#9A927B]'
                    }`}
                  >
                    <div>{st.n}</div>
                    <div className="mt-0.5 text-[10px]">{st.name}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--rule)] pt-4">
              <button
                type="button"
                onClick={() => onNavigate('dema')}
                className="inline-flex items-center gap-2 border border-[#AD914F] bg-[#C9A962] px-4 py-2 text-xs font-semibold text-[#020408] whitespace-nowrap hover:bg-[#F4EFE3]"
              >
                <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                {onboarding.completed
                  ? 'Inspect Bond & Ask Terminal'
                  : 'Launch Full Bonded Wizard'}
              </button>

              <span className="inline-flex items-center gap-1 font-mono-tabular text-[11px] text-[#9A927B]">
                <ShieldCheck className="h-3.5 w-3.5 text-[#7BA098]" aria-hidden="true" />
                WAL Persisted
              </span>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
