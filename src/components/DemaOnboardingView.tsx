import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronRight,
  Cpu,
  FolderArchive,
  GitMerge,
  Mic,
  MicOff,
  Pin,
  RefreshCw,
  Send,
  ShieldCheck,
  Terminal,
  UserCheck,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  commissionBondedPersona,
  validateOnboardingStep,
} from '../engine/demaLifecycle';
import type { PrivacyClass } from '../engine/canonicalCodec';
import { GALAXY_ZFOLD6_COMPANION } from '../engine/genesisCanon';
import { HARU_4B_VOICE_SPEC } from '../engine/hostSubstrate';
import {
  SOVEREIGN_MODEL_CATALOG,
  evaluateModelDeploymentFit,
  findModelProfile,
} from '../engine/modelRouter';
import { searchVaultChunks } from '../engine/memoryVault';
import { HOMEBASE_LIBRARY_CENSUS } from '../engine/raslLifecycle';
import type {
  AccmWorldModel,
  AskTurn,
  BondedPersona,
  NodeTask,
  OnboardingState,
  PersonaTemperament,
  ProviderStatusSnapshot,
  ReceiptEntry,
  SeasonMigrationResult,
  VaultDocument,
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
  vaultDocuments: VaultDocument[];
  selectedModelId: string;
  seasonMigration?: SeasonMigrationResult | null;
  serverHealthy: boolean | null;
  onSelectModelId: (modelId: string) => void;
  onCompleteOnboarding: (payload: {
    persona: BondedPersona;
    onboarding: OnboardingState;
    newReceipt: ReceiptEntry | null;
    nextModel: AccmWorldModel;
  }) => void;
  onSubmitAsk: (params: {
    query: string;
    modelId: string;
    remoteAnswerText?: string | null;
    piLoopPasses?: number;
  }) => void;
  onTogglePinAsk: (askId: string) => void;
  onMigrateSeasonRelease: () => void;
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
  'What is preventing me from continuing my research, and how should I proceed?',
  'What is the verified cutover and Node0 closure state right now?',
  'Check Haru-4B voice duplexer VRAM compatibility on RTX 4090',
];

