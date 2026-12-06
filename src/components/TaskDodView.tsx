import React, { useState } from 'react';
import { CheckSquare, Plus, Search, ShieldAlert } from 'lucide-react';
import { evaluateTaskDod } from '../engine/loopOrchestrator';
import { getEpistemicLabel } from '../engine/fateGate';
import type { NodeTask, PatId, TaskStatus } from '../types/bizra';
import type { AppView } from './TopBar';
import { WorkbenchTabs } from './WorkbenchTabs';

interface TaskDodViewProps {
  tasks: NodeTask[];
  onAddTask: (newTask: NodeTask) => void;
  onToggleCriterion: (taskId: string, criterionId: string) => void;
  onSetRegressions: (taskId: string, regressionCount: number) => void;
  onVerifyTaskGate: (taskId: string) => void;
  onNavigate?: (view: AppView) => void;
}

const STATUS_FILTERS: ('ALL' | TaskStatus)[] = [
  'ALL',
  'VERIFIED',
  'IN_PROGRESS',
  'PENDING',
  'BLOCKED',
];

export const TaskDodView: React.FC<TaskDodViewProps> = ({
  tasks,
  onAddTask,
  onToggleCriterion,
  onSetRegressions,
  onVerifyTaskGate,
  onNavigate,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | TaskStatus>('ALL');
  const [selectedTaskId, setSelectedTaskId] = useState<string>(
    tasks[0]?.id ?? ''
  );
  const [showAddForm, setShowAddForm] = useState(false);

  // Add Task Form State
  const [newCode, setNewCode] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [newOwner, setNewOwner] = useState<PatId>('P3');
  const [newCriterion, setNewCriterion] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const filteredTasks = tasks.filter((task) => {
    const matchesStatus =
      statusFilter === 'ALL' || task.status === statusFilter;
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      q === '' ||
      task.code.toLowerCase().includes(q) ||
      task.title.toLowerCase().includes(q) ||
      task.ownerAgent.toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  const selectedTask =
    tasks.find((t) => t.id === selectedTaskId) ?? filteredTasks[0] ?? null;

  const handleCreateTask = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedCode = newCode.trim();
    const trimmedTitle = newTitle.trim();
    const trimmedCriterion = newCriterion.trim();

    if (!trimmedCode || !trimmedTitle || !trimmedCriterion) {
      setFormError(
        'Task code, mission title, and at least one verifiable DoD criterion are required.'
      );
      return;
    }

    const created: NodeTask = {
      id: `n0-task-${Date.now()}`,
      code: trimmedCode.toUpperCase(),
      title: trimmedTitle,
      ownerAgent: newOwner,
      stage: 'SEED',
      status: 'PENDING',
      epistemicState: 'U',
      spearpoint: false,
      regressionCount: 0,
      ihsanScore: 0.96,
      evidenceRef: 'Pending verification run',
      criteria: [
        {
          id: `crit-${Date.now()}`,
          label: trimmedCriterion,
          verificationMethod: 'Deterministic unit / browser check',
          passed: false,
          required: true,
        },
      ],
    };

    onAddTask(created);
    setSelectedTaskId(created.id);
    setNewCode('');
    setNewTitle('');
    setNewCriterion('');
    setFormError(null);
    setShowAddForm(false);
  };

  return (
    <div className="mx-auto max-w-[1280px] space-y-8 px-4 py-8 sm:px-8">
      {onNavigate && <WorkbenchTabs activeView="tasks" onNavigate={onNavigate} />}

      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-[var(--rule)] pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="font-mono-tabular text-xs text-[#AD914F]">
            Node0 Backlog & Definition of Done Matrix
          </p>
          <h1 className="font-display mt-1 text-3xl font-semibold text-[#F4EFE3]">
            Next Steps, Todo List & DoD Gates
          </h1>
          <p className="mt-1 text-sm text-[#C8BFA7]">
            Tasks remain PENDING or IN_PROGRESS until all required DoD
            criteria pass with zero regressions and Ihsān ≥ 0.95.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setShowAddForm((prev) => !prev);
            setFormError(null);
          }}
          className="inline-flex items-center gap-2 border border-[#AD914F] bg-[#C9A962] px-4 py-2 text-xs font-semibold text-[#020408] whitespace-nowrap shrink-0 hover:bg-[#F4EFE3]"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          {showAddForm ? 'Cancel New Task' : 'Add Node0 Task'}
        </button>
      </div>

      {/* Add Task Inline Form */}
      {showAddForm && (
        <form
          onSubmit={handleCreateTask}
          noValidate
          className="border border-[#C9A962]/60 bg-[#070C18] p-6"
        >
          <h2 className="text-base font-semibold text-[#F4EFE3]">
            Register Bounded Node0 Task
          </h2>
          {formError && (
            <p
              role="alert"
              className="mt-3 border border-[#C38787] bg-[#210F12] px-3 py-2 text-xs text-[#F4EFE3]"
            >
              {formError}
            </p>
          )}
          <div className="mt-4 grid gap-4 sm:grid-cols-12">
            <div className="sm:col-span-2">
              <label
                htmlFor="new-task-code"
                className="block text-xs font-medium text-[#C8BFA7]"
              >
                Task Code
              </label>
              <input
                id="new-task-code"
                type="text"
                value={newCode}
                onChange={(e) => setNewCode(e.target.value)}
                placeholder="N0-06"
                className="font-mono-tabular mt-1 w-full border border-[var(--rule)] bg-[#020408] px-3 py-2 text-xs text-[#F4EFE3]"
              />
            </div>

            <div className="sm:col-span-5">
              <label
                htmlFor="new-task-title"
                className="block text-xs font-medium text-[#C8BFA7]"
              >
                Mission Title
              </label>
              <input
                id="new-task-title"
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Verify local SAT-5 × N proof preimage replay"
                className="mt-1 w-full border border-[var(--rule)] bg-[#020408] px-3 py-2 text-xs text-[#F4EFE3]"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="new-task-owner"
                className="block text-xs font-medium text-[#C8BFA7]"
              >
                PAT Owner
              </label>
              <select
                id="new-task-owner"
                value={newOwner}
                onChange={(e) => setNewOwner(e.target.value as PatId)}
                className="mt-1 w-full border border-[var(--rule)] bg-[#020408] px-3 py-2 text-xs text-[#F4EFE3]"
              >
                <option value="P1">P1 · Archivist</option>
                <option value="P2">P2 · Extractor</option>
                <option value="P3">P3 · Cartographer</option>
                <option value="P4">P4 · Scout</option>
                <option value="P5">P5 · Applicability Engineer</option>
                <option value="P6">P6 · Reproduction Engineer</option>
                <option value="P7">P7 · Scribe</option>
              </select>
            </div>

            <div className="sm:col-span-3">
              <label
                htmlFor="new-task-criterion"
                className="block text-xs font-medium text-[#C8BFA7]"
              >
                Required DoD Check
              </label>
              <input
                id="new-task-criterion"
                type="text"
                value={newCriterion}
                onChange={(e) => setNewCriterion(e.target.value)}
                placeholder="Unit test & receipt pass"
                className="mt-1 w-full border border-[var(--rule)] bg-[#020408] px-3 py-2 text-xs text-[#F4EFE3]"
              />
            </div>
          </div>

          <div className="mt-4 flex justify-end">
            <button
              type="submit"
              className="border border-[#AD914F] bg-[#C9A962] px-4 py-2 text-xs font-semibold text-[#020408] hover:bg-[#F4EFE3]"
            >
              Create Task
            </button>
          </div>
        </form>
      )}

      {/* Search & Status Segmented Controls */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="relative flex-1 sm:max-w-xs">
          <Search
            className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#9A927B]"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Search Node0 tasks"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter by code, title, or agent"
            className="w-full border border-[var(--rule)] bg-[#070C18] py-2 pl-9 pr-3 text-xs text-[#F4EFE3] placeholder:text-[#9A927B]"
          />
        </div>

        <div
          role="group"
          aria-label="Filter tasks by status"
          className="flex flex-wrap items-center gap-1 border border-[var(--rule)] bg-[#070C18] p-1"
        >
          {STATUS_FILTERS.map((status) => {
            const active = statusFilter === status;
            return (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-[#0F1626] text-[#C9A962]'
                    : 'text-[#9A927B] hover:text-[#F4EFE3]'
                }`}
              >
                {status === 'ALL' ? 'All' : status}
              </button>
            );
          })}
        </div>
      </div>

      {/* High-Density Task & DoD Table */}
      <div className="border border-[var(--rule)] bg-[#070C18]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#0F1626] text-[#C9A962]">
              <tr>
                <th className="px-4 py-3 font-medium">Code</th>
                <th className="px-4 py-3 font-medium">Mission Title</th>
                <th className="px-4 py-3 font-medium">Owner</th>
                <th className="px-4 py-3 font-medium">Stage</th>
                <th className="px-4 py-3 font-medium">Epistemic</th>
                <th className="px-4 py-3 text-right font-medium">DoD</th>
                <th className="px-4 py-3 text-right font-medium">Ihsān</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 text-right font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--rule)]">
              {filteredTasks.length === 0 ? (
                <tr>
                  <td
                    colSpan={9}
                    className="px-4 py-8 text-center text-sm text-[#9A927B]"
                  >
                    No Node0 tasks match the current filter. Clear the search or
                    add a new task above.
                  </td>
                </tr>
              ) : (
                filteredTasks.map((task) => {
                  const passed = task.criteria.filter((c) => c.passed).length;
                  const isSelected = selectedTask?.id === task.id;
                  return (
                    <tr
                      key={task.id}
                      className={`h-11 transition-colors ${
                        isSelected ? 'bg-[#0F1626]' : 'hover:bg-[#0F1626]/50'
                      }`}
                    >
                      <td className="font-mono-tabular px-4 py-2 font-medium text-[#C9A962]">
                        {task.code}
                      </td>
                      <td className="px-4 py-2 font-medium text-[#F4EFE3]">
                        {task.title}
                        {task.spearpoint && (
                          <span className="ml-2 font-mono-tabular text-[11px] text-[#AD914F]">
                            · Spearpoint
                          </span>
                        )}
                      </td>
                      <td className="font-mono-tabular px-4 py-2 text-[#C8BFA7]">
                        {task.ownerAgent}
                      </td>
                      <td className="font-mono-tabular px-4 py-2 text-[#C8BFA7]">
                        {task.stage}
                      </td>
                      <td className="font-mono-tabular px-4 py-2 text-[#C8BFA7]">
                        {task.epistemicState} ·{' '}
                        {getEpistemicLabel(task.epistemicState)}
                      </td>
                      <td className="font-mono-tabular px-4 py-2 text-right text-[#F4EFE3]">
                        {passed}/{task.criteria.length}
                      </td>
                      <td className="font-mono-tabular px-4 py-2 text-right text-[#F4EFE3]">
                        {task.ihsanScore.toFixed(2)}
                      </td>
                      <td
                        className={`font-mono-tabular px-4 py-2 font-medium ${
                          task.status === 'VERIFIED'
                            ? 'text-[#7BA098]'
                            : task.status === 'BLOCKED'
                              ? 'text-[#C38787]'
                              : task.status === 'IN_PROGRESS'
                                ? 'text-[#D4A574]'
                                : 'text-[#9A927B]'
                        }`}
                      >
                        {task.status}
                      </td>
                      <td className="px-4 py-2 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedTaskId(task.id)}
                          className="border border-[var(--rule)] bg-[#020408] px-2.5 py-1 text-xs text-[#F4EFE3] whitespace-nowrap hover:border-[#C9A962]"
                        >
                          Inspect DoD
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Selected Task DoD Verification Harness */}
      {selectedTask && (
        <section
          aria-label="Selected Task Definition of Done Checklist"
          className="border border-[var(--rule)] bg-[#070C18] p-6"
        >
          {(() => {
            const evaluation = evaluateTaskDod(selectedTask);
            return (
              <div className="space-y-5">
                <div className="flex flex-col justify-between gap-4 border-b border-[var(--rule)] pb-4 sm:flex-row sm:items-center">
                  <div>
                    <p className="font-mono-tabular text-xs text-[#C9A962]">
                      {selectedTask.code} · Evidence Ref:{' '}
                      {selectedTask.evidenceRef}
                    </p>
                    <h2 className="mt-1 text-lg font-semibold text-[#F4EFE3]">
                      {selectedTask.title}
                    </h2>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <div className="flex items-center gap-2 border border-[var(--rule)] bg-[#020408] px-3 py-1.5 text-xs">
                      <label
                        htmlFor="regression-toggle"
                        className="text-[#C8BFA7]"
                      >
                        Regressions
                      </label>
                      <input
                        id="regression-toggle"
                        type="number"
                        min={0}
                        max={99}
                        value={selectedTask.regressionCount}
                        onChange={(e) =>
                          onSetRegressions(
                            selectedTask.id,
                            Math.max(0, Number(e.target.value) || 0)
                          )
                        }
                        className="font-mono-tabular w-12 border border-[var(--rule)] bg-[#0F1626] px-1.5 py-0.5 text-right text-xs text-[#F4EFE3]"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => onVerifyTaskGate(selectedTask.id)}
                      className="inline-flex items-center gap-2 border border-[#AD914F] bg-[#C9A962] px-4 py-2 text-xs font-semibold text-[#020408] whitespace-nowrap shrink-0 hover:bg-[#F4EFE3]"
                    >
                      <CheckSquare className="h-3.5 w-3.5" aria-hidden="true" />
                      Verify DoD Gate
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  {selectedTask.criteria.map((criterion) => (
                    <label
                      key={criterion.id}
                      className="flex cursor-pointer items-start justify-between gap-4 border border-[var(--rule)] bg-[#020408] p-3.5 hover:border-[#AD914F]"
                    >
                      <div className="flex items-start gap-3">
                        <input
                          type="checkbox"
                          checked={criterion.passed}
                          onChange={() =>
                            onToggleCriterion(selectedTask.id, criterion.id)
                          }
                          className="mt-0.5 h-4 w-4 accent-[#C9A962]"
                        />
                        <div>
                          <div className="text-sm font-medium text-[#F4EFE3]">
                            {criterion.label}
                          </div>
                          <div className="font-mono-tabular mt-0.5 text-xs text-[#9A927B]">
                            Method: {criterion.verificationMethod} ·{' '}
                            {criterion.required ? 'Required' : 'Optional'}
                          </div>
                        </div>
                      </div>
                      <span
                        className={`font-mono-tabular text-xs font-medium whitespace-nowrap ${
                          criterion.passed
                            ? 'text-[#7BA098]'
                            : 'text-[#D4A574]'
                        }`}
                      >
                        {criterion.passed ? 'PASS' : 'PENDING'}
                      </span>
                    </label>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--rule)] pt-4 text-xs">
                  <div className="flex items-center gap-2 text-[#C8BFA7]">
                    {evaluation.nextStatus === 'BLOCKED' && (
                      <ShieldAlert
                        className="h-4 w-4 text-[#C38787]"
                        aria-hidden="true"
                      />
                    )}
                    <span>
                      Computed Gate Outcome:{' '}
                      <strong className="font-mono-tabular text-[#F4EFE3]">
                        {evaluation.nextStatus}
                      </strong>{' '}
                      · Epistemic Promotion:{' '}
                      <strong className="font-mono-tabular text-[#C9A962]">
                        {getEpistemicLabel(evaluation.nextEpistemic)}
                      </strong>
                    </span>
                  </div>
                  <span className="font-mono-tabular text-[#9A927B]">
                    {evaluation.passedCount}/{evaluation.totalCount} criteria
                    checked
                  </span>
                </div>
              </div>
            );
          })()}
        </section>
      )}
    </div>
  );
};
