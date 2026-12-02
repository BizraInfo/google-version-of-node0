import React, { useState } from 'react';
import {
  Check,
  ChevronRight,
  Pin,
  Send,
  ShieldCheck,
  Terminal,
  UserCheck,
} from 'lucide-react';
import {
  commissionBondedPersona,
  validateOnboardingStep,
} from '../engine/demaLifecycle';
import { HARU_4B_VOICE_SPEC } from '../engine/hostSubstrate';
import type {
  AccmWorldModel,
  AskTurn,
  BondedPersona,
  NodeTask,
  OnboardingState,
  PersonaTemperament,
  ReceiptEntry,
  VoiceBindingMode,
} from '../types/bizra';
import type { AppView } from './TopBar';

interface DemaOnboardingViewProps {
  onboarding: OnboardingState;
  persona: BondedPersona;
  tasks: NodeTask[];
  receipts: ReceiptEntry[];
  model: AccmWorldModel;
  askHistory: AskTurn[];
  serverHealthy: boolean | null;
  onCompleteOnboarding: (payload: {
    persona: BondedPersona;
    onboarding: OnboardingState;
    newReceipt: ReceiptEntry | null;
    nextModel: AccmWorldModel;
  }) => void;
  onSubmitAsk: (query: string) => void;
  onTogglePinAsk: (askId: string) => void;
  onNavigate: (view: AppView) => void;
}

const TEMPERAMENT_OPTIONS: {
  id: PersonaTemperament;
  label: string;
  desc: string;
}[] = [
  {
    id: 'CONSTITUTIONAL',
    label: 'Constitutional Examiner',
    desc: 'Cites SHA preimages, FATE invariants, and explicit V/D/A/U epistemic bounds on every turn.',
  },
  {
    id: 'TERSE_TUI',
    label: 'Terse Terminal (AwesomeTUI)',
    desc: 'Compact key-value lines optimized for low-noise keyboard workflows and pipe-ready scans.',
  },
  {
    id: 'MENTOR',
    label: 'Guided Node0 Partner',
    desc: 'Synthesizes verified evidence into clear, sequential next actions and rollback safety checks.',
  },
];

const QUICK_ASK_PROMPTS = [
  'What is the verified cutover and Node0 closure state right now?',
  'Check Haru-4B voice duplexer VRAM compatibility on RTX 4090',
  'Summarize PROD-07 soak status and DAY-MARATHON rebase path',
];

