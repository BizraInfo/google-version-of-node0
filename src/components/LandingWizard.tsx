import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Cpu,
  FileText,
  Lock,
  RotateCcw,
  ShieldCheck,
  Terminal,
} from 'lucide-react';
import {
  SOVEREIGN_WIZARD_PRESETS,
  runThirtySecondWizardLaunch,
  type LivingLocale,
  type SovereignWizardPreset,
  type ThirtySecondWizardLaunchResult,
} from '../engine/bizraCanonInfo';
import {
  SOVEREIGN_MODEL_CATALOG,
  buildModelfileSnippet,
  evaluateModelDeploymentFit,
  evaluateSubscriptionQuota,
} from '../engine/modelRouter';
import type {
  BondedPersona,
  FateEvaluationInput,
  ModelProfileSpec,
  NodeTask,
  OutboxAction,
  ProviderStatusSnapshot,
  ReceiptEntry,
  SubscriptionUsageRecord,
} from '../types/bizra';
import type { AppView } from './TopBar';

interface LandingWizardProps {
  locale: LivingLocale;
  heading: string;
  subheading: string;
  persona: BondedPersona;
  tasks: NodeTask[];
  receipts: ReceiptEntry[];
  gateInput: FateEvaluationInput;
  selectedModelId: string;
  customModels?: ModelProfileSpec[];
  subscriptionUsage?: Record<string, SubscriptionUsageRecord>;
  outboxActions: OutboxAction[];
  requestedPresetId?: SovereignWizardPreset['id'] | null;
  sectionRef?: React.RefObject<HTMLElement | null>;
  onSelectModelId: (modelId: string) => void;
  onCommitWizardLaunch: (
    result: ThirtySecondWizardLaunchResult & { usageRecord?: SubscriptionUsageRecord }
  ) => void;
  onAuthorizeOutbox: (actionId: string) => void;
  onRollbackOutbox: (actionId: string) => void;
  onNavigate: (view: AppView) => void;
}

const WIZARD_FEATURED_MODEL_IDS = [
  'gemma4-12b-local',
  'qwen38-27b-piloop',
  'qwen4-35b-a3b-moe',
  'gemini-4-hydrogen',
  'cold-extractive',
];

