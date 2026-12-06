import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CommandPaletteModal } from './components/CommandPaletteModal';
import { LandingView } from './components/LandingView';
import { TopBar, type AppView } from './components/TopBar';

const AuditHarnessView = lazy(() =>
  import('./components/AuditHarnessView').then((m) => ({ default: m.AuditHarnessView }))
);
const BlueprintView = lazy(() =>
  import('./components/BlueprintView').then((m) => ({ default: m.BlueprintView }))
);
const ClosedLoopView = lazy(() =>
  import('./components/ClosedLoopView').then((m) => ({ default: m.ClosedLoopView }))
);
const DemaOnboardingView = lazy(() =>
  import('./components/DemaOnboardingView').then((m) => ({ default: m.DemaOnboardingView }))
);
const FateGateView = lazy(() =>
  import('./components/FateGateView').then((m) => ({ default: m.FateGateView }))
);
const GenesisUrpView = lazy(() =>
  import('./components/GenesisUrpView').then((m) => ({ default: m.GenesisUrpView }))
);
const InstallView = lazy(() =>
  import('./components/InstallView').then((m) => ({ default: m.InstallView }))
);
const MemoryVaultView = lazy(() =>
  import('./components/MemoryVaultView').then((m) => ({ default: m.MemoryVaultView }))
);
const OverviewView = lazy(() =>
  import('./components/OverviewView').then((m) => ({ default: m.OverviewView }))
);
const RaslHorologyView = lazy(() =>
  import('./components/RaslHorologyView').then((m) => ({ default: m.RaslHorologyView }))
);
const TaskDodView = lazy(() =>
  import('./components/TaskDodView').then((m) => ({ default: m.TaskDodView }))
);
import {
  INITIAL_GATE_INPUT,
  INITIAL_NODE0_TASKS,
  INITIAL_RECEIPTS,
} from './data/node0SeedData';
import type { ThirtySecondWizardLaunchResult } from './engine/bizraCanonInfo';
import {
  DEFAULT_BONDED_PERSONA,
  DEFAULT_ONBOARDING_STATE,
  INITIAL_ASK_HISTORY,
  INITIAL_OUTBOX_ACTIONS,
  INITIAL_VAULT_DOCUMENTS,
  buildInitialFullState,
  upgradeNode0SeasonRelease,
} from './engine/demaLifecycle';
import {
  computeDeterministicHash,
  evaluateFateGate,
  GENESIS_ZERO_SHA256,
} from './engine/fateGate';
import {
  buildGenesisRootEnvelope,
  GALAXY_ZFOLD6_COMPANION,
  sealGenesisBlockZero,
  type GenesisSealResult,
} from './engine/genesisCanon';
import {
  createInitialLoopState,
  evaluateTaskDod,
  generateRsiOptimizationReport,
  runCompletePass,
  selectNextOptimalTaskId,
  stepClosedLoop,
} from './engine/loopOrchestrator';
import {
  authorizeOutboxAction,
  rollbackOutboxAction,
  synthesizeGroundedMissionWithVault,
} from './engine/memoryVault';
import type {
  AccmWorldModel,
  AskTurn,
  BondedPersona,
  FateEvaluationInput,
  GenesisRootStateSnapshot,
  ModelProfileSpec,
  Node0FullState,
  NodeTask,
  OnboardingState,
  OutboxAction,
  ReceiptEntry,
  SeasonMigrationResult,
  SubscriptionUsageRecord,
  VaultDocument,
} from './types/bizra';

const STORAGE_KEY = 'bizra_node0_workbench_v3';