export const DemaOnboardingView: React.FC<DemaOnboardingViewProps> = ({
  onboarding,
  persona,
  tasks,
  receipts,
  model,
  askHistory,
  vaultDocuments,
  selectedModelId,
  seasonMigration,
  serverHealthy,
  onSelectModelId,
  onCompleteOnboarding,
  onSubmitAsk,
  onTogglePinAsk,
  onMigrateSeasonRelease,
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
  const [companionDevice, setCompanionDevice] = useState(
    persona.companionDevice ??
      `${GALAXY_ZFOLD6_COMPANION.model} (Companion of Node0, NOT Node1)`
  );
  const [defaultPrivacyClass, setDefaultPrivacyClass] = useState<PrivacyClass>(
    persona.defaultPrivacyClass ?? 'PRIVATE_LOCAL'
  );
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
  const [usePiLoop, setUsePiLoop] = useState(true);
  const [voiceLang, setVoiceLang] = useState<'en-US' | 'ar-SA'>('en-US');
  const [isListening, setIsListening] = useState(false);
  const [speakingTurnId, setSpeakingTurnId] = useState<string | null>(null);
  const [synthesizing, setSynthesizing] = useState(false);
  const [synthError, setSynthError] = useState<{
    message: string;
    pullCommand?: string;
    pendingQuery: string;
  } | null>(null);
  const [providerStatus, setProviderStatus] =
    useState<ProviderStatusSnapshot | null>(null);
  const [checkingProviders, setCheckingProviders] = useState(false);
  const recognitionRef = useRef<{ stop: () => void } | null>(null);

  const selectedModel = findModelProfile(selectedModelId);
  const deploymentFit = evaluateModelDeploymentFit({
    modelId: selectedModel.id,
    enableHaru4bVoice: voiceMode === 'HARU_4B_DUPLEX',
  });

  const probeProviders = async () => {
    setCheckingProviders(true);
    try {
      const res = await fetch('/api/providers/status');
      if (res.ok) {
        const data = (await res.json()) as ProviderStatusSnapshot;
        setProviderStatus(data);
      }
    } catch {
      // Offline / static fallback
    } finally {
      setCheckingProviders(false);
    }
  };

  useEffect(() => {
    void probeProviders();
    return () => {
      recognitionRef.current?.stop();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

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
      companionDevice,
      defaultPrivacyClass,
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

  const executeQuery = async (rawQuery: string, forceColdFallback = false) => {
    const trimmed = rawQuery.trim();
    if (!trimmed) return;
    setSynthError(null);

    if (forceColdFallback || selectedModel.providerId === 'cold-extractive') {
      onSubmitAsk({
        query: trimmed,
        modelId: 'cold-extractive',
        remoteAnswerText: null,
        piLoopPasses: 1,
      });
      setAskQuery('');
      return;
    }

    setSynthesizing(true);
    try {
      const vaultMatches = searchVaultChunks(vaultDocuments, trimmed, 5);
      const res = await fetch('/api/mission/synthesize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: trimmed,
          modelId: selectedModel.id,
          usePiLoop: usePiLoop && selectedModel.supportsPiLoopAdapter,
          language: voiceLang.startsWith('ar') ? 'ar' : 'en',
          vaultChunks: vaultMatches.map((c) => ({
            filename: c.filename,
            lineStart: c.lineStart,
            lineEnd: c.lineEnd,
            text: c.text,
          })),
        }),
      });

      const payload = (await res.json()) as {
        ok?: boolean;
        detail?: string;
        pullCommand?: string;
        answerText?: string | null;
        piLoopPasses?: number;
      };

      if (!res.ok || !payload.ok) {
        setSynthError({
          message:
            payload.detail ||
            `${selectedModel.label} is not currently reachable or configured.`,
          pullCommand: payload.pullCommand,
          pendingQuery: trimmed,
        });
        return;
      }

      onSubmitAsk({
        query: trimmed,
        modelId: selectedModel.id,
        remoteAnswerText: payload.answerText ?? null,
        piLoopPasses: payload.piLoopPasses ?? 1,
      });
      setAskQuery('');
    } catch {
      setSynthError({
        message: 'Could not reach /api/mission/synthesize server endpoint.',
        pendingQuery: trimmed,
      });
    } finally {
      setSynthesizing(false);
    }
  };

  const handleAskFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void executeQuery(askQuery);
  };

  const handleToggleVoiceMic = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }
    const win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        maxAlternatives: number;
        onresult: ((ev: { results: { [k: number]: { [j: number]: { transcript: string } } } }) => void) | null;
        onerror: (() => void) | null;
        onend: (() => void) | null;
        start: () => void;
        stop: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        maxAlternatives: number;
        onresult: ((ev: { results: { [k: number]: { [j: number]: { transcript: string } } } }) => void) | null;
        onerror: (() => void) | null;
        onend: (() => void) | null;
        start: () => void;
        stop: () => void;
      };
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      setSynthError({
        message:
          'Browser live microphone dictation is unavailable here (use Chromium/Chrome desktop or type directly).',
        pendingQuery: askQuery,
      });
      return;
    }

    const rec = new SpeechRec();
    rec.lang = voiceLang;
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript ?? '';
      if (transcript) {
        setAskQuery((prev) => (prev ? `${prev} ${transcript}` : transcript));
      }
    };
    rec.onerror = () => setIsListening(false);
    rec.onend = () => setIsListening(false);
    recognitionRef.current = rec;
    setIsListening(true);
    rec.start();
  };

  const handleToggleSpeak = (turn: AskTurn) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (speakingTurnId === turn.id) {
      window.speechSynthesis.cancel();
      setSpeakingTurnId(null);
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(turn.answer.slice(0, 600));
    utterance.lang = voiceLang;
    utterance.onend = () => setSpeakingTurnId(null);
    utterance.onerror = () => setSpeakingTurnId(null);
    setSpeakingTurnId(turn.id);
    window.speechSynthesis.speak(utterance);
  };

  const isProviderReady = (modelId: string): { label: string; ready: boolean } => {
    const spec = findModelProfile(modelId);
    if (spec.providerId === 'cold-extractive') return { label: 'ALWAYS READY', ready: true };
    if (!providerStatus) return { label: 'CHECKING...', ready: false };
    if (spec.providerId === 'local-ollama') {
      return providerStatus.localOllamaReachable
        ? { label: 'OLLAMA LIVE', ready: true }
        : { label: 'LOCAL DAEMON', ready: false };
    }
    if (spec.providerId === 'local-llamacpp') {
      return providerStatus.localLlamaCppReachable
        ? { label: 'LLAMA.CPP LIVE', ready: true }
        : { label: 'LOCAL DAEMON', ready: false };
    }
    if (spec.providerId === 'gemini') {
      return providerStatus.geminiConfigured
        ? { label: 'SECRET READY', ready: true }
        : { label: 'SET GEMINI KEY', ready: false };
    }
    if (spec.providerId === 'openai') {
      return providerStatus.openaiConfigured
        ? { label: 'SECRET READY', ready: true }
        : { label: 'SET OPENAI KEY', ready: false };
    }
    if (spec.providerId === 'anthropic') {
      return providerStatus.anthropicConfigured
        ? { label: 'SECRET READY', ready: true }
        : { label: 'SET CLAUDE KEY', ready: false };
    }
    return providerStatus.openrouterConfigured
      ? { label: 'SECRET READY', ready: true }
      : { label: 'SET ROUTER KEY', ready: false };
  };

  const verifiedCount = tasks.filter((t) => t.status === 'VERIFIED').length;

  return (
    <div className="mx-auto max-w-[1280px] space-y-8 px-4 py-8 sm:px-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-[var(--rule)] pb-6 lg:flex-row lg:items-end">
        <div>
          <p className="font-mono-tabular text-xs text-[#AD914F]">
            Sovereign Commissioning · PAT-7 Scribe × Extractor · Lifecycle Readiness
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
            onClick={() => onNavigate('memory')}
            className="border border-[var(--rule)] bg-[#0F1626] px-4 py-2 text-xs font-medium text-[#7BA098] whitespace-nowrap shrink-0 hover:border-[#7BA098]"
          >
            Vault ({vaultDocuments.length} docs)
          </button>
          <button
            type="button"
            onClick={() => onNavigate('install')}
            className="border border-[var(--rule)] bg-[#0F1626] px-4 py-2 text-xs font-medium text-[#F4EFE3] whitespace-nowrap shrink-0 hover:border-[#C9A962]"
          >
            Install Models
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

      {/* Sovereign Local Model & Frontier API Router Studio */}
      <section
        aria-label="Sovereign Local and Frontier Model Studio"
        className="border border-[var(--rule)] bg-[#070C18] p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--rule)] pb-3">
          <div className="flex items-center gap-2">
            <Cpu className="h-4 w-4 text-[#C9A962]" aria-hidden="true" />
            <div>
              <h2 className="text-sm font-semibold text-[#F4EFE3]">
                Sovereign Model Router · Local Edge First + Multi-Provider Frontier
              </h2>
              <p className="text-[11px] text-[#9A927B]">
                Cold Constitution verifies Vault &amp; WAL facts · Chosen model only explains (cloud keys read strictly server-side from Settings &gt; Secrets)
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {selectedModel.supportsPiLoopAdapter && (
              <label className="inline-flex cursor-pointer items-center gap-2 border border-[#AD914F]/60 bg-[#020408] px-3 py-1.5 text-[11px] text-[#C9A962]">
                <input
                  type="checkbox"
                  checked={usePiLoop}
                  onChange={(e) => setUsePiLoop(e.target.checked)}
                  className="h-3.5 w-3.5 accent-[#C9A962]"
                />
                HF Pi-Loop 2-Pass Critique
              </label>
            )}
            <button
              type="button"
              onClick={() => void probeProviders()}
              disabled={checkingProviders}
              className="inline-flex items-center gap-1.5 border border-[var(--rule)] bg-[#020408] px-3 py-1.5 font-mono-tabular text-[11px] text-[#F4EFE3] hover:border-[#C9A962]"
            >
              <RefreshCw
                className={`h-3 w-3 ${checkingProviders ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              Probe Local &amp; Cloud Routes
            </button>
          </div>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {SOVEREIGN_MODEL_CATALOG.map((profile) => {
            const active = profile.id === selectedModel.id;
            const status = isProviderReady(profile.id);
            return (
              <button
                key={profile.id}
                type="button"
                onClick={() => {
                  onSelectModelId(profile.id);
                  setSynthError(null);
                }}
                aria-pressed={active}
                className={`flex flex-col justify-between border p-3 text-left transition-colors ${
                  active
                    ? 'border-[#C9A962] bg-[#0F1626]'
                    : 'border-[var(--rule)] bg-[#020408] hover:border-[#AD914F]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 font-mono-tabular text-[11px]">
                    <span className="text-[#AD914F]">
                      {profile.locality === 'LOCAL_EDGE'
                        ? 'LOCAL EDGE'
                        : profile.locality === 'FRONTIER_API'
                          ? 'FRONTIER API'
                          : 'COLD GATE'}
                    </span>
                    <span className={status.ready ? 'text-[#7BA098]' : 'text-[#D4A574]'}>
                      {status.label}
                    </span>
                  </div>
                  <p className="mt-1 text-xs font-semibold text-[#F4EFE3]">
                    {profile.label}
                  </p>
                </div>
                <p className="font-mono-tabular mt-2 text-[11px] text-[#9A927B]">
                  {profile.activeParamsSummary} · {profile.quantization}
                </p>
              </button>
            );
          })}
        </div>

        {/* Live RTX 4090 VRAM + 128 GB DDR5 Fit Advisory */}
        <div className="flex flex-col justify-between gap-3 border border-[var(--rule)] bg-[#020408] p-3.5 md:flex-row md:items-center">
          <div className="space-y-1 text-xs">
            <div className="flex flex-wrap items-center gap-2 font-mono-tabular">
              <span className="text-[#C9A962] font-semibold">
                {deploymentFit.deploymentMode}
              </span>
              <span className="text-[#7BA098]">
                RTX 4090: {deploymentFit.gpuVramUsedGb.toFixed(1)}/{deploymentFit.gpuVramCeilingGb.toFixed(1)} GB
              </span>
              {deploymentFit.hostRamOffloadGb > 0 && (
                <span className="text-[#D4A574]">
                  DDR5 Offload: +{deploymentFit.hostRamOffloadGb.toFixed(1)} GB
                </span>
              )}
              {deploymentFit.voiceVramGb > 0 && (
                <span className="text-[#C8BFA7]">
                  Haru-4B: +{deploymentFit.voiceVramGb.toFixed(1)} GB
                </span>
              )}
            </div>
            <p className="text-[11px] text-[#C8BFA7]">{deploymentFit.advisory}</p>
          </div>
          <code className="font-mono-tabular max-w-md truncate border border-[var(--rule)] bg-[#070C18] px-3 py-1.5 text-[11px] text-[#AD914F]">
            {selectedModel.pullCommand}
          </code>
        </div>
      </section>

      {/* 6-Beat Living Experience Strip (The Living Seed) */}
      <section aria-label="Six-Beat Sovereign Experience Flow" className="border border-[var(--rule)] bg-[#070C18] p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono-tabular text-[11px] text-[#AD914F]">
            THE LIVING SEED · Your work. A world of its own. (6-Beat Experience Contract)
          </span>
          <span className="font-mono-tabular text-[11px] text-[#9A927B]">
            Cold Constitution decides · Warm Model explains
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6 text-xs">
          {[
            { beat: '01 SPEAK', detail: 'Natural Query / Voice', active: askHistory.length > 0 },
            {
              beat: '02 UNDERSTAND',
              detail: 'Typed Objective Split',
              active: askHistory.some((t) => (t.objectiveDecomposition?.length ?? 0) > 1),
            },
            { beat: '03 PREVIEW', detail: 'Non-Writing K1–K3 Diff', active: true },
            {
              beat: '04 AUTHORIZE',
              detail: persona.bondStatus === 'BONDED' ? 'Custody Grant Active' : 'Awaiting Covenant',
              active: persona.bondStatus === 'BONDED',
            },
            { beat: '05 PULSE', detail: '7.5 Hz / 15 GB Thermal <90°C', active: model.iteration >= 0 },
            {
              beat: '06 OUTCOME',
              detail: `${receipts.length} Verified Receipts`,
              active: receipts.length > 0,
            },
          ].map((b) => (
            <div
              key={b.beat}
              className={`border px-3 py-2 ${
                b.active
                  ? 'border-[#7BA098]/50 bg-[#0A1916]'
                  : 'border-[var(--rule)] bg-[#020408]'
              }`}
            >
              <div className="font-mono-tabular text-[11px] font-semibold text-[#C9A962]">
                {b.beat}
              </div>
              <div className="mt-0.5 text-[11px] text-[#F4EFE3]">{b.detail}</div>
            </div>
          ))}
        </div>
      </section>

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
              ? 'Haru-4B · DESIGNED_NOT_LIVE (133 ms)'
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

              <div className="border border-[var(--rule)] bg-[#020408] p-3.5 text-xs text-[#C8BFA7] space-y-2.5">
                <div>
                  <p className="font-mono-tabular text-[#AD914F]">Primary Host Binding</p>
                  <p className="mt-0.5">{persona.hostHardware}</p>
                </div>
                <div className="grid gap-3 pt-1 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="onboard-companion"
                      className="block font-mono-tabular text-[11px] text-[#AD914F]"
                    >
                      Companion Device (Same Node0, NOT Node1)
                    </label>
                    <input
                      id="onboard-companion"
                      type="text"
                      value={companionDevice}
                      onChange={(e) => setCompanionDevice(e.target.value)}
                      className="font-mono-tabular mt-1 w-full border border-[var(--rule)] bg-[#070C18] px-2.5 py-1.5 text-xs text-[#F4EFE3]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="onboard-privacy"
                      className="block font-mono-tabular text-[11px] text-[#AD914F]"
                    >
                      Default Privacy Custody
                    </label>
                    <select
                      id="onboard-privacy"
                      value={defaultPrivacyClass}
                      onChange={(e) =>
                        setDefaultPrivacyClass(e.target.value as PrivacyClass)
                      }
                      className="font-mono-tabular mt-1 w-full border border-[var(--rule)] bg-[#070C18] px-2.5 py-1.5 text-xs text-[#F4EFE3]"
                    >
                      <option value="PRIVATE_LOCAL">PRIVATE_LOCAL (Host only)</option>
                      <option value="LOCAL_PROOF">LOCAL_PROOF (Consent gated)</option>
                    </select>
                  </div>
                </div>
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
                      ? 'DESIGNED_NOT_LIVE (7.5 Hz Profile)'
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
                  onClick={() => void executeQuery(q)}
                  className="border border-[var(--rule)] bg-[#020408] px-2.5 py-1.5 text-left text-[11px] text-[#C8BFA7] hover:border-[#C9A962] hover:text-[#F4EFE3]"
                >
                  &gt; {q}
                </button>
              ))}
            </div>

            {synthError && (
              <div
                role="alert"
                className="space-y-2 border border-[#C38787] bg-[#210F12] p-3 text-xs text-[#F4EFE3]"
              >
                <p>{synthError.message}</p>
                {synthError.pullCommand && (
                  <code className="block overflow-x-auto border border-[#C38787]/40 bg-[#020408] px-2.5 py-1.5 font-mono-tabular text-[11px] text-[#C9A962]">
                    {synthError.pullCommand}
                  </code>
                )}
                {synthError.pendingQuery && (
                  <button
                    type="button"
                    onClick={() => void executeQuery(synthError.pendingQuery, true)}
                    className="border border-[#AD914F] bg-[#C9A962] px-3 py-1.5 font-mono-tabular text-[11px] font-semibold text-[#020408] hover:bg-[#F4EFE3]"
                  >
                    Run Cold Extractive Constitution Instead
                  </button>
                )}
              </div>
            )}

            {/* Console Feed */}
            <div className="max-h-[340px] space-y-3 overflow-y-auto border border-[var(--rule)] bg-[#020408] p-4">
              {askHistory.map((turn) => (
                <article
                  key={turn.id}
                  className="border-b border-[var(--rule)] pb-3 last:border-b-0 last:pb-0 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 font-mono-tabular text-[11px]">
                    <span className="text-[#C9A962]">
                      &gt; {turn.query}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleToggleSpeak(turn)}
                        aria-label={speakingTurnId === turn.id ? 'Stop reading response' : 'Read response aloud'}
                        className="inline-flex items-center gap-1 border border-[var(--rule)] px-2 py-0.5 text-[#C8BFA7] hover:border-[#C9A962] hover:text-[#F4EFE3]"
                      >
                        {speakingTurnId === turn.id ? (
                          <VolumeX className="h-3 w-3 text-[#C9A962]" aria-hidden="true" />
                        ) : (
                          <Volume2 className="h-3 w-3" aria-hidden="true" />
                        )}
                        {speakingTurnId === turn.id ? 'STOP' : 'SPEAK'}
                      </button>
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
                  </div>

                  <pre className="whitespace-pre-wrap font-mono-tabular text-xs leading-relaxed text-[#F4EFE3]">
                    {turn.answer}
                  </pre>

                  {turn.objectiveDecomposition && turn.objectiveDecomposition.length > 0 && (
                    <div className="space-y-1.5 border border-[var(--rule)] bg-[#070C18] p-2.5 text-[11px]">
                      <div className="flex flex-wrap items-center justify-between gap-2 font-mono-tabular text-[#AD914F]">
                        <span>
                          COMPOUND COMPLETENESS:{' '}
                          {turn.objectiveDecomposition.filter((o) => o.status === 'ANSWERED').length}/
                          {turn.objectiveDecomposition.length} Objectives (
                          {Math.round((turn.completenessRatio ?? 1) * 100)}%)
                        </span>
                        <span className="text-[#9A927B]">
                          Cold Constitution: executedEffect=false
                        </span>
                      </div>
                      {turn.objectiveDecomposition.map((obj) => (
                        <div
                          key={obj.objectiveId}
                          className="flex flex-wrap items-baseline justify-between gap-2 font-mono-tabular text-[#D8D0BE]"
                        >
                          <span>
                            [{obj.intentType}] {obj.clause}
                          </span>
                          <span
                            className={
                              obj.status === 'ANSWERED' ? 'text-[#7BA098]' : 'text-[#C38787]'
                            }
                          >
                            {obj.status}
                            {obj.citationRef ? ` · ${obj.citationRef}` : ''}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 font-mono-tabular text-[11px] text-[#9A927B]">
                    <span>
                      Epistemic: {turn.epistemicState} · Verdict: {turn.verdict} · Citations: {turn.citations.length}
                    </span>
                    <div className="flex items-center gap-3">
                      {turn.stagedOutboxId && (
                        <button
                          type="button"
                          onClick={() => onNavigate('memory')}
                          className="text-[#C9A962] hover:underline"
                        >
                          Review in Staged Outbox →
                        </button>
                      )}
                      <span>Mode: {turn.personaMode}</span>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>

          <form onSubmit={handleAskFormSubmit} className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleToggleVoiceMic}
                  className={`inline-flex items-center gap-1.5 border px-2.5 py-1 font-mono-tabular ${
                    isListening
                      ? 'border-[#C38787] bg-[#210F12] text-[#F4EFE3]'
                      : 'border-[var(--rule)] bg-[#020408] text-[#C8BFA7] hover:border-[#C9A962]'
                  }`}
                >
                  {isListening ? (
                    <MicOff className="h-3 w-3 text-[#C38787]" aria-hidden="true" />
                  ) : (
                    <Mic className="h-3 w-3 text-[#C9A962]" aria-hidden="true" />
                  )}
                  {isListening ? 'Listening… Stop' : 'Voice Mic'}
                </button>
                <select
                  aria-label="Voice recognition and speech language"
                  value={voiceLang}
                  onChange={(e) => setVoiceLang(e.target.value as 'en-US' | 'ar-SA')}
                  className="border border-[var(--rule)] bg-[#020408] px-2 py-1 font-mono-tabular text-[11px] text-[#F4EFE3]"
                >
                  <option value="en-US">EN-US</option>
                  <option value="ar-SA">AR-SA</option>
                </select>
              </div>
              <span className="font-mono-tabular text-[#9A927B]">
                Active: {selectedModel.runtimeModelTag} · Vault: {vaultDocuments.length} docs
              </span>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                aria-label="Ask DEMA bounded evidence query"
                value={askQuery}
                onChange={(e) => setAskQuery(e.target.value)}
                placeholder="Query your Vault files, Gemma 4, Qwen Pi-Loop, blockers, or next actions..."
                className="font-mono-tabular flex-1 border border-[var(--rule)] bg-[#020408] px-3 py-2 text-xs text-[#F4EFE3] placeholder:text-[#9A927B]"
              />
              <button
                type="submit"
                disabled={synthesizing}
                className="inline-flex items-center gap-1.5 border border-[#AD914F] bg-[#C9A962] px-4 py-2 text-xs font-semibold text-[#020408] whitespace-nowrap shrink-0 hover:bg-[#F4EFE3] disabled:opacity-60"
              >
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
                {synthesizing ? 'Synthesizing…' : 'Ask DEMA'}
              </button>
            </div>
          </form>
        </section>
      </div>

      {/* A³RE Release Upgrade Rule + HomeBase Neutral Library Census */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* A³RE Knowledge vs Authority Continuity */}
        <section
          aria-label="A3RE Release Upgrade and Consent Revalidation"
          className="min-w-0 border border-[var(--rule)] bg-[#070C18] p-6 lg:col-span-5 space-y-4"
        >
          <div className="flex items-center justify-between border-b border-[var(--rule)] pb-3">
            <div className="flex items-center gap-2">
              <GitMerge className="h-4 w-4 text-[#C9A962]" aria-hidden="true" />
              <h2 className="text-base font-semibold text-[#F4EFE3]">
                A³RE Cutover Continuity Guard
              </h2>
            </div>
            <span className="font-mono-tabular text-[11px] text-[#AD914F]">
              60a8bd8f → 8f619f7e
            </span>
          </div>

          <p className="text-xs leading-relaxed text-[#C8BFA7]">
            <strong className="text-[#F4EFE3]">Knowledge continuity ≠ Authority continuity:</strong>{' '}
            Upgrading your Node0 release preserves Season Ask history and pinned citations intact while stripping prior execution consent until you re-sign the covenant.
          </p>

          <button
            type="button"
            onClick={onMigrateSeasonRelease}
            className="w-full border border-[#AD914F] bg-[#0F1626] px-4 py-2.5 font-mono-tabular text-xs font-semibold text-[#C9A962] hover:bg-[#162036]"
          >
            Simulate A³RE Release Cutover (Preserve Knowledge · Revoke Stale Lease)
          </button>

          {seasonMigration ? (
            <div className="border border-[#7BA098]/50 bg-[#0A1916] p-3.5 text-xs space-y-1.5">
              <div className="font-mono-tabular font-semibold text-[#7BA098]">
                A³RE MIGRATION LOGGED · {seasonMigration.fromCommit} → {seasonMigration.toCommit}
              </div>
              <div className="font-mono-tabular text-[11px] text-[#F4EFE3]">
                Preserved Asks: {seasonMigration.preservedAskCount} ({seasonMigration.preservedPinnedCount} pinned) · consentInherited={String(seasonMigration.consentInherited)} · revokedGrants={seasonMigration.revokedGrantCount}
              </div>
              <p className="text-[11px] text-[#C8BFA7]">{seasonMigration.summary}</p>
            </div>
          ) : (
            <div className="border border-[var(--rule)] bg-[#020408] p-3.5 font-mono-tabular text-[11px] text-[#9A927B]">
              No release upgrade executed in current session. Trigger simulation above to verify zero consent carryover.
            </div>
          )}
        </section>

        {/* HomeBase Neutral Library Census (74,019 files · 67.6 GB) */}
        <section
          aria-label="HomeBase Neutral Library Census"
          className="min-w-0 border border-[var(--rule)] bg-[#070C18] p-6 lg:col-span-7 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--rule)] pb-3">
            <div className="flex items-center gap-2">
              <FolderArchive className="h-4 w-4 text-[#C9A962]" aria-hidden="true" />
              <h2 className="text-base font-semibold text-[#F4EFE3]">
                HomeBase Neutral Library Census ({HOMEBASE_LIBRARY_CENSUS.totalFiles.toLocaleString()} files · {HOMEBASE_LIBRARY_CENSUS.totalSizeGb} GB)
              </h2>
            </div>
            <span className="font-mono-tabular text-[11px] text-[#7BA098]">
              Observe Before Interpreting
            </span>
          </div>

          <p className="text-xs text-[#C8BFA7]">{HOMEBASE_LIBRARY_CENSUS.policyRule}</p>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--rule)] font-mono-tabular text-[11px] text-[#9A927B]">
                  <th className="py-2 pr-3">Shelf</th>
                  <th className="py-2 pr-3">Role</th>
                  <th className="py-2 pr-3 text-right">Files</th>
                  <th className="py-2 pr-3 text-right">Volume</th>
                  <th className="py-2 pr-3">Timestamp</th>
                  <th className="py-2 text-right">Survivor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--rule)]">
                {HOMEBASE_LIBRARY_CENSUS.shelves.map((shelf) => (
                  <tr key={shelf.id}>
                    <td className="py-2 pr-3 font-mono-tabular font-medium text-[#F4EFE3]">
                      {shelf.shelfName}
                    </td>
                    <td className="py-2 pr-3 text-[#C8BFA7]">{shelf.structuralRole}</td>
                    <td className="py-2 pr-3 text-right font-mono-tabular text-[#F4EFE3]">
                      {shelf.fileCount.toLocaleString()}
                    </td>
                    <td className="py-2 pr-3 text-right font-mono-tabular text-[#C9A962]">
                      {shelf.sizeGb.toFixed(1)} GB
                    </td>
                    <td className="py-2 pr-3 font-mono-tabular text-[#9A927B]">
                      {shelf.timestampProvenance}
                    </td>
                    <td className="py-2 text-right font-mono-tabular">
                      <span
                        className={
                          shelf.uniqueSurvivorProtected ? 'text-[#7BA098]' : 'text-[#9A927B]'
                        }
                      >
                        {shelf.uniqueSurvivorProtected ? 'PROTECTED' : 'STAGED'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
};
