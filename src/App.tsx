import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AuditHarnessView } from './components/AuditHarnessView';
import { BlueprintView } from './components/BlueprintView';
import { ClosedLoopView } from './components/ClosedLoopView';
import { CommandPaletteModal } from './components/CommandPaletteModal';
import { DemaOnboardingView } from './components/DemaOnboardingView';
import { FateGateView } from './components/FateGateView';
import { InstallView } from './components/InstallView';
import { LandingView } from './components/LandingView';
import { OverviewView } from './components/OverviewView';
import { TaskDodView } from './components/TaskDodView';
import { TopBar, type AppView } from './components/TopBar';
import {
  INITIAL_GATE_INPUT,
  INITIAL_NODE0_TASKS,
  INITIAL_RECEIPTS,
} from './data/node0SeedData';
import {
  DEFAULT_BONDED_PERSONA,
  DEFAULT_ONBOARDING_STATE,
  INITIAL_ASK_HISTORY,
  buildInitialFullState,
  runDemaExtractiveAsk,
} from './engine/demaLifecycle';
import { computeDeterministicHash, evaluateFateGate } from './engine/fateGate';
import {
  createInitialLoopState,
  evaluateTaskDod,
  generateRsiOptimizationReport,
  runCompletePass,
  selectNextOptimalTaskId,
  stepClosedLoop,
} from './engine/loopOrchestrator';
import type {
  AccmWorldModel,
  AskTurn,
  BondedPersona,
  FateEvaluationInput,
  Node0FullState,
  NodeTask,
  OnboardingState,
  ReceiptEntry,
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
        return {
          version: 1,
          onboarding: parsed.onboarding ?? DEFAULT_ONBOARDING_STATE,
          persona: parsed.persona ?? DEFAULT_BONDED_PERSONA,
          tasks: parsed.tasks,
          receipts: parsed.receipts,
          gateInput: parsed.gateInput,
          model: parsed.model,
          askHistory: Array.isArray(parsed.askHistory)
            ? parsed.askHistory
            : INITIAL_ASK_HISTORY,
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
  const [serverHealthy, setServerHealthy] = useState<boolean | null>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);

  const serverHydratedRef = useRef(false);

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
        headers: { 'Content-Type': 'application/json' },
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
  }, [tasks, receipts, gateInput, model, persona, onboarding, askHistory]);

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
      receipts.length > 0 ? receipts[0].receiptHash : 'b3:0000000000000000';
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
      receipts.length > 0 ? receipts[0].receiptHash : 'b3:0000000000000000';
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

    setPersona(payload.persona);
    setOnboarding(payload.onboarding);
    setModel(payload.nextModel);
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
    };

    fetch('/api/node0/onboarding', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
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

  const handleSubmitAsk = (query: string) => {
    const turn = runDemaExtractiveAsk({
      query,
      persona,
      tasks,
      receipts,
      timestamp: new Date().toISOString(),
    });
    setAskHistory((prev) => [turn, ...prev].slice(0, 12));
  };

  const handleTogglePinAsk = (askId: string) => {
    setAskHistory((prev) =>
      prev.map((item) =>
        item.id === askId ? { ...item, pinned: !item.pinned } : item
      )
    );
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

    fetch('/api/node0/reset', { method: 'POST' }).catch(() => {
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
            gateResult={gateResult}
            onNavigate={setActiveView}
            onRunLoopPass={handleRunFullPass}
          />
        )}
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
            serverHealthy={serverHealthy}
            onCompleteOnboarding={handleCompleteOnboarding}
            onSubmitAsk={handleSubmitAsk}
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
        {activeView === 'blueprint' && (
          <BlueprintView
            model={model}
            tasks={tasks}
            receipts={receipts}
            persona={persona}
          />
        )}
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
            [Ctrl+K] Command Deck · [0–8] Views · Every claim bound to evidence
          </span>
        </div>
      </footer>
    </div>
  );
}