export const DemaOnboardingView: React.FC<DemaOnboardingViewProps> = ({
  onboarding,
  persona,
  tasks,
  receipts,
  model,
  askHistory,
  serverHealthy,
  onCompleteOnboarding,
  onSubmitAsk,
  onTogglePinAsk,
  onNavigate,
}) => {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(
    onboarding.completed ? 4 : onboarding.currentStep
  );
  const [ownerHandle, setOwnerHandle] = useState(persona.ownerHandle);
  const [nodeName, setNodeName] = useState(persona.nodeName);
  const [personaName, setPersonaName] = useState(persona.name);
  const [temperament, setTemperament] = useState<PersonaTemperament>(
    persona.temperament
  );
  const [voiceMode, setVoiceMode] = useState<VoiceBindingMode>(persona.voiceMode);
  const [verifyRigour, setVerifyRigour] = useState(
    persona.cognitiveWeights.verifyRigour
  );
  const [latencyBudgetMs, setLatencyBudgetMs] = useState(
    persona.cognitiveWeights.latencyBudgetMs
  );
  const [proactiveThreshold, setProactiveThreshold] = useState(
    persona.cognitiveWeights.proactiveThreshold
  );
  const [covenantFourRules, setCovenantFourRules] = useState(
    onboarding.checklist.covenantSigned
  );
  const [covenantZannZero, setCovenantZannZero] = useState(
    onboarding.checklist.covenantSigned
  );
  const [covenantLocalCustody, setCovenantLocalCustody] = useState(
    onboarding.checklist.covenantSigned
  );
  const [validationError, setValidationError] = useState<string | null>(null);
  const [askQuery, setAskQuery] = useState('');

  const allCovenantsChecked =
    covenantFourRules && covenantZannZero && covenantLocalCustody;

  const handleAdvanceStep = (nextStep: 1 | 2 | 3 | 4) => {
    const check = validateOnboardingStep({
      step,
      ownerHandle,
      nodeName,
      personaName,
      covenantSigned: allCovenantsChecked,
    });
    if (nextStep > step && !check.valid) {
      setValidationError(check.error);
      return;
    }
    setValidationError(null);
    setStep(nextStep);
  };

  const handleSealBond = () => {
    const result = commissionBondedPersona({
      ownerHandle,
      nodeName,
      personaName,
      temperament,
      voiceMode,
      verifyRigour,
      latencyBudgetMs,
      proactiveThreshold,
      covenantSigned: allCovenantsChecked,
      receipts,
      model,
      timestamp: new Date().toISOString(),
    });

    if (result.error) {
      setValidationError(result.error);
      return;
    }

    setValidationError(null);
    setStep(4);
    onCompleteOnboarding({
      persona: result.persona,
      onboarding: result.onboarding,
      newReceipt: result.newReceipt,
      nextModel: result.nextModel,
    });
  };

  const handleAskFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!askQuery.trim()) return;
    onSubmitAsk(askQuery.trim());
    setAskQuery('');
  };

  const verifiedCount = tasks.filter((t) => t.status === 'VERIFIED').length;

  return (
    <div className="mx-auto max-w-[1280px] space-y-8 px-4 py-8 sm:px-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-[var(--rule)] pb-6 lg:flex-row lg:items-end">
        <div>
          <p className="font-mono-tabular text-xs text-[#AD914F]">
            Sovereign Commissioning · P7 NEXUS × P6 HERALD · Lifecycle Readiness
          </p>
          <h1 className="font-display mt-1 text-3xl font-semibold text-[#F4EFE3]">
            Node0 Onboarding &amp; Bonded DEMA Persona
          </h1>
          <p className="mt-1 text-sm text-[#C8BFA7]">
            Bind human intent custody, calibrate your sovereign DEMA persona and
            Haru-4B duplexer, sign the constitutional covenant, and run
            source-cited extractive queries.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('install')}
            className="border border-[var(--rule)] bg-[#0F1626] px-4 py-2 text-xs font-medium text-[#F4EFE3] whitespace-nowrap shrink-0 hover:border-[#C9A962]"
          >
            Install &amp; Download Node0
          </button>
          <button
            type="button"
            onClick={() => onNavigate('blueprint')}
            className="border border-[var(--rule)] bg-[#0F1626] px-4 py-2 text-xs font-medium text-[#F4EFE3] whitespace-nowrap shrink-0 hover:border-[#C9A962]"
          >
            Living Atlas
          </button>
          <button
            type="button"
            onClick={() => onNavigate('loop')}
            className="border border-[#AD914F] bg-[#C9A962] px-4 py-2 text-xs font-semibold text-[#020408] whitespace-nowrap shrink-0 hover:bg-[#F4EFE3]"
          >
            Open Closed Loop
          </button>
        </div>
      </div>

      {/* 4-Column Lifecycle & Persona Strip */}
      <div className="grid grid-cols-1 border border-[var(--rule)] bg-[#070C18] sm:grid-cols-2 lg:grid-cols-4">
        <div className="border-b border-[var(--rule)] p-4 sm:border-r lg:border-b-0">
          <p className="text-xs text-[#9A927B]">Bond Status</p>
          <p
            className={`font-mono-tabular mt-1 text-lg font-semibold ${
              persona.bondStatus === 'BONDED'
                ? 'text-[#7BA098]'
                : 'text-[#D4A574]'
            }`}
          >
            {persona.bondStatus}
          </p>
          <p className="font-mono-tabular mt-1 text-xs text-[#C8BFA7] truncate">
            {persona.name} ↔ {persona.ownerHandle}
          </p>
        </div>

        <div className="border-b border-[var(--rule)] p-4 lg:border-b-0 lg:border-r">
          <p className="text-xs text-[#9A927B]">Onboarding Gate</p>
          <p className="font-mono-tabular mt-1 text-lg font-semibold text-[#C9A962]">
            {onboarding.completed ? 'COMMISSIONED (4/4)' : `STEP ${step} / 4`}
          </p>
          <p className="font-mono-tabular mt-1 text-xs text-[#C8BFA7]">
            Sig: {persona.signatureHash}
          </p>
        </div>

        <div className="border-b border-[var(--rule)] p-4 sm:border-b-0 sm:border-r">
          <p className="text-xs text-[#9A927B]">Acoustic &amp; Temperament</p>
          <p className="font-mono-tabular mt-1 text-sm font-semibold text-[#F4EFE3]">
            {persona.temperament}
          </p>
          <p className="font-mono-tabular mt-1 text-xs text-[#7BA098]">
            {persona.voiceMode === 'HARU_4B_DUPLEX'
              ? 'Haru-4B · 133 ms Duplex'
              : 'Silent Text-First TUI'}
          </p>
        </div>

        <div className="p-4">
          <p className="text-xs text-[#9A927B]">Node0 Full-Stack Backend</p>
          <p
            className={`font-mono-tabular mt-1 text-sm font-semibold ${
              serverHealthy ? 'text-[#7BA098]' : 'text-[#D4A574]'
            }`}
          >
            {serverHealthy ? 'WAL_HEALTHY' : 'LOCAL_CACHE'}
          </p>
          <p className="font-mono-tabular mt-1 text-xs text-[#C8BFA7]">
            {verifiedCount}/{tasks.length} DoD · {receipts.length} receipts
          </p>
        </div>
      </div>

      {/* Main Split: 4-Step Commissioning Wizard + AwesomeTUI Extractive Ask Console */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: 4-Step Sovereign Commissioning */}
        <section
          aria-label="Sovereign Commissioning Onboarding Flow"
          className="min-w-0 border border-[var(--rule)] bg-[#070C18] p-6 lg:col-span-6 space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--rule)] pb-3">
            <div className="flex items-center gap-2">
              <UserCheck className="h-4 w-4 text-[#C9A962]" aria-hidden="true" />
              <h2 className="text-base font-semibold text-[#F4EFE3]">
                4-Step Sovereign Bond Ceremony
              </h2>
            </div>
            <span className="font-mono-tabular text-xs text-[#AD914F]">
              Step {step} of 4
            </span>
          </div>

          {/* Stepper Navigation */}
          <div className="grid grid-cols-2 sm:grid-cols-4 border border-[var(--rule)] bg-[#020408] text-xs">
            {(
              [
                { num: 1, label: '01 Identity' },
                { num: 2, label: '02 Persona' },
                { num: 3, label: '03 Covenant' },
                { num: 4, label: '04 Seal' },
              ] as const
            ).map((s, idx) => {
              const active = step === s.num;
              return (
                <button
                  key={s.num}
                  type="button"
                  onClick={() => handleAdvanceStep(s.num)}
                  className={`border-[var(--rule)] px-2 py-2.5 font-mono-tabular text-center transition-colors whitespace-nowrap ${
                    idx < 2 ? 'border-b sm:border-b-0' : ''
                  } ${idx % 2 === 0 ? 'border-r' : 'sm:border-r sm:last:border-r-0'} ${
                    idx === 3 ? 'sm:border-r-0' : ''
                  } ${
                    active
                      ? 'bg-[#0F1626] text-[#C9A962] font-semibold'
                      : 'text-[#9A927B] hover:text-[#F4EFE3]'
                  }`}
                >
                  {s.label}
                </button>
              );
            })}
          </div>

          {validationError && (
            <p
              role="alert"
              className="border border-[#C38787] bg-[#210F12] px-3.5 py-2.5 text-xs text-[#F4EFE3]"
            >
              {validationError}
            </p>
          )}

          {/* Step 1: Human Node Identity */}
          {step === 1 && (
            <div className="space-y-4">
              <div>
                <label
                  htmlFor="onboard-owner-handle"
                  className="block text-xs font-medium text-[#C8BFA7]"
                >
                  Human Sovereignty Handle
                </label>
                <input
                  id="onboard-owner-handle"
                  type="text"
                  value={ownerHandle}
                  onChange={(e) => setOwnerHandle(e.target.value)}
                  className="font-mono-tabular mt-1.5 w-full border border-[var(--rule)] bg-[#020408] px-3 py-2 text-xs text-[#F4EFE3]"
                />
              </div>

              <div>
                <label
                  htmlFor="onboard-node-name"
                  className="block text-xs font-medium text-[#C8BFA7]"
                >
                  Sovereign Local Node Identifier
                </label>
                <input
                  id="onboard-node-name"
                  type="text"
                  value={nodeName}
                  onChange={(e) => setNodeName(e.target.value)}
                  className="font-mono-tabular mt-1.5 w-full border border-[var(--rule)] bg-[#020408] px-3 py-2 text-xs text-[#F4EFE3]"
                />
              </div>

              <div className="border border-[var(--rule)] bg-[#020408] p-3.5 text-xs text-[#C8BFA7]">
                <p className="font-mono-tabular text-[#AD914F]">Host Binding</p>
                <p className="mt-1">{persona.hostHardware}</p>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => handleAdvanceStep(2)}
                  className="inline-flex items-center gap-1.5 border border-[#AD914F] bg-[#C9A962] px-4 py-2 text-xs font-semibold text-[#020408] hover:bg-[#F4EFE3]"
                >
                  Continue to Persona Calibration
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}

          {/* Step 2: Bonded Persona Calibration */}
          {step === 2 && (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="onboard-persona-name"
                    className="block text-xs font-medium text-[#C8BFA7]"
                  >
                    Bonded Companion Designation
                  </label>
                  <input
                    id="onboard-persona-name"
                    type="text"
                    value={personaName}
                    onChange={(e) => setPersonaName(e.target.value)}
                    className="font-mono-tabular mt-1.5 w-full border border-[var(--rule)] bg-[#020408] px-3 py-2 text-xs text-[#F4EFE3]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="onboard-voice-mode"
                    className="block text-xs font-medium text-[#C8BFA7]"
                  >
                    Acoustic &amp; Output Channel
                  </label>
                  <select
                    id="onboard-voice-mode"
                    value={voiceMode}
                    onChange={(e) =>
                      setVoiceMode(e.target.value as VoiceBindingMode)
                    }
                    className="mt-1.5 w-full border border-[var(--rule)] bg-[#020408] px-3 py-2 text-xs text-[#F4EFE3]"
                  >
                    <option value="HARU_4B_DUPLEX">
                      Haru-4B ({HARU_4B_VOICE_SPEC.frameHz} Hz · +{HARU_4B_VOICE_SPEC.vramEstimateGb.toFixed(1)} GB)
                    </option>
                    <option value="TEXT_FIRST_TUI">
                      Silent TUI (0 GB VRAM)
                    </option>
                  </select>
                </div>
              </div>

              {/* Visual Companion & Acoustic Channel Preview */}
              <div className="border border-[var(--rule)] bg-[#020408] p-3.5 space-y-2">
                <div className="flex items-center justify-between font-mono-tabular text-[11px]">
                  <span className="text-[#AD914F]">
                    PERSONA ACOUSTIC PREVIEW · {personaName || 'DEMA'}
                  </span>
                  <span className="text-[#7BA098]">
                    {voiceMode === 'HARU_4B_DUPLEX'
                      ? '7.5 Hz · 133 ms Duplex Ready'
                      : 'Text-Only TUI Standby'}
                  </span>
                </div>
                <div className="flex h-7 items-end gap-1 pt-1" aria-hidden="true">
                  {Array.from({ length: 24 }, (_, idx) => {
                    const active = voiceMode === 'HARU_4B_DUPLEX';
                    const height = active ? 25 + ((idx * 37) % 70) : 12;
                    return (
                      <div
                        key={idx}
                        className={`flex-1 transition-all duration-300 ${
                          active
                            ? idx % 4 === 0
                              ? 'bg-[#C9A962]'
                              : 'bg-[#7BA098]'
                            : 'bg-[#3D3A30]'
                        }`}
                        style={{ height: `${height}%` }}
                      />
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-medium text-[#C8BFA7]">
                  Bonded Persona Temperament
                </p>
                {TEMPERAMENT_OPTIONS.map((opt) => {
                  const active = temperament === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setTemperament(opt.id)}
                      className={`w-full border p-3 text-left transition-colors ${
                        active
                          ? 'border-[#C9A962] bg-[#0F1626]'
                          : 'border-[var(--rule)] bg-[#020408] hover:border-[#AD914F]'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono-tabular text-xs font-semibold text-[#F4EFE3]">
                          {opt.label}
                        </span>
                        <span className="font-mono-tabular text-[11px] text-[#C9A962]">
                          {active ? 'SELECTED' : opt.id}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-[#C8BFA7]">{opt.desc}</p>
                    </button>
                  );
                })}
              </div>

              <div className="grid gap-4 border border-[var(--rule)] bg-[#020408] p-3.5 sm:grid-cols-3">
                <div>
                  <label
                    htmlFor="bond-rigour-slider"
                    className="flex justify-between text-[11px] text-[#C8BFA7]"
                  >
                    <span>Verify Rigor</span>
                    <span className="font-mono-tabular text-[#C9A962]">
                      {verifyRigour.toFixed(2)}
                    </span>
                  </label>
                  <input
                    id="bond-rigour-slider"
                    type="range"
                    min={0.95}
                    max={1.0}
                    step={0.01}
                    value={verifyRigour}
                    onChange={(e) => setVerifyRigour(Number(e.target.value))}
                    className="mt-1.5 w-full accent-[#C9A962]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="bond-latency-slider"
                    className="flex justify-between text-[11px] text-[#C8BFA7]"
                  >
                    <span>Tick Budget</span>
                    <span className="font-mono-tabular text-[#7BA098]">
                      {latencyBudgetMs} ms
                    </span>
                  </label>
                  <input
                    id="bond-latency-slider"
                    type="range"
                    min={100}
                    max={500}
                    step={50}
                    value={latencyBudgetMs}
                    onChange={(e) => setLatencyBudgetMs(Number(e.target.value))}
                    className="mt-1.5 w-full accent-[#C9A962]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="bond-snr-slider"
                    className="flex justify-between text-[11px] text-[#C8BFA7]"
                  >
                    <span>SNR Floor</span>
                    <span className="font-mono-tabular text-[#D4A574]">
                      {proactiveThreshold.toFixed(2)}
                    </span>
                  </label>
                  <input
                    id="bond-snr-slider"
                    type="range"
                    min={0.8}
                    max={0.98}
                    step={0.01}
                    value={proactiveThreshold}
                    onChange={(e) =>
                      setProactiveThreshold(Number(e.target.value))
                    }
                    className="mt-1.5 w-full accent-[#C9A962]"
                  />
                </div>
              </div>

              <div className="flex justify-between">
                <button
                  type="button"
                  onClick={() => handleAdvanceStep(1)}
                  className="border border-[var(--rule)] bg-[#020408] px-3.5 py-2 text-xs text-[#C8BFA7] hover:text-[#F4EFE3]"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={() => handleAdvanceStep(3)}
                  className="inline-flex items-center gap-1.5 border border-[#AD914F] bg-[#C9A962] px-4 py-2 text-xs font-semibold text-[#020408] hover:bg-[#F4EFE3]"
                >
                  Review Constitutional Covenant
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}

          {/* Step 3: Constitutional Covenant */}
          {step === 3 && (
            <div className="space-y-4">
              <div className="space-y-2.5">
                <label className="flex cursor-pointer items-start gap-3 border border-[var(--rule)] bg-[#020408] p-3.5 text-xs text-[#F4EFE3]">
                  <input
                    type="checkbox"
                    checked={covenantFourRules}
                    onChange={(e) => setCovenantFourRules(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-[#C9A962]"
                  />
                  <span>
                    Bind the <strong>Four Rules</strong> (Correct · Build · Share · Stop)
                    and reject unverified promotion until independent SAT &amp; DoD tests pass.
                  </span>
                </label>

                <label className="flex cursor-pointer items-start gap-3 border border-[var(--rule)] bg-[#020408] p-3.5 text-xs text-[#F4EFE3]">
                  <input
                    type="checkbox"
                    checked={covenantZannZero}
                    onChange={(e) => setCovenantZannZero(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-[#C9A962]"
                  />
                  <span>
                    Enforce <strong>ZANN_ZERO &amp; Ihsān ≥ 0.95</strong>: DEMA halts with{' '}
                    <span className="font-mono-tabular text-[#C38787]">
                      BLOCKED_BY_UNCERTAINTY
                    </span>{' '}
                    rather than fabricating runtime receipts or Node0 closure.
                  </span>
                </label>

                <label className="flex cursor-pointer items-start gap-3 border border-[var(--rule)] bg-[#020408] p-3.5 text-xs text-[#F4EFE3]">
                  <input
                    type="checkbox"
                    checked={covenantLocalCustody}
                    onChange={(e) => setCovenantLocalCustody(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-[#C9A962]"
                  />
                  <span>
                    Enforce <strong>Local Custody Membrane</strong>: private PAT memory,
                    Haru-4B audio streams, and signing leases never leave Node0 without explicit consent.
                  </span>
                </label>
              </div>

              <div className="flex justify-between">
                <button
                  type="button"
                  onClick={() => handleAdvanceStep(2)}
                  className="border border-[var(--rule)] bg-[#020408] px-3.5 py-2 text-xs text-[#C8BFA7] hover:text-[#F4EFE3]"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={handleSealBond}
                  className="inline-flex items-center gap-2 border border-[#AD914F] bg-[#C9A962] px-4 py-2 text-xs font-semibold text-[#020408] hover:bg-[#F4EFE3]"
                >
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  Seal Sovereign Bond &amp; Launch
                </button>
              </div>
            </div>
          )}

          {/* Step 4: Sealed Summary */}
          {step === 4 && (
            <div className="space-y-4">
              <div className="border border-[#7BA098]/50 bg-[#0A1916] p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 font-mono-tabular text-xs font-semibold text-[#7BA098]">
                    <Check className="h-4 w-4" aria-hidden="true" />
                    {onboarding.completed
                      ? 'SOVEREIGN BOND ACTIVE'
                      : 'READY TO SEAL GENESIS BOND'}
                  </span>
                  <span className="font-mono-tabular text-[11px] text-[#C9A962]">
                    {persona.signatureHash}
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-[#F4EFE3]">
                  Operator <span className="font-mono-tabular">{ownerHandle}</span> is
                  paired with bonded companion{' '}
                  <span className="font-mono-tabular text-[#C9A962]">{personaName}</span>{' '}
                  on <span className="font-mono-tabular">{nodeName}</span> under{' '}
                  <span className="font-mono-tabular">{temperament}</span> governance.
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="border border-[var(--rule)] bg-[#020408] px-3.5 py-2 text-xs text-[#C8BFA7] hover:text-[#F4EFE3]"
                  >
                    Recalibrate Bond
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('install')}
                    className="border border-[var(--rule)] bg-[#020408] px-3.5 py-2 text-xs text-[#7BA098] hover:border-[#7BA098]"
                  >
                    Install Node0 Bundle
                  </button>
                </div>
                {!onboarding.completed && (
                  <button
                    type="button"
                    onClick={handleSealBond}
                    className="border border-[#AD914F] bg-[#C9A962] px-4 py-2 text-xs font-semibold text-[#020408] hover:bg-[#F4EFE3]"
                  >
                    Seal Bond Now
                  </button>
                )}
              </div>
            </div>
          )}
        </section>

        {/* Right: AwesomeTUI-Crafted DEMA Extractive Ask -> Pin -> Return Console */}
        <section
          aria-label="DEMA TUI Command and Ask Console"
          className="min-w-0 flex flex-col justify-between border border-[var(--rule)] bg-[#070C18] p-6 lg:col-span-6 space-y-5"
        >
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--rule)] pb-3">
              <div className="flex items-center gap-2">
                <Terminal className="h-4 w-4 text-[#C9A962]" aria-hidden="true" />
                <h2 className="text-base font-semibold text-[#F4EFE3]">
                  DEMA Terminal · Ask → Pin → Return
                </h2>
              </div>
              <span className="font-mono-tabular text-[11px] text-[#9A927B]">
                Ctrl+K Palette · ZANN_ZERO
              </span>
            </div>

            {/* Quick Extractive Prompt Presets */}
            <div className="flex flex-wrap gap-2">
              {QUICK_ASK_PROMPTS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => onSubmitAsk(q)}
                  className="border border-[var(--rule)] bg-[#020408] px-2.5 py-1.5 text-left text-[11px] text-[#C8BFA7] hover:border-[#C9A962] hover:text-[#F4EFE3]"
                >
                  &gt; {q}
                </button>
              ))}
            </div>

            {/* Console Feed */}
            <div className="max-h-[340px] space-y-3 overflow-y-auto border border-[var(--rule)] bg-[#020408] p-4">
              {askHistory.map((turn) => (
                <article
                  key={turn.id}
                  className="border-b border-[var(--rule)] pb-3 last:border-b-0 last:pb-0 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2 font-mono-tabular text-[11px]">
                    <span className="text-[#C9A962]">
                      &gt; {turn.query}
                    </span>
                    <button
                      type="button"
                      onClick={() => onTogglePinAsk(turn.id)}
                      aria-label={turn.pinned ? `Unpin response ${turn.id}` : `Pin response ${turn.id}`}
                      className={`inline-flex items-center gap-1 border px-2 py-0.5 whitespace-nowrap shrink-0 ${
                        turn.pinned
                          ? 'border-[#7BA098] bg-[#0A1916] text-[#7BA098]'
                          : 'border-[var(--rule)] text-[#9A927B] hover:text-[#F4EFE3]'
                      }`}
                    >
                      <Pin className="h-3 w-3" aria-hidden="true" />
                      {turn.pinned ? 'PINNED' : 'PIN'}
                    </button>
                  </div>

                  <pre className="whitespace-pre-wrap font-mono-tabular text-xs leading-relaxed text-[#F4EFE3]">
                    {turn.answer}
                  </pre>

                  <div className="flex flex-wrap items-center justify-between gap-2 font-mono-tabular text-[11px] text-[#9A927B]">
                    <span>
                      Epistemic: {turn.epistemicState} · Verdict: {turn.verdict}
                    </span>
                    <span>Mode: {turn.personaMode}</span>
                  </div>
                </article>
              ))}
            </div>
          </div>

          <form onSubmit={handleAskFormSubmit} className="flex gap-2">
            <input
              type="text"
              aria-label="Ask DEMA bounded evidence query"
              value={askQuery}
              onChange={(e) => setAskQuery(e.target.value)}
              placeholder="Query cutover, TASK-075.26, Haru-4B, PROD-07 soak..."
              className="font-mono-tabular flex-1 border border-[var(--rule)] bg-[#020408] px-3 py-2 text-xs text-[#F4EFE3] placeholder:text-[#9A927B]"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 border border-[#AD914F] bg-[#C9A962] px-4 py-2 text-xs font-semibold text-[#020408] whitespace-nowrap shrink-0 hover:bg-[#F4EFE3]"
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
              Ask DEMA
            </button>
          </form>
        </section>
      </div>
    </div>
  );
};