function loadInitialState(): Node0FullState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<Node0FullState>;
      if (
        Array.isArray(parsed.tasks) &&
        parsed.tasks.length > 0 &&
        Array.isArray(parsed.receipts) &&
        parsed.gateInput &&
        parsed.model
      ) {
        const persona = parsed.persona ?? DEFAULT_BONDED_PERSONA;
        const onboarding = parsed.onboarding ?? DEFAULT_ONBOARDING_STATE;
        return {
          version: 1,
          onboarding,
          persona,
          tasks: parsed.tasks,
          receipts: parsed.receipts,
          gateInput: parsed.gateInput,
          model: parsed.model,
          askHistory: Array.isArray(parsed.askHistory)
            ? parsed.askHistory
            : INITIAL_ASK_HISTORY,
          genesisRoot:
            parsed.genesisRoot ??
            buildGenesisRootEnvelope({
              ownerHandle: persona.ownerHandle,
              nodeName: persona.nodeName,
              hardwareLabel: persona.hostHardware,
              companionModel:
                persona.companionDevice ?? GALAXY_ZFOLD6_COMPANION.model,
              consumed: Boolean(onboarding.checklist.genesisSealed),
              sealedAt: onboarding.completedAt,
            }),
          vaultDocuments: Array.isArray(parsed.vaultDocuments)
            ? parsed.vaultDocuments
            : INITIAL_VAULT_DOCUMENTS,
          outboxActions: Array.isArray(parsed.outboxActions)
            ? parsed.outboxActions
            : INITIAL_OUTBOX_ACTIONS,
          selectedModelId:
            typeof parsed.selectedModelId === 'string' && parsed.selectedModelId.trim()
              ? parsed.selectedModelId
              : 'gemma4-12b-local',
          customModels: Array.isArray(parsed.customModels)
            ? parsed.customModels.slice(0, 32)
            : [],
          subscriptionUsage:
            parsed.subscriptionUsage && typeof parsed.subscriptionUsage === 'object'
              ? parsed.subscriptionUsage
              : {},
        };
      }
    }
  } catch {
    // Fallback cleanly to deterministic seed data
  }

  return buildInitialFullState();
}

