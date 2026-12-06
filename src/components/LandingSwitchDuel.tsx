import React, { useMemo, useState } from 'react';
import { AlertTriangle, ShieldAlert, ShieldCheck } from 'lucide-react';
import {
  SWITCH_CHALLENGE_SCENARIOS,
  evaluateSwitchDuelOutcome,
  type LivingLocale,
  type SwitchChallengeScenario,
} from '../engine/bizraCanonInfo';

interface LandingSwitchDuelProps {
  locale: LivingLocale;
  heading: string;
  subheading: string;
  onJumpToWizard: (recommendedScenarioId: SwitchChallengeScenario['id']) => void;
}

export const LandingSwitchDuel: React.FC<LandingSwitchDuelProps> = ({
  locale,
  heading,
  subheading,
  onJumpToWizard,
}) => {
  const [selectedScenarioId, setSelectedScenarioId] =
    useState<SwitchChallengeScenario['id']>('private-contract');
  const [simulateZeroEvidence, setSimulateZeroEvidence] = useState(false);

  const duelOutcome = useMemo(
    () =>
      evaluateSwitchDuelOutcome({
        scenarioId: selectedScenarioId,
        simulateZeroEvidence,
      }),
    [selectedScenarioId, simulateZeroEvidence]
  );

  const isAr = locale === 'ar';

  return (
    <section
      id="why-switch"
      aria-label="Why leave standard cloud chatbots for BIZRA"
      dir={isAr ? 'rtl' : 'ltr'}
      className="border border-[var(--rule)] bg-[#070C18] p-6 sm:p-8 space-y-6"
    >
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--rule)] pb-5">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-medium tracking-wider text-[#C9A962]">
            {isAr ? 'المقارنة الحية قبل الانتقال' : 'SIDE-BY-SIDE PROOF · STANDARD AI VS BIZRA NODE0'}
          </p>
          <h2 className="font-display text-3xl font-semibold text-[#F4EFE3] sm:text-4xl [text-wrap:balance]">
            {heading}
          </h2>
          <p className="text-sm leading-relaxed text-[#C8BFA7]">{subheading}</p>
        </div>

        <button
          type="button"
          onClick={() => setSimulateZeroEvidence((prev) => !prev)}
          aria-pressed={simulateZeroEvidence}
          className={`inline-flex items-center gap-2 border px-4 py-2 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
            simulateZeroEvidence
              ? 'border-[#C38787] bg-[#210F12] text-[#F4EFE3]'
              : 'border-[var(--rule)] bg-[#020408] text-[#C9A962] hover:border-[#C9A962]'
          }`}
        >
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>
            {simulateZeroEvidence
              ? isAr
                ? 'اختبار غياب الدليل: مُفعّل (اضغط للإرجاع)'
                : 'Missing-Evidence Trap: Active (Reset)'
              : isAr
                ? 'اختبر فخ غياب الدليل'
                : 'Test Missing-Evidence Trap'}
          </span>
        </button>
      </div>

      {/* Interactive Scenario Selector Tabs */}
      <div
        role="tablist"
        aria-label="Real-world switching scenarios"
        className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4"
      >
        {SWITCH_CHALLENGE_SCENARIOS.map((item) => {
          const active = item.id === selectedScenarioId;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSelectedScenarioId(item.id)}
              className={`border px-4 py-3 text-left transition-colors ${
                active
                  ? 'border-[#C9A962] bg-[#0F1626] text-[#F4EFE3]'
                  : 'border-[var(--rule)] bg-[#020408] text-[#9A927B] hover:border-[#C9A962]/50 hover:text-[#F4EFE3]'
              }`}
            >
              <span className="block text-xs font-semibold text-[#F4EFE3] whitespace-nowrap truncate">
                {isAr ? item.arTabLabel : item.tabLabel}
              </span>
              <span className="mt-1 block text-[11px] leading-snug text-[#9A927B]">
                {isAr ? item.arHumanPainTitle : item.humanPainTitle}
              </span>
            </button>
          );
        })}
      </div>

      {/* Prompt Under Test */}
      <div className="border border-[var(--rule)] bg-[#020408] px-4 py-3 text-xs text-[#C8BFA7]">
        <span className="font-mono-tabular font-semibold text-[#C9A962]">
          {isAr ? 'الطلب المختبَر: ' : 'Prompt Tested: '}
        </span>
        <span>&ldquo;{duelOutcome.scenario.promptExample}&rdquo;</span>
      </div>

      {/* Side-by-Side Comparison Panels */}
      <div className="grid gap-4 lg:grid-cols-2 items-stretch">
        {/* Standard Cloud Chatbot */}
        <article className="flex flex-col justify-between border border-[#C38787]/40 bg-[#140A0C] p-5 space-y-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-medium text-[#C8BFA7]">
                {isAr ? 'الدردشة السحابية المعتادة' : 'Standard Cloud Chatbot'}
              </span>
              <span className="font-mono-tabular inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#C38787]">
                <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                {duelOutcome.standardOutput.statusTag}
              </span>
            </div>

            <h3 className="font-display text-2xl font-semibold text-[#F4EFE3]">
              {duelOutcome.standardOutput.headline}
            </h3>

            <p className="text-sm leading-relaxed text-[#E3D3D3]">
              {duelOutcome.standardOutput.body}
            </p>
          </div>

          <p className="border-t border-[#C38787]/25 pt-3 text-xs text-[#C38787]">
            {duelOutcome.standardOutput.failureReason}
          </p>
        </article>

        {/* BIZRA Node0 */}
        <article className="flex flex-col justify-between border border-[#7BA098]/55 bg-[#091513] p-5 space-y-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-medium text-[#C8BFA7]">
                {isAr ? 'نظام بِذرة السيادي (Node0)' : 'BIZRA Node0 Constitution'}
              </span>
              <span className="font-mono-tabular inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#7BA098]">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                {duelOutcome.bizraOutput.statusTag}
              </span>
            </div>

            <h3 className="font-display text-2xl font-semibold text-[#F4EFE3]">
              {duelOutcome.bizraOutput.headline}
            </h3>

            <p className="text-sm leading-relaxed text-[#F4EFE3]">
              {duelOutcome.bizraOutput.body}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#7BA098]/25 pt-3">
            <span className="font-mono-tabular text-[11px] text-[#7BA098]">
              Verdict: {duelOutcome.bizraOutput.verdict} · Belnap: {duelOutcome.bizraOutput.belnapTruth}
            </span>
            <button
              type="button"
              onClick={() => onJumpToWizard(selectedScenarioId)}
              className="text-xs font-semibold text-[#C9A962] underline underline-offset-4 whitespace-nowrap hover:text-[#F4EFE3]"
            >
              {isAr ? 'جرّب هذا السيناريو الآن ←' : 'Try this live in the 30-sec wizard →'}
            </button>
          </div>
        </article>
      </div>
    </section>
  );
};