export const LandingWizard: React.FC<LandingWizardProps> = ({
  locale,
  heading,
  subheading,
  persona,
  tasks,
  receipts,
  gateInput,
  selectedModelId,
  customModels = [],
  subscriptionUsage = {},
  outboxActions,
  requestedPresetId,
  sectionRef,
  onSelectModelId,
  onCommitWizardLaunch,
  onAuthorizeOutbox,
  onRollbackOutbox,
  onNavigate,
}) => {
  const isAr = locale === 'ar';

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [presetId, setPresetId] =
    useState<SovereignWizardPreset['id']>('contract-audit');
  const [ownerName, setOwnerName] = useState(persona.ownerHandle);
  const [nodeName, setNodeName] = useState(persona.nodeName);
  const [filename, setFilename] = useState(SOVEREIGN_WIZARD_PRESETS[0].filename);
  const [note1, setNote1] = useState(SOVEREIGN_WIZARD_PRESETS[0].note1);
  const [note2, setNote2] = useState(SOVEREIGN_WIZARD_PRESETS[0].note2);
  const [query, setQuery] = useState(SOVEREIGN_WIZARD_PRESETS[0].query);
  const [enableHaruVoice, setEnableHaruVoice] = useState(true);
  const [showModelfile, setShowModelfile] = useState(false);

  const [running, setRunning] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [providerStatus, setProviderStatus] =
    useState<ProviderStatusSnapshot | null>(null);
  const [fallbackNotice, setFallbackNotice] = useState<string | null>(null);
  const [lastResult, setLastResult] =
    useState<ThirtySecondWizardLaunchResult | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/providers/status')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: ProviderStatusSnapshot | null) => {
        if (active && data) setProviderStatus(data);
      })
      .catch(() => {
        // Offline / static fallback
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!requestedPresetId) return;
    const match = SOVEREIGN_WIZARD_PRESETS.find((p) => p.id === requestedPresetId);
    if (match) {
      setPresetId(match.id);
      setFilename(match.filename);
      setNote1(match.note1);
      setNote2(match.note2);
      setQuery(match.query);
      onSelectModelId(match.recommendedModelId);
      setValidationError(null);
      setFallbackNotice(null);
      setStep(1);
    }
  }, [requestedPresetId, onSelectModelId]);

  const activeModels = useMemo(
    () => [
      ...customModels,
      ...SOVEREIGN_MODEL_CATALOG.filter((m) =>
        WIZARD_FEATURED_MODEL_IDS.includes(m.id)
      ),
    ],
    [customModels]
  );

  const selectedModel =
    activeModels.find((m) => m.id === selectedModelId) ?? activeModels[0];

  const deploymentFit = useMemo(
    () =>
      evaluateModelDeploymentFit({
        modelId: selectedModel.id,
        enableHaru4bVoice: enableHaruVoice,
        customModels,
      }),
    [selectedModel.id, enableHaruVoice, customModels]
  );

  const liveStagedAction = useMemo(() => {
    if (!lastResult) return null;
    return (
      outboxActions.find((a) => a.id === lastResult.stagedAction.id) ??
      lastResult.stagedAction
    );
  }, [lastResult, outboxActions]);

  const handleSelectPreset = (preset: SovereignWizardPreset) => {
    setPresetId(preset.id);
    setFilename(preset.filename);
    setNote1(preset.note1);
    setNote2(preset.note2);
    setQuery(preset.query);
    onSelectModelId(preset.recommendedModelId);
    setValidationError(null);
  };

  const getReadinessBadge = (model: ModelProfileSpec): { label: string; ready: boolean } => {
    if (model.providerId === 'cold-extractive' || model.connectionMode === 'COLD_CONSTITUTION') {
      return { label: 'ALWAYS READY', ready: true };
    }
    if (!providerStatus) return { label: 'CHECKING...', ready: false };
    if (model.connectionMode === 'APP_SUBSCRIPTION_CLI') {
      const cliKey =
        model.cliBinaryName ??
        (model.providerId === 'anthropic'
          ? 'claude'
          : model.providerId === 'gemini'
            ? 'gemini'
            : 'codex');
      return providerStatus.cliBridges?.[cliKey]?.installed
        ? { label: 'CLI READY', ready: true }
        : { label: 'SETUP CLI', ready: false };
    }
    if (model.connectionMode === 'APP_LOOPBACK_BRIDGE') {
      return providerStatus.loopbackBridgeReachable?.[model.id]
        ? { label: 'BRIDGE LIVE', ready: true }
        : { label: 'BRIDGE OFFLINE', ready: false };
    }
    if (model.connectionMode === 'OAUTH_ACCOUNT' || model.providerId === 'openrouter') {
      if (providerStatus.openrouterOAuthConnected) {
        return { label: 'OAUTH LINKED', ready: true };
      }
      return providerStatus.openrouterConfigured
        ? { label: 'SECRET READY', ready: true }
        : { label: 'CONNECT OAUTH', ready: false };
    }
    if (model.providerId === 'gemini') {
      return providerStatus.geminiConfigured
        ? { label: 'CLOUD KEY READY', ready: true }
        : { label: 'SET GEMINI KEY', ready: false };
    }
    if (model.providerId === 'openai') {
      return providerStatus.openaiConfigured
        ? { label: 'CLOUD KEY READY', ready: true }
        : { label: 'SET OPENAI KEY', ready: false };
    }
    if (model.providerId === 'anthropic') {
      return providerStatus.anthropicConfigured
        ? { label: 'CLOUD KEY READY', ready: true }
        : { label: 'SET CLAUDE KEY', ready: false };
    }
    if (model.providerId === 'local-llamacpp') {
      return providerStatus.localLlamaCppReachable
        ? { label: 'LLAMA.CPP LIVE', ready: true }
        : { label: 'LOCAL DAEMON', ready: false };
    }
    return providerStatus.localOllamaReachable
      ? { label: 'OLLAMA LIVE', ready: true }
      : { label: 'LOCAL DAEMON', ready: false };
  };

  const handleLaunchWizard = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!ownerName.trim()) {
      setValidationError(
        isAr
          ? 'أدخل اسمك أو معرّف مساحة العمل أولًا.'
          : 'Enter your name or workspace handle first.'
      );
      setStep(1);
      return;
    }
    if (!note1.trim() && !note2.trim()) {
      setValidationError(
        isAr
          ? 'اكتب ملاحظة واحدة على الأقل أو اختر مثالًا جاهزًا.'
          : 'Enter at least one note or choose a ready scenario above.'
      );
      setStep(1);
      return;
    }

    setValidationError(null);
    setFallbackNotice(null);
    setRunning(true);

    let remoteAnswerText: string | null = null;
    let piLoopPasses: number | undefined;
    let latencyMs: number | undefined;
    let usageRecord: SubscriptionUsageRecord | undefined;

    if (selectedModel.locality !== 'COLD_CONSTITUTION') {
      const readiness = getReadinessBadge(selectedModel);
      if (providerStatus && !readiness.ready) {
        setFallbackNotice(
          isAr
            ? `تم التنفيذ فورًا عبر محرّك الدستور البارد الموثّق بالسطر لأن (${selectedModel.label}) غير نشط على هذا الخادم حاليًا.`
            : `${selectedModel.label} is not currently linked/running (${readiness.label})—executed deterministic Cold Extractive synthesis locally with SHA-256 line citations.`
        );
      } else {
        try {
          const res = await fetch('/api/mission/synthesize', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'X-Requested-With': 'bizra-node0-client',
            },
            body: JSON.stringify({
              modelId: selectedModel.id,
              customProfile: selectedModel.isCustom ? selectedModel : undefined,
              query: query.trim(),
              usePiLoop:
                selectedModel.supportsPiLoopAdapter ||
                selectedModel.locality === 'FRONTIER_API' ||
                selectedModel.providerId === 'local-llamacpp',
              language: isAr ? 'ar' : 'en',
              vaultChunks: [
                {
                  filename: filename.trim() || 'wizard-note.md',
                  lineStart: 1,
                  lineEnd: 6,
                  docHash: 'sha256:wizard-live-input',
                  text: `${note1.trim()}\n${note2.trim()}`,
                },
              ],
            }),
          });
          const data = (await res.json()) as {
            ok?: boolean;
            detail?: string;
            answerText?: string;
            piLoopPasses?: number;
            latencyMs?: number;
            usageRecord?: SubscriptionUsageRecord;
          };
          if (res.ok && data.ok && data.answerText) {
            remoteAnswerText = data.answerText;
            piLoopPasses = data.piLoopPasses;
            latencyMs = data.latencyMs;
            usageRecord = data.usageRecord;
          } else {
            setFallbackNotice(
              isAr
                ? 'تم التبديل بسلاسة إلى محرّك الدستور البارد الموثّق بالسطر لأن الخادم المحلي/السحابي غير متاح حاليًا.'
                : `${selectedModel.label} unavailable—used Cold Extractive grounded synthesis (${data.detail || 'route inactive'}).`
            );
          }
        } catch {
          setFallbackNotice(
            isAr
              ? 'تم التبديل بسلاسة إلى التحقق المحلّي الدقيق دون اتصال.'
              : 'External model endpoint unreachable—used Cold Extractive deterministic synthesis locally.'
          );
        }
      }
    }

    const launched = runThirtySecondWizardLaunch({
      ownerName,
      nodeName,
      filename,
      note1,
      note2,
      query,
      modelId: selectedModel.id,
      customProfile: selectedModel.isCustom ? selectedModel : undefined,
      enableHaru4bVoice: enableHaruVoice,
      remoteAnswerText,
      piLoopPasses,
      latencyMs,
      persona,
      tasks,
      receipts,
      gateInput,
      timestamp: new Date().toISOString(),
    });

    setLastResult(launched);
    onCommitWizardLaunch({ ...launched, usageRecord });
    setStep(3);
    setRunning(false);
  };

  return (
    <section
      ref={sectionRef}
      id="sovereign-wizard"
      aria-label="30-Second Sovereign Setup Wizard"
      dir={isAr ? 'rtl' : 'ltr'}
      className="border border-[#C9A962]/45 bg-[#070C18] p-6 sm:p-8 space-y-6"
    >
      {/* Header + 3-Step Switcher */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--rule)] pb-5">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-medium tracking-wider text-[#C9A962]">
            {isAr ? 'معالج التشغيل المباشر · 30 ثانية' : 'INTERACTIVE 30-SECOND WIZARD · REAL WORKSPACE ACTION'}
          </p>
          <h2 className="font-display text-3xl font-semibold text-[#F4EFE3] sm:text-4xl [text-wrap:balance]">
            {heading}
          </h2>
          <p className="text-sm leading-relaxed text-[#C8BFA7]">{subheading}</p>
        </div>

        {/* Step Indicator Controls */}
        <div
          role="tablist"
          aria-label="Wizard steps"
          className="flex flex-wrap items-center gap-1 border border-[var(--rule)] bg-[#020408] p-1 text-xs"
        >
          {[
            { n: 1 as const, label: isAr ? '1. المهام والملف' : '1. Task & Notes' },
            { n: 2 as const, label: isAr ? '2. المحرّك المحلي' : '2. Pick Engine' },
            { n: 3 as const, label: isAr ? '3. المعاينة والتراجع' : '3. Stage & Undo' },
          ].map((item) => (
            <button
              key={item.n}
              type="button"
              role="tab"
              aria-selected={step === item.n}
              onClick={() => setStep(item.n)}
              className={`px-3 py-1.5 font-medium whitespace-nowrap shrink-0 transition-colors ${
                step === item.n
                  ? 'bg-[#C9A962] text-[#020408]'
                  : 'text-[#C8BFA7] hover:text-[#F4EFE3]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {validationError && (
        <div
          role="alert"
          className="border border-[#C38787] bg-[#210F12] px-4 py-3 text-xs text-[#F4EFE3]"
        >
          {validationError}
        </div>
      )}

      {/* STEP 1: TASK, PRESETS & PRIVATE NOTES */}
      {step === 1 && (
        <div className="space-y-5">
          <div className="space-y-2">
            <span className="block text-xs font-medium text-[#9A927B]">
              {isAr
                ? 'اختر موقفًا واقعيًا جاهزًا أو عدّل الملاحظات بحرية:'
                : 'Choose a real-world scenario preset (or replace with your own notes):'}
            </span>
            <div className="grid gap-3 md:grid-cols-3">
              {SOVEREIGN_WIZARD_PRESETS.map((preset) => {
                const active = preset.id === presetId;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleSelectPreset(preset)}
                    className={`border p-4 text-left transition-colors ${
                      active
                        ? 'border-[#C9A962] bg-[#0F1626]'
                        : 'border-[var(--rule)] bg-[#020408] hover:border-[#C9A962]/50'
                    }`}
                  >
                    <div className="text-sm font-semibold text-[#F4EFE3]">
                      {isAr ? preset.arLabel : preset.label}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[#9A927B]">
                      {preset.summary}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <label className="block space-y-1.5">
              <span className="block text-xs text-[#9A927B]">
                {isAr ? 'اسمك / بريدك التعريفي' : 'Your Name or Handle'}
              </span>
              <input
                type="text"
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                placeholder="e.g. m.beshr@bizra.info"
                className="w-full border border-[var(--rule)] bg-[#020408] px-3 py-2 text-sm text-[#F4EFE3]"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="block text-xs text-[#9A927B]">
                {isAr ? 'اسم عقدتك المحلية' : 'Local Node Name'}
              </span>
              <input
                type="text"
                value={nodeName}
                onChange={(e) => setNodeName(e.target.value)}
                placeholder="Bizra-Node0"
                className="w-full border border-[var(--rule)] bg-[#020408] px-3 py-2 text-sm text-[#F4EFE3]"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="block text-xs text-[#9A927B]">
                {isAr ? 'اسم الملف في الخزنة' : 'Vault Document Name'}
              </span>
              <input
                type="text"
                value={filename}
                onChange={(e) => setFilename(e.target.value)}
                placeholder="private-notes.md"
                className="w-full border border-[var(--rule)] bg-[#020408] px-3 py-2 font-mono-tabular text-xs text-[#F4EFE3]"
              />
            </label>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <label className="block space-y-1.5">
              <span className="block text-xs text-[#9A927B]">
                {isAr ? 'الملاحظة الأولى (الحقائق أو العقد)' : 'Fact or Document Excerpt'}
              </span>
              <textarea
                rows={3}
                value={note1}
                onChange={(e) => setNote1(e.target.value)}
                className="w-full border border-[var(--rule)] bg-[#020408] px-3.5 py-2.5 text-sm text-[#F4EFE3]"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="block text-xs text-[#9A927B]">
                {isAr ? 'الملاحظة الثانية (قاعدتك أو حدّ الأمان)' : 'Your Policy or Safety Boundary'}
              </span>
              <textarea
                rows={3}
                value={note2}
                onChange={(e) => setNote2(e.target.value)}
                className="w-full border border-[var(--rule)] bg-[#020408] px-3.5 py-2.5 text-sm text-[#F4EFE3]"
              />
            </label>
          </div>

          <label className="block space-y-1.5">
            <span className="block text-xs text-[#9A927B]">
              {isAr ? 'ما السؤال أو الإجراء المطلوب؟' : 'Question to Verify & Stage'}
            </span>
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full border border-[var(--rule)] bg-[#020408] px-3.5 py-2.5 text-sm text-[#F4EFE3]"
            />
          </label>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--rule)] pt-4">
            <span className="inline-flex items-center gap-1.5 text-xs text-[#7BA098]">
              <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {isAr
                ? 'تُفهرَس هذه الملاحظات محليًا ببصمة SHA-256 داخل متصفحك وقرصك.'
                : 'Indexed locally by SHA-256 inside your Memory Vault—zero silent cloud uploads.'}
            </span>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="border border-[var(--rule)] bg-[#020408] px-4 py-2.5 text-xs font-medium text-[#F4EFE3] whitespace-nowrap hover:border-[#C9A962]"
              >
                {isAr ? 'التالي: اختيار المحرّك' : 'Next: Pick AI Engine'}
              </button>

              <button
                type="button"
                onClick={() => handleLaunchWizard()}
                disabled={running}
                className="inline-flex items-center gap-2 border border-[#AD914F] bg-[#C9A962] px-5 py-2.5 text-xs font-semibold text-[#020408] whitespace-nowrap hover:bg-[#F4EFE3] disabled:opacity-60"
              >
                <span>
                  {running
                    ? isAr
                      ? 'جارٍ التنفيذ...'
                      : 'Running Wizard...'
                    : isAr
                      ? 'نفّذ الآن ←'
                      : 'Run 30-Sec Wizard Now'}
                </span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STEP 2: LOCAL RTX GPU + PI-LOOP + OPTIONAL FRONTIER ROUTER */}
      {step === 2 && (
        <div className="space-y-5">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {activeModels.map((model) => {
              const active = model.id === selectedModel.id;
              const isLocal = model.locality === 'LOCAL_EDGE';
              const isCold = model.locality === 'COLD_CONSTITUTION';
              const badge = getReadinessBadge(model);
              const quota = evaluateSubscriptionQuota({
                model,
                usageMap: subscriptionUsage,
              });
              const modeLabel =
                model.connectionMode === 'APP_SUBSCRIPTION_CLI'
                  ? 'SUBSCRIPTION CLI'
                  : model.connectionMode === 'APP_LOOPBACK_BRIDGE'
                    ? 'LOOPBACK BRIDGE'
                    : model.connectionMode === 'OAUTH_ACCOUNT'
                      ? 'OAUTH ACCOUNT'
                      : isLocal
                        ? 'LOCAL HARDWARE'
                        : isCold
                          ? 'ZERO-MODEL EXACT'
                          : 'SERVER PROXY API';
              return (
                <button
                  key={model.id}
                  type="button"
                  onClick={() => onSelectModelId(model.id)}
                  className={`flex flex-col justify-between border p-4 text-left transition-colors ${
                    active
                      ? 'border-[#C9A962] bg-[#0F1626]'
                      : 'border-[var(--rule)] bg-[#020408] hover:border-[#C9A962]/50'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-[11px] font-mono-tabular">
                      <span
                        className={
                          isLocal || isCold ? 'text-[#7BA098]' : 'text-[#C9A962]'
                        }
                      >
                        {modeLabel}
                      </span>
                      <span className={badge.ready ? 'text-[#7BA098]' : 'text-[#D4A574]'}>
                        {badge.label}
                      </span>
                    </div>
                    <h3 className="mt-1.5 text-sm font-semibold text-[#F4EFE3]">
                      {model.label}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#9A927B]">
                      {model.architectureNote}
                    </p>
                  </div>

                  <p className="mt-3 border-t border-[var(--rule)] pt-2 font-mono-tabular text-[11px] text-[#C8BFA7]">
                    {model.supportsPiLoopAdapter
                      ? `${model.activeParamsSummary} · Pi-Loop Adapter`
                      : `${model.activeParamsSummary} · ${model.quantization}`}
                    {quota.cap !== null ? ` · ${quota.usedToday}/${quota.cap}` : ''}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Hardware Fit & Voice Co-Residency Box */}
          <div className="grid gap-4 lg:grid-cols-12">
            <div className="border border-[var(--rule)] bg-[#020408] p-4 lg:col-span-8 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 font-medium text-[#C9A962]">
                  <Cpu className="h-3.5 w-3.5" aria-hidden="true" />
                  RTX 4090 (15.0 GB Cap) + 128 GB DDR5 Placement Check
                </span>
                <span className="font-mono-tabular text-[#7BA098]">
                  {deploymentFit.deploymentMode}
                </span>
              </div>
              <p className="text-xs leading-relaxed text-[#C8BFA7]">
                {deploymentFit.advisory}
              </p>
              {providerStatus?.hostTelemetry && (
                <p className="font-mono-tabular text-[11px] text-[#7BA098]">
                  Live Host: {providerStatus.hostTelemetry.cpuCores} CPU ·{' '}
                  {providerStatus.hostTelemetry.freeRamGb.toFixed(1)}/
                  {providerStatus.hostTelemetry.totalRamGb.toFixed(1)} GB RAM free ·{' '}
                  {providerStatus.hostTelemetry.gpuName
                    ? providerStatus.hostTelemetry.gpuName
                    : `${providerStatus.hostTelemetry.cpuModel} (${providerStatus.hostTelemetry.source})`}
                </p>
              )}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <label className="inline-flex items-center gap-2 text-xs text-[#F4EFE3] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={enableHaruVoice}
                    onChange={(e) => setEnableHaruVoice(e.target.checked)}
                    className="h-4 w-4 accent-[#C9A962]"
                  />
                  <span>
                    Co-reside Haru-4B Voice Budget (+3.2 GB VRAM planned profile)
                  </span>
                </label>

                <div className="flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={() => onNavigate('dema')}
                    className="font-mono-tabular text-[11px] font-semibold text-[#7BA098] underline underline-offset-4 hover:text-[#F4EFE3]"
                  >
                    {isAr
                      ? 'ربط اشتراك أو موديل متقدّم ←'
                      : 'Add Subscription / Frontier Model →'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowModelfile((prev) => !prev)}
                    className="inline-flex items-center gap-1 font-mono-tabular text-[11px] text-[#C9A962] underline underline-offset-4"
                  >
                    <Terminal className="h-3 w-3" aria-hidden="true" />
                    {showModelfile ? 'Hide Modelfile / CLI' : 'Inspect Ollama / HF Modelfile'}
                  </button>
                </div>
              </div>

              {showModelfile && (
                <pre className="mt-2 overflow-x-auto border border-[var(--rule)] bg-[#070C18] p-3 font-mono-tabular text-[11px] text-[#7BA098]">
                  {buildModelfileSnippet(selectedModel.id, customModels)}
                </pre>
              )}
            </div>

            <div className="flex flex-col justify-between border border-[var(--rule)] bg-[#020408] p-4 lg:col-span-4 space-y-3">
              <div className="space-y-1">
                <div className="text-xs font-medium text-[#F4EFE3]">
                  {selectedModel.connectionMode === 'APP_SUBSCRIPTION_CLI' ||
                  selectedModel.connectionMode === 'APP_LOOPBACK_BRIDGE' ||
                  selectedModel.connectionMode === 'OAUTH_ACCOUNT'
                    ? 'App Subscription / OAuth Account Mode'
                    : selectedModel.locality === 'FRONTIER_API'
                      ? 'Server-Proxied Frontier Mode'
                      : 'Private Zero-Cloud Mode'}
                </div>
                <p className="text-xs text-[#9A927B]">
                  {selectedModel.connectionMode === 'APP_SUBSCRIPTION_CLI' ||
                  selectedModel.connectionMode === 'APP_LOOPBACK_BRIDGE' ||
                  selectedModel.connectionMode === 'OAUTH_ACCOUNT'
                    ? 'Uses your linked subscription CLI, loopback bridge, or OpenRouter OAuth PKCE token cleanly with daily cap tracking.'
                    : selectedModel.locality === 'FRONTIER_API'
                      ? 'Uses server-side env secret on Express (/api/mission/synthesize); never asks for keys in the browser.'
                      : 'Zero prompts or documents leave your node; answers bind strictly to your Vault SHA-256 lines.'}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="border border-[var(--rule)] px-3 py-2 text-xs text-[#C8BFA7] hover:text-[#F4EFE3]"
                >
                  {isAr ? 'رجوع' : 'Back'}
                </button>

                <button
                  type="button"
                  onClick={() => handleLaunchWizard()}
                  disabled={running}
                  className="inline-flex items-center gap-2 border border-[#AD914F] bg-[#C9A962] px-4 py-2 text-xs font-semibold text-[#020408] whitespace-nowrap hover:bg-[#F4EFE3] disabled:opacity-60"
                >
                  <span>{running ? 'Running...' : 'Run & Stage First Action'}</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* STEP 3: REAL CITED RESULT + STAGED OUTBOX WITH 1-CLICK AUTHORIZE OR UNDO */}
      {step === 3 && (
        <div className="space-y-5">
          {!lastResult ? (
            <div className="flex flex-wrap items-center justify-between gap-4 border border-[var(--rule)] bg-[#020408] p-6">
              <div className="space-y-1">
                <h3 className="font-display text-2xl font-semibold text-[#F4EFE3]">
                  {isAr
                    ? 'جاهز لتوليد أول موجز موثّق بالسطر'
                    : 'Ready to run your first cited mission'}
                </h3>
                <p className="text-xs text-[#9A927B]">
                  {isAr
                    ? 'اضغط تشغيل لحفظ الملاحظة في الخزنة وتجهيز المسودّة الآمنة.'
                    : 'Click run to index your note by SHA-256, verify citations, and stage a 1-click reversible brief.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleLaunchWizard()}
                disabled={running}
                className="inline-flex items-center gap-2 border border-[#AD914F] bg-[#C9A962] px-5 py-2.5 text-xs font-semibold text-[#020408] whitespace-nowrap hover:bg-[#F4EFE3]"
              >
                <span>{running ? 'Running...' : 'Run 30-Sec Wizard Now'}</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          ) : (
            <div className="grid gap-5 lg:grid-cols-12 items-start">
              {fallbackNotice && (
                <div className="lg:col-span-12 border border-[#AD914F]/60 bg-[#0F1626] px-4 py-2.5 font-mono-tabular text-[11px] text-[#C8BFA7]">
                  {fallbackNotice}
                </div>
              )}
              {/* Left: Cited Grounded Answer */}
              <div className="border border-[var(--rule)] bg-[#020408] p-5 lg:col-span-7 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 font-mono-tabular text-xs border-b border-[var(--rule)] pb-3">
                  <span className="inline-flex items-center gap-1.5 text-[#7BA098] font-semibold">
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                    K1–K7 {lastResult.kGatePassed}/{lastResult.kGateTotal} PASSED · Belnap {lastResult.belnapTruth}
                    {typeof lastResult.turn.latencyMs === 'number'
                      ? ` · ${lastResult.turn.latencyMs}ms`
                      : ''}
                  </span>
                  <span className="text-[#C9A962]">
                    Vault Hash: {lastResult.document.contentHash.slice(0, 19)}...
                  </span>
                </div>

                <div className="space-y-2 text-sm leading-relaxed text-[#E7E1D3] whitespace-pre-line">
                  {lastResult.turn.answer}
                </div>

                <div className="border-t border-[var(--rule)] pt-3 space-y-1.5">
                  <div className="text-xs font-medium text-[#C9A962]">
                    Exact Line Citations Bound to Proof:
                  </div>
                  {lastResult.turn.citations.slice(0, 3).map((cit) => (
                    <div
                      key={cit.id}
                      className="font-mono-tabular text-[11px] text-[#9A927B]"
                    >
                      {cit.sourceRef} — &ldquo;{cit.excerpt}&rdquo;
                    </div>
                  ))}
                </div>
              </div>

              {/* Right: Live Bounded Outbox with Draft Preview, Approve & 1-Click Undo */}
              {liveStagedAction && (
                <div className="flex flex-col justify-between border border-[#C9A962]/50 bg-[#0F1626] p-5 lg:col-span-5 space-y-4">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2 font-mono-tabular text-xs">
                      <span className="inline-flex items-center gap-1.5 text-[#C9A962]">
                        <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                        BOUNDED OUTBOX ITEM
                      </span>
                      <span
                        className={`font-semibold ${
                          liveStagedAction.status === 'EXECUTED'
                            ? 'text-[#7BA098]'
                            : liveStagedAction.status === 'ROLLED_BACK'
                              ? 'text-[#D4A574]'
                              : 'text-[#C9A962]'
                        }`}
                      >
                        STATUS: {liveStagedAction.status}
                      </span>
                    </div>

                    <h3 className="font-display text-xl font-semibold text-[#F4EFE3]">
                      {liveStagedAction.title}
                    </h3>

                    <div className="space-y-1 text-xs text-[#C8BFA7]">
                      <div>
                        <span className="text-[#9A927B]">Target Path: </span>
                        <span className="font-mono-tabular text-[#F4EFE3]">
                          {liveStagedAction.targetPath}
                        </span>
                      </div>
                      <div>
                        <span className="text-[#9A927B]">Blast Radius: </span>
                        <span>{liveStagedAction.blastRadius}</span>
                      </div>
                      <div>
                        <span className="text-[#9A927B]">Safety Guarantee: </span>
                        <span>{liveStagedAction.reversibilityNote}</span>
                      </div>
                      {liveStagedAction.diskRealizedPath && (
                        <div className="font-mono-tabular text-[11px] text-[#7BA098]">
                          Disk Sandbox: {liveStagedAction.diskRealizedPath}
                          {typeof liveStagedAction.diskBytes === 'number'
                            ? ` (${liveStagedAction.diskBytes} B)`
                            : ''}
                        </div>
                      )}
                      {liveStagedAction.diskSha256 && (
                        <div className="font-mono-tabular text-[11px] text-[#7BA098]">
                          Disk SHA-256: {liveStagedAction.diskSha256.slice(0, 26)}...
                        </div>
                      )}
                      {liveStagedAction.receiptHash && (
                        <div className="font-mono-tabular text-[11px] text-[#7BA098]">
                          Sealed Receipt: {liveStagedAction.receiptHash.slice(0, 26)}...
                        </div>
                      )}
                      {liveStagedAction.rollbackReceiptHash && (
                        <div className="font-mono-tabular text-[11px] text-[#D4A574]">
                          Rollback Receipt: {liveStagedAction.rollbackReceiptHash.slice(0, 26)}...
                        </div>
                      )}
                    </div>

                    <div className="border border-[var(--rule)] bg-[#020408] p-3">
                      <div className="font-mono-tabular text-[10px] text-[#9A927B] mb-1.5">
                        STAGED DRAFT PREVIEW
                      </div>
                      <pre className="max-h-36 overflow-y-auto whitespace-pre-wrap font-mono-tabular text-[11px] leading-relaxed text-[#C8BFA7]">
                        {liveStagedAction.artifactContent}
                      </pre>
                    </div>
                  </div>

                  <div className="space-y-3 border-t border-[var(--rule)] pt-4">
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => onAuthorizeOutbox(liveStagedAction.id)}
                        disabled={liveStagedAction.status === 'EXECUTED'}
                        className="inline-flex items-center justify-center gap-1.5 border border-[#7BA098] bg-[#0A1916] px-3 py-2 text-xs font-semibold text-[#7BA098] hover:border-[#F4EFE3] hover:text-[#F4EFE3] disabled:opacity-45"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Approve &amp; Seal</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onRollbackOutbox(liveStagedAction.id)}
                        disabled={liveStagedAction.status === 'ROLLED_BACK'}
                        className="inline-flex items-center justify-center gap-1.5 border border-[#D4A574] bg-[#21160A] px-3 py-2 text-xs font-semibold text-[#D4A574] hover:border-[#F4EFE3] hover:text-[#F4EFE3] disabled:opacity-45"
                      >
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>1-Click Undo</span>
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <button
                        type="button"
                        onClick={() => onNavigate('memory')}
                        className="font-medium text-[#C9A962] underline underline-offset-4 hover:text-[#F4EFE3]"
                      >
                        Open Memory Vault
                      </button>
                      <button
                        type="button"
                        onClick={() => onNavigate('dema')}
                        className="font-medium text-[#C8BFA7] underline underline-offset-4 hover:text-[#F4EFE3]"
                      >
                        Continue in Talk Workspace →
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
};