export default function App() {
  const initial = useMemo(() => loadInitialState(), []);
  const [activeView, setActiveView] = useState<AppView>(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') return 'loop';
    return 'landing';
  });

  const [tasks, setTasks] = useState<NodeTask[]>(initial.tasks);
  const [receipts, setReceipts] = useState<ReceiptEntry[]>(initial.receipts);
  const [gateInput, setGateInput] = useState<FateEvaluationInput>(
    initial.gateInput
  );
  const [model, setModel] = useState<AccmWorldModel>(initial.model);
  const [persona, setPersona] = useState<BondedPersona>(initial.persona);
  const [onboarding, setOnboarding] = useState<OnboardingState>(
    initial.onboarding
  );
  const [askHistory, setAskHistory] = useState<AskTurn[]>(initial.askHistory);
  const [vaultDocuments, setVaultDocuments] = useState<VaultDocument[]>(
    initial.vaultDocuments ?? INITIAL_VAULT_DOCUMENTS
  );
  const [outboxActions, setOutboxActions] = useState<OutboxAction[]>(
    initial.outboxActions ?? INITIAL_OUTBOX_ACTIONS
  );
  const [selectedModelId, setSelectedModelId] = useState<string>(
    initial.selectedModelId ?? 'gemma4-12b-local'
  );
  const [customModels, setCustomModels] = useState<ModelProfileSpec[]>(
    initial.customModels ?? []
  );
  const [subscriptionUsage, setSubscriptionUsage] = useState<
    Record<string, SubscriptionUsageRecord>
  >(initial.subscriptionUsage ?? {});
  const [genesisRoot, setGenesisRoot] = useState<GenesisRootStateSnapshot>(
    () =>
      initial.genesisRoot ??
      buildGenesisRootEnvelope({
        ownerHandle: initial.persona.ownerHandle,
        nodeName: initial.persona.nodeName,
        hardwareLabel: initial.persona.hostHardware,
        companionModel:
          initial.persona.companionDevice ?? GALAXY_ZFOLD6_COMPANION.model,
        consumed: Boolean(initial.onboarding.checklist.genesisSealed),
        sealedAt: initial.onboarding.completedAt,
      })
  );
  const [seasonMigration, setSeasonMigration] =
    useState<SeasonMigrationResult | null>(initial.seasonMigration ?? null);
  const [serverHealthy, setServerHealthy] = useState<boolean | null>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);

  const serverHydratedRef = useRef(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [activeView]);

  // Hydrate persisted full-stack WAL state and health from Express backend
  useEffect(() => {
    let cancelled = false;

    async function syncFromBackend() {
      try {
        const healthRes = await fetch('/api/health');
        if (!cancelled) {
          setServerHealthy(healthRes.ok);
        }

        const stateRes = await fetch('/api/node0/state');
        if (!stateRes.ok) return;
        const envelope = (await stateRes.json()) as {
          state?: Partial<Node0FullState> | null;
        };

        const remote = envelope?.state;
        if (!cancelled && remote && Array.isArray(remote.tasks) && remote.model) {
          setTasks(remote.tasks);
          if (Array.isArray(remote.receipts)) setReceipts(remote.receipts);
          if (remote.gateInput) setGateInput(remote.gateInput);
          setModel(remote.model);
          if (remote.persona) setPersona(remote.persona);
          if (remote.onboarding) setOnboarding(remote.onboarding);
          if (Array.isArray(remote.askHistory)) setAskHistory(remote.askHistory);
          if (remote.genesisRoot) setGenesisRoot(remote.genesisRoot);
          if (remote.seasonMigration) setSeasonMigration(remote.seasonMigration);
          if (Array.isArray(remote.vaultDocuments)) setVaultDocuments(remote.vaultDocuments);
          if (Array.isArray(remote.outboxActions)) setOutboxActions(remote.outboxActions);
          if (typeof remote.selectedModelId === 'string' && remote.selectedModelId.trim()) {
            setSelectedModelId(remote.selectedModelId);
          }
          if (Array.isArray(remote.customModels)) {
            setCustomModels(remote.customModels.slice(0, 32));
          }
          if (remote.subscriptionUsage && typeof remote.subscriptionUsage === 'object') {
            setSubscriptionUsage(remote.subscriptionUsage);
          }
        }
      } catch {
        if (!cancelled) setServerHealthy(false);
      } finally {
        if (!cancelled) serverHydratedRef.current = true;
      }
    }

    syncFromBackend();
    return () => {
      cancelled = true;
    };
  }, []);

  // Persist to localStorage & sync to Express WAL atomically on state transitions
  useEffect(() => {
    const payload: Node0FullState = {
      version: 1,
      onboarding,
      persona,
      tasks,
      receipts,
      gateInput,
      model,
      askHistory,
      genesisRoot,
      vaultDocuments,
      outboxActions,
      selectedModelId,
      customModels,
      subscriptionUsage,
      ...(seasonMigration ? { seasonMigration } : {}),
    };

    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore quota errors in restricted sandboxes
    }

    if (!serverHydratedRef.current) return;

    const timer = window.setTimeout(() => {
      fetch('/api/node0/state', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'bizra-node0-client',
        },
        body: JSON.stringify({ state: payload }),
      })
        .then((res) => {
          if (res.ok) setServerHealthy(true);
        })
        .catch(() => {
          // Offline / static preview fallback stays clean
        });
    }, 180);

    return () => window.clearTimeout(timer);
  }, [
    tasks,
    receipts,
    gateInput,
    model,
    persona,
    onboarding,
    askHistory,
    genesisRoot,
    seasonMigration,
    vaultDocuments,
    outboxActions,
    selectedModelId,
    customModels,
    subscriptionUsage,
  ]);

  const gateResult = useMemo(() => evaluateFateGate(gateInput), [gateInput]);

  const selectedTask =
    tasks.find((t) => t.id === model.selectedTaskId) ?? tasks[0];

  const handleSelectTask = useCallback((taskId: string) => {
    setModel((prev) => ({
      ...prev,
      selectedTaskId: taskId,
    }));
  }, []);

  const handleStepStation = () => {
    const timestamp = new Date().toISOString();
    const res = stepClosedLoop({
      model,
      task: selectedTask,
      gateInput,
      receipts,
      timestamp,
    });
    setModel(res.nextModel);
    if (res.newReceipt) {
      setReceipts((prev) => [res.newReceipt!, ...prev]);
    }
  };

  const handleRunFullPass = useCallback(() => {
    const timestamp = new Date().toISOString();
    const res = runCompletePass({
      model,
      task: selectedTask,
      gateInput,
      receipts,
      timestamp,
    });
    setModel(res.nextModel);
    if (res.newReceipts.length > 0) {
      setReceipts((prev) => [...res.newReceipts, ...prev]);
    }
    setActiveView('loop');
  }, [gateInput, model, receipts, selectedTask]);

  const handleFocusTopRsi = useCallback(() => {
    const report = generateRsiOptimizationReport({ model, tasks, receipts });
    const nextId = selectNextOptimalTaskId(report);
    if (nextId) {
      setModel((prev) => ({ ...prev, selectedTaskId: nextId }));
    }
  }, [model, receipts, tasks]);

  const handleRunSpearpointFromAudit = useCallback(
    (taskId: string | null) => {
      const targetTask =
        (taskId ? tasks.find((t) => t.id === taskId) : undefined) ?? selectedTask;
      const timestamp = new Date().toISOString();
      const baseModel =
        targetTask.id === model.selectedTaskId
          ? model
          : { ...model, selectedTaskId: targetTask.id };
      const res = runCompletePass({
        model: baseModel,
        task: targetTask,
        gateInput,
        receipts,
        timestamp,
      });
      setModel(res.nextModel);
      if (res.newReceipts.length > 0) {
        setReceipts((prev) => [...res.newReceipts, ...prev]);
      }
      setActiveView('loop');
    },
    [gateInput, model, receipts, selectedTask, tasks]
  );

  // Global AwesomeTUI Keyboard Shortcuts (Ctrl+K Palette + 1..6 view jump)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
        return;
      }

      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (paletteOpen || e.ctrlKey || e.metaKey || e.altKey) return;

      switch (e.key) {
        case '0':
          setActiveView('landing');
          break;
        case '1':
          setActiveView('overview');
          break;
        case '2':
          setActiveView('dema');
          break;
        case '3':
          setActiveView('loop');
          break;
        case '4':
          setActiveView('tasks');
          break;
        case '5':
          setActiveView('gate');
          break;
        case '6':
          setActiveView('blueprint');
          break;
        case '7':
          setActiveView('install');
          break;
        case '8':
          setActiveView('audit');
          break;
        case '9':
          setActiveView('genesis');
          break;
        case 'm':
        case 'M':
          setActiveView('memory');
          break;
        default:
          break;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [paletteOpen]);

  const handleResetLoop = () => {
    setModel(createInitialLoopState(selectedTask.id, tasks));
  };

  const handleAddTask = (newTask: NodeTask) => {
    const updated = [newTask, ...tasks];
    const counts = { V: 0, D: 0, A: 0, U: 0 };
    for (const t of updated) counts[t.epistemicState] += 1;
    setTasks(updated);
    setModel((m) => ({
      ...m,
      selectedTaskId: newTask.id,
      epistemicBeliefs: counts,
    }));
  };

  const handleToggleCriterion = (taskId: string, criterionId: string) => {
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id !== taskId) return t;
        return {
          ...t,
          criteria: t.criteria.map((c) =>
            c.id === criterionId ? { ...c, passed: !c.passed } : c
          ),
        };
      })
    );
  };

  const handleSetRegressions = (taskId: string, regressionCount: number) => {
    setTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, regressionCount } : t))
    );
  };

  const handleVerifyTaskGate = (taskId: string) => {
    const target = tasks.find((t) => t.id === taskId);
    if (!target) return;
    const evaluation = evaluateTaskDod(target);
    const updatedTasks = tasks.map((t) =>
      t.id === taskId
        ? {
            ...t,
            status: evaluation.nextStatus,
            epistemicState: evaluation.nextEpistemic,
          }
        : t
    );
    setTasks(updatedTasks);

    const counts = { V: 0, D: 0, A: 0, U: 0 };
    for (const t of updatedTasks) counts[t.epistemicState] += 1;
    setModel((m) => ({
      ...m,
      epistemicBeliefs: counts,
    }));

    const seq = receipts.length + 1;
    const prevHash =
      receipts.length > 0 ? receipts[0].receiptHash : GENESIS_ZERO_SHA256;
    const verdict =
      evaluation.nextStatus === 'VERIFIED'
        ? 'PERMIT'
        : 'BLOCKED_BY_UNCERTAINTY';
    const newReceipt: ReceiptEntry = {
      id: `rcpt-${String(seq).padStart(4, '0')}`,
      sequence: seq,
      timestamp: new Date().toISOString(),
      taskId: target.code,
      station: 'GATE_CHECK',
      verdict,
      reflexRule: evaluation.nextStatus === 'VERIFIED' ? 'BUILD' : 'CORRECT',
      epistemicState: evaluation.nextEpistemic,
      ihsanScore: target.ihsanScore,
      prevHash,
      receiptHash: computeDeterministicHash(
        `${seq}|${target.code}|GATE_CHECK|${verdict}|${prevHash}`
      ),
      sigAlg: 'ed25519-sim-v0.2',
      privacyClass: 'LOCAL_PROOF',
      evidenceLocality: 'LOCAL',
      blockFamily: 'FATE_GATE_VERDICT',
      summary: `DoD Gate check for ${target.code}: ${evaluation.passedCount}/${evaluation.totalCount} passed -> ${evaluation.nextStatus}.`,
    };
    setReceipts((prev) => [newReceipt, ...prev]);
  };

  const handleUpdateGateInput = (patch: Partial<FateEvaluationInput>) => {
    setGateInput((prev) => ({ ...prev, ...patch }));
  };

  const handleCommitReceipt = () => {
    const seq = receipts.length + 1;
    const prevHash =
      receipts.length > 0 ? receipts[0].receiptHash : GENESIS_ZERO_SHA256;
    const newReceipt: ReceiptEntry = {
      id: `rcpt-${String(seq).padStart(4, '0')}`,
      sequence: seq,
      timestamp: new Date().toISOString(),
      taskId: gateInput.claimId,
      station: 'GATE_CHECK',
      verdict: gateResult.verdict,
      reflexRule: gateResult.reflexRule,
      epistemicState: gateInput.epistemicState,
      ihsanScore: gateInput.ihsanScore,
      prevHash,
      receiptHash: computeDeterministicHash(
        `${seq}|${gateInput.claimId}|GATE_CHECK|${gateResult.verdict}|${prevHash}`
      ),
      sigAlg: 'ed25519-sim-v0.2',
      privacyClass: 'LOCAL_PROOF',
      evidenceLocality: 'LOCAL',
      blockFamily: 'FATE_GATE_VERDICT',
      summary: gateResult.reason,
    };
    setReceipts((prev) => [newReceipt, ...prev]);
  };

  const handleCompleteOnboarding = (payload: {
    persona: BondedPersona;
    onboarding: OnboardingState;
    newReceipt: ReceiptEntry | null;
    nextModel: AccmWorldModel;
  }) => {
    const nextReceipts = payload.newReceipt
      ? [payload.newReceipt, ...receipts]
      : receipts;

    const sealedGenesis = sealGenesisBlockZero({
      existingEnvelope: genesisRoot.genesis_authority.consumed
        ? genesisRoot
        : buildGenesisRootEnvelope({
            ownerHandle: payload.persona.ownerHandle,
            nodeName: payload.persona.nodeName,
            hardwareLabel: payload.persona.hostHardware,
            companionModel:
              payload.persona.companionDevice ?? GALAXY_ZFOLD6_COMPANION.model,
            consumed: false,
            sealedAt: null,
          }),
      timestamp: payload.onboarding.completedAt ?? new Date().toISOString(),
    });
    const nextGenesisRoot = sealedGenesis.envelope;

    setPersona(payload.persona);
    setOnboarding(payload.onboarding);
    setModel(payload.nextModel);
    setGenesisRoot(nextGenesisRoot);
    if (payload.newReceipt) {
      setReceipts(nextReceipts);
    }

    const nextFullState: Node0FullState = {
      version: 1,
      onboarding: payload.onboarding,
      persona: payload.persona,
      tasks,
      receipts: nextReceipts,
      gateInput,
      model: payload.nextModel,
      askHistory,
      genesisRoot: nextGenesisRoot,
      vaultDocuments,
      outboxActions,
      selectedModelId,
      customModels,
      subscriptionUsage,
    };

    fetch('/api/node0/onboarding', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'bizra-node0-client',
      },
      body: JSON.stringify({
        ownerHandle: payload.persona.ownerHandle,
        nodeName: payload.persona.nodeName,
        personaName: payload.persona.name,
        temperament: payload.persona.temperament,
        voiceMode: payload.persona.voiceMode,
        covenantSigned: payload.onboarding.checklist.covenantSigned,
        state: nextFullState,
      }),
    })
      .then((res) => {
        if (res.ok) setServerHealthy(true);
      })
      .catch(() => {
        // Persist in localStorage seamlessly
      });
  };

  const handleSealGenesis = useCallback(async (): Promise<GenesisSealResult> => {
    const timestamp = new Date().toISOString();
    try {
      const res = await fetch('/api/genesis/seal', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'bizra-node0-client',
        },
        body: JSON.stringify({ timestamp }),
      });
      const body = (await res.json()) as {
        ok?: boolean;
        result?: GenesisSealResult;
        errorCode?: GenesisSealResult['errorCode'];
        envelope?: { state?: Partial<Node0FullState> } | GenesisRootStateSnapshot;
        detail?: string;
      };
      if (res.ok && body.result) {
        setGenesisRoot(body.result.envelope);
        setOnboarding((prev) => ({
          ...prev,
          checklist: { ...prev.checklist, genesisSealed: true },
        }));
        return body.result;
      }
      if (body.errorCode) {
        return {
          ok: false,
          errorCode: body.errorCode,
          envelope:
            (body.envelope as GenesisRootStateSnapshot) ?? genesisRoot,
          detail:
            body.detail ??
            'One-time Genesis authority already consumed on server.',
        };
      }
    } catch {
      // Fall back to pure deterministic seal when running offline
    }

    const localRes = sealGenesisBlockZero({
      existingEnvelope: genesisRoot,
      timestamp,
    });
    if (localRes.ok) {
      setGenesisRoot(localRes.envelope);
      setOnboarding((prev) => ({
        ...prev,
        checklist: { ...prev.checklist, genesisSealed: true },
      }));
    }
    return localRes;
  }, [genesisRoot]);

  const handleAddCustomModel = useCallback((profile: ModelProfileSpec) => {
    setCustomModels((prev) => {
      const filtered = prev.filter(
        (m) => m.id !== profile.id && m.runtimeModelTag !== profile.runtimeModelTag
      );
      return [profile, ...filtered].slice(0, 32);
    });
    setSelectedModelId(profile.id);
  }, []);

  const handleDeleteCustomModel = useCallback(
    (modelId: string) => {
      setCustomModels((prev) => prev.filter((m) => m.id !== modelId));
      if (selectedModelId === modelId) {
        setSelectedModelId('gemma4-12b-local');
      }
    },
    [selectedModelId]
  );

  const handleSubmitAsk = (params: {
    query: string;
    modelId: string;
    customProfile?: ModelProfileSpec;
    remoteAnswerText?: string | null;
    piLoopPasses?: number;
    latencyMs?: number;
    usageRecord?: SubscriptionUsageRecord;
  }) => {
    const resolvedCustom =
      params.customProfile ?? customModels.find((m) => m.id === params.modelId);
    const synth = synthesizeGroundedMissionWithVault({
      query: params.query,
      docs: vaultDocuments,
      persona,
      tasks,
      receipts,
      modelId: params.modelId,
      customProfile: resolvedCustom,
      remoteAnswerText: params.remoteAnswerText,
      piLoopPasses: params.piLoopPasses,
      latencyMs: params.latencyMs,
      timestamp: new Date().toISOString(),
    });
    setAskHistory((prev) => [synth.turn, ...prev].slice(0, 12));
    setOutboxActions((prev) => [synth.stagedAction, ...prev].slice(0, 24));
    if (params.usageRecord) {
      setSubscriptionUsage((prev) => ({
        ...prev,
        [params.modelId]: params.usageRecord!,
      }));
    }
  };

  const handleAddVaultDocument = (doc: VaultDocument) => {
    setVaultDocuments((prev) => {
      const deduped = prev.filter((item) => item.id !== doc.id);
      return [doc, ...deduped].slice(0, 32);
    });
  };

  const handleDeleteVaultDocument = (docId: string) => {
    setVaultDocuments((prev) => prev.filter((doc) => doc.id !== docId));
  };

  const handleAuthorizeOutbox = async (actionId: string) => {
    const target = outboxActions.find((a) => a.id === actionId);
    if (!target) return;

    let diskProof:
      | { realizedPath?: string; diskSha256?: string; diskBytes?: number }
      | undefined;

    try {
      const res = await fetch('/api/outbox/execute', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'bizra-node0-client',
        },
        body: JSON.stringify({
          actionId: target.id,
          targetPath: target.targetPath,
          artifactContent: target.artifactContent,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          ok?: boolean;
          realizedPath?: string;
          diskSha256?: string;
          diskBytes?: number;
        };
        if (data.ok && data.realizedPath) {
          diskProof = {
            realizedPath: data.realizedPath,
            diskSha256: data.diskSha256,
            diskBytes: data.diskBytes,
          };
        }
      }
    } catch {
      // Static/offline fallback still seals WAL receipt cleanly
    }

    const { updatedAction, newReceipt } = authorizeOutboxAction(
      target,
      receipts,
      new Date().toISOString(),
      diskProof
    );
    setOutboxActions((prev) =>
      prev.map((a) => (a.id === actionId ? updatedAction : a))
    );
    if (newReceipt) {
      setReceipts((prev) => [newReceipt, ...prev]);
    }
  };

  const handleRollbackOutbox = async (actionId: string) => {
    const target = outboxActions.find((a) => a.id === actionId);
    if (!target) return;

    try {
      await fetch('/api/outbox/rollback', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'bizra-node0-client',
        },
        body: JSON.stringify({
          actionId: target.id,
          targetPath: target.diskRealizedPath || target.targetPath,
        }),
      });
    } catch {
      // Offline rollback proceeds cleanly
    }

    const { updatedAction, newReceipt } = rollbackOutboxAction(
      target,
      receipts,
      new Date().toISOString()
    );
    setOutboxActions((prev) =>
      prev.map((a) => (a.id === actionId ? updatedAction : a))
    );
    if (newReceipt) {
      setReceipts((prev) => [newReceipt, ...prev]);
    }
  };

  const handleCommitWizardLaunch = (
    result: ThirtySecondWizardLaunchResult & { usageRecord?: SubscriptionUsageRecord }
  ) => {
    setPersona(result.updatedPersona);
    setVaultDocuments((prev) => {
      const deduped = prev.filter((item) => item.id !== result.document.id);
      return [result.document, ...deduped].slice(0, 32);
    });
    setAskHistory((prev) => [result.turn, ...prev].slice(0, 12));
    setOutboxActions((prev) => {
      const deduped = prev.filter((item) => item.id !== result.stagedAction.id);
      return [result.stagedAction, ...deduped].slice(0, 24);
    });
    if (result.turn.modelId) {
      setSelectedModelId(result.turn.modelId);
      if (result.usageRecord) {
        setSubscriptionUsage((prev) => ({
          ...prev,
          [result.turn.modelId!]: result.usageRecord!,
        }));
      }
    }
  };

  const handleTogglePinAsk = (askId: string) => {
    setAskHistory((prev) =>
      prev.map((item) =>
        item.id === askId ? { ...item, pinned: !item.pinned } : item
      )
    );
  };

  const handleMigrateSeasonRelease = () => {
    const migrated = upgradeNode0SeasonRelease({
      persona,
      onboarding,
      askHistory,
      fromCommit: '60a8bd8f',
      toCommit: '8f619f7e',
      timestamp: new Date().toISOString(),
    });
    setPersona(migrated.revalidationPersona);
    setOnboarding(migrated.revalidationOnboarding);
    setAskHistory(migrated.preservedAskHistory);
    setSeasonMigration(migrated.migration);
  };

  const handleResetLedger = () => {
    const fresh = buildInitialFullState();
    setReceipts(INITIAL_RECEIPTS);
    setGateInput(INITIAL_GATE_INPUT);
    setTasks(INITIAL_NODE0_TASKS);
    setModel(
      createInitialLoopState(INITIAL_NODE0_TASKS[0].id, INITIAL_NODE0_TASKS)
    );
    setPersona(fresh.persona);
    setOnboarding(fresh.onboarding);
    setAskHistory(fresh.askHistory);
    setVaultDocuments(fresh.vaultDocuments ?? INITIAL_VAULT_DOCUMENTS);
    setOutboxActions(fresh.outboxActions ?? INITIAL_OUTBOX_ACTIONS);
    setSelectedModelId(fresh.selectedModelId ?? 'gemma4-12b-local');
    setCustomModels([]);
    setSubscriptionUsage({});
    setSeasonMigration(null);
    if (fresh.genesisRoot) setGenesisRoot(fresh.genesisRoot);

    fetch('/api/node0/reset', {
      method: 'POST',
      headers: { 'X-Requested-With': 'bizra-node0-client' },
    }).catch(() => {
      // Ignore offline errors
    });
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#020408] text-[#F4EFE3]">
      <TopBar
        activeView={activeView}
        onSelectView={setActiveView}
        onRunPrimaryPass={handleRunFullPass}
      />

      <main className="flex-1">
        {activeView === 'landing' && (
          <LandingView
            persona={persona}
            onboarding={onboarding}
            tasks={tasks}
            receipts={receipts}
            gateInput={gateInput}
            gateResult={gateResult}
            selectedModelId={selectedModelId}
            customModels={customModels}
            subscriptionUsage={subscriptionUsage}
            outboxActions={outboxActions}
            onSelectModelId={setSelectedModelId}
            onCommitWizardLaunch={handleCommitWizardLaunch}
            onAuthorizeOutbox={handleAuthorizeOutbox}
            onRollbackOutbox={handleRollbackOutbox}
            onNavigate={setActiveView}
            onRunLoopPass={handleRunFullPass}
          />
        )}
        <Suspense
          fallback={
            <div className="mx-auto max-w-[1280px] px-8 py-16 font-mono-tabular text-xs text-[#9A927B]">
              Loading sovereign module...
            </div>
          }
        >
          {activeView === 'install' && (
            <InstallView onNavigate={setActiveView} />
          )}
          {activeView === 'overview' && (
            <OverviewView
              model={model}
              tasks={tasks}
              receipts={receipts}
              gateResult={gateResult}
              persona={persona}
              onboarding={onboarding}
              serverHealthy={serverHealthy}
              onNavigate={setActiveView}
              onRunLoopPass={handleRunFullPass}
              onOpenCommandPalette={() => setPaletteOpen(true)}
            />
          )}
          {activeView === 'dema' && (
            <DemaOnboardingView
              onboarding={onboarding}
              persona={persona}
              tasks={tasks}
              receipts={receipts}
              model={model}
              askHistory={askHistory}
              vaultDocuments={vaultDocuments}
              selectedModelId={selectedModelId}
              customModels={customModels}
              subscriptionUsage={subscriptionUsage}
              seasonMigration={seasonMigration}
              serverHealthy={serverHealthy}
              onSelectModelId={setSelectedModelId}
              onAddCustomModel={handleAddCustomModel}
              onDeleteCustomModel={handleDeleteCustomModel}
              onCompleteOnboarding={handleCompleteOnboarding}
              onSubmitAsk={handleSubmitAsk}
              onTogglePinAsk={handleTogglePinAsk}
              onMigrateSeasonRelease={handleMigrateSeasonRelease}
              onNavigate={setActiveView}
            />
          )}
          {activeView === 'memory' && (
            <MemoryVaultView
              vaultDocuments={vaultDocuments}
              outboxActions={outboxActions}
              askHistory={askHistory}
              onAddDocument={handleAddVaultDocument}
              onDeleteDocument={handleDeleteVaultDocument}
              onAuthorizeOutbox={handleAuthorizeOutbox}
              onRollbackOutbox={handleRollbackOutbox}
              onTogglePinAsk={handleTogglePinAsk}
              onNavigate={setActiveView}
            />
          )}
          {activeView === 'loop' && (
            <ClosedLoopView
              model={model}
              tasks={tasks}
              receipts={receipts}
              gateResult={gateResult}
              onSelectTask={handleSelectTask}
              onStepStation={handleStepStation}
              onRunFullPass={handleRunFullPass}
              onResetLoop={handleResetLoop}
            />
          )}
          {activeView === 'tasks' && (
            <TaskDodView
              tasks={tasks}
              onAddTask={handleAddTask}
              onToggleCriterion={handleToggleCriterion}
              onSetRegressions={handleSetRegressions}
              onVerifyTaskGate={handleVerifyTaskGate}
              onNavigate={setActiveView}
            />
          )}
          {activeView === 'gate' && (
            <FateGateView
              gateInput={gateInput}
              gateResult={gateResult}
              receipts={receipts}
              onUpdateGateInput={handleUpdateGateInput}
              onCommitReceipt={handleCommitReceipt}
              onResetLedger={handleResetLedger}
              onNavigate={setActiveView}
            />
          )}
          {activeView === 'audit' && (
            <AuditHarnessView
              model={model}
              tasks={tasks}
              receipts={receipts}
              gateInput={gateInput}
              persona={persona}
              onboarding={onboarding}
              serverHealthy={serverHealthy}
              onNavigate={setActiveView}
              onRunSpearpointPass={handleRunSpearpointFromAudit}
            />
          )}
          {activeView === 'genesis' && (
            <GenesisUrpView
              genesisRoot={genesisRoot}
              persona={persona}
              onboarding={onboarding}
              tasks={tasks}
              receipts={receipts}
              onSealGenesis={handleSealGenesis}
              onNavigate={setActiveView}
            />
          )}
          {activeView === 'rasl' && (
            <RaslHorologyView
              model={model}
              tasks={tasks}
              receipts={receipts}
              onNavigate={setActiveView}
            />
          )}
          {activeView === 'blueprint' && (
            <BlueprintView
              model={model}
              tasks={tasks}
              receipts={receipts}
              persona={persona}
            />
          )}
        </Suspense>
      </main>

      <CommandPaletteModal
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        onNavigate={setActiveView}
        onRunLoopPass={handleRunFullPass}
        onFocusTopRsi={handleFocusTopRsi}
      />

      <footer className="border-t border-[var(--rule)] bg-[#020408] px-4 py-5 text-xs text-[#9A927B] sm:px-8">
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-4">
          <span>
            BIZRA · Living Architecture Atlas v6.1 · {persona.name} ({persona.bondStatus})
          </span>
          <span className="font-mono-tabular">
            [Ctrl+K] Command Deck · [0–9] Views · Every claim bound to evidence
          </span>
        </div>
      </footer>
    </div>
  );
}
