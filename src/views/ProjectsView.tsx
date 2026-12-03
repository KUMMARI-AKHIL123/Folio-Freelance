import React, {useEffect, useMemo, useState} from 'react';
import {
  CheckSquare,
  Edit3,
  FileText,
  Play,
  Plus,
  Square,
  Square as StopIcon,
  Trash2,
} from 'lucide-react';
import {useCRM} from '../context/CRMContext';
import {Project, ProjectStatus} from '../types/crm';
import {
  formatClock,
  formatCurrency,
  formatDate,
  formatHours,
  PROJECT_STATUS_TEXT_COLOR,
  todayISO,
} from '../utils/formatters';
import {ConfirmModal} from '../components/ConfirmModal';

interface ProjectsViewProps {
  onNewProject: () => void;
  onEditProject: (project: Project) => void;
  onBillProject: (clientId: string, projectId: string) => void;
}

type StatusFilter = 'All' | ProjectStatus;
const STATUS_FILTERS: StatusFilter[] = ['All', 'Active', 'On Hold', 'Completed'];

export function ProjectsView({
  onNewProject,
  onEditProject,
  onBillProject,
}: ProjectsViewProps) {
  const {
    state,
    toggleMilestone,
    addMilestone,
    deleteMilestone,
    deleteProject,
    addTimeEntry,
    deleteTimeEntry,
    startTimer,
    updateTimerDescription,
    stopTimer,
    discardTimer,
  } = useCRM();

  const [statusFilter, setStatusFilter] = useState<StatusFilter>('All');
  const [milestoneInputs, setMilestoneInputs] = useState<Record<string, string>>({});
  const [projectToDelete, setProjectToDelete] = useState<Project | null>(null);

  // Live timer controls
  const [timerProjectId, setTimerProjectId] = useState(state.projects[0]?.id || '');
  const [timerDesc, setTimerDesc] = useState('');
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  // Manual log toggle
  const [showManualForm, setShowManualForm] = useState(false);
  const [manualProjectId, setManualProjectId] = useState(state.projects[0]?.id || '');
  const [manualDesc, setManualDesc] = useState('');
  const [manualHours, setManualHours] = useState('1.5');
  const [manualDate, setManualDate] = useState(todayISO());
  const [manualBillable, setManualBillable] = useState(true);

  useEffect(() => {
    if (!timerProjectId && state.projects.length > 0) {
      setTimerProjectId(state.projects[0].id);
    }
    if (!manualProjectId && state.projects.length > 0) {
      setManualProjectId(state.projects[0].id);
    }
  }, [state.projects, timerProjectId, manualProjectId]);

  useEffect(() => {
    if (!state.activeTimer) {
      setElapsedSeconds(0);
      return;
    }
    const tick = () => {
      setElapsedSeconds(
        Math.max(0, Math.floor((Date.now() - state.activeTimer!.startedAt) / 1000))
      );
    };
    tick();
    const interval = window.setInterval(tick, 1000);
    return () => window.clearInterval(interval);
  }, [state.activeTimer]);

  const filteredProjects = useMemo(() => {
    if (statusFilter === 'All') return state.projects;
    return state.projects.filter((p) => p.status === statusFilter);
  }, [state.projects, statusFilter]);

  const sortedTimeEntries = useMemo(
    () => [...state.timeEntries].sort((a, b) => b.date.localeCompare(a.date)),
    [state.timeEntries]
  );

  if (state.projects.length === 0) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-10 text-center max-w-xl mx-auto mt-6">
        <h2 className="text-lg font-semibold text-slate-900">No projects yet</h2>
        <p className="mt-2 text-sm text-slate-600">
          Create a project to track milestones, start the live session timer, and turn unbilled hours into client invoices.
        </p>
        <button
          type="button"
          onClick={onNewProject}
          className="mt-5 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
        >
          Create First Project
        </button>
      </div>
    );
  }

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const proj = state.projects.find((p) => p.id === manualProjectId);
    const hrs = parseFloat(manualHours);
    if (!proj || Number.isNaN(hrs) || hrs <= 0) return;
    addTimeEntry({
      projectId: proj.id,
      clientId: proj.clientId,
      description: manualDesc.trim() || 'Studio project work',
      minutes: Math.round(hrs * 60),
      date: manualDate || todayISO(),
      billable: manualBillable,
    });
    setManualDesc('');
    setShowManualForm(false);
  };

  return (
    <div className="space-y-6">
      {/* Live Timer & Quick Time Entry Bar */}
      <section className="rounded-xl border border-slate-200 bg-white p-4">
        {state.activeTimer ? (
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-3 flex-1 min-w-0">
              <div className="font-mono text-lg font-semibold text-blue-700 tabular-nums shrink-0">
                {formatClock(elapsedSeconds)}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-medium text-slate-500 truncate">
                  {state.projects.find((p) => p.id === state.activeTimer?.projectId)?.title ??
                    'Active Project'}
                </div>
                <input
                  type="text"
                  value={state.activeTimer.description}
                  onChange={(e) => updateTimerDescription(e.target.value)}
                  placeholder="What are you working on?"
                  className="mt-0.5 w-full border-b border-transparent focus:border-slate-300 bg-transparent text-sm text-slate-900 focus:outline-none"
                />
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={stopTimer}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
              >
                <StopIcon className="h-3.5 w-3.5 fill-current" />
                Stop & Log
              </button>
              <button
                type="button"
                onClick={discardTimer}
                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
              >
                Discard
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex flex-col lg:flex-row lg:items-center gap-3">
              <select
                aria-label="Select project for timer"
                value={timerProjectId}
                onChange={(e) => setTimerProjectId(e.target.value)}
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 focus:border-blue-700 focus:outline-none lg:w-64 shrink-0"
              >
                {state.projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={timerDesc}
                onChange={(e) => setTimerDesc(e.target.value)}
                placeholder="Task description for timer session..."
                className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none"
              />
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    if (!timerProjectId) return;
                    startTimer(timerProjectId, timerDesc);
                    setTimerDesc('');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  Start Timer
                </button>
                <button
                  type="button"
                  onClick={() => setShowManualForm((v) => !v)}
                  className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
                >
                  {showManualForm ? 'Close Manual Entry' : 'Log Hours Manually'}
                </button>
              </div>
            </div>

            {showManualForm && (
              <form
                onSubmit={handleManualSubmit}
                className="grid grid-cols-1 md:grid-cols-12 gap-3 border-t border-slate-100 pt-3 items-center"
              >
                <select
                  value={manualProjectId}
                  onChange={(e) => setManualProjectId(e.target.value)}
                  className="md:col-span-3 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-blue-700 focus:outline-none"
                >
                  {state.projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                    </option>
                  ))}
                </select>
                <input
                  required
                  type="text"
                  value={manualDesc}
                  onChange={(e) => setManualDesc(e.target.value)}
                  placeholder="Work completed..."
                  className="md:col-span-4 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-700 focus:outline-none"
                />
                <input
                  required
                  type="number"
                  step="0.25"
                  min="0.25"
                  value={manualHours}
                  onChange={(e) => setManualHours(e.target.value)}
                  aria-label="Hours"
                  placeholder="Hours"
                  className="md:col-span-1 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-mono tabular-nums text-slate-900 focus:border-blue-700 focus:outline-none"
                />
                <input
                  type="date"
                  value={manualDate}
                  onChange={(e) => setManualDate(e.target.value)}
                  className="md:col-span-2 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-mono tabular-nums text-slate-800 focus:border-blue-700 focus:outline-none"
                />
                <label className="md:col-span-1 inline-flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={manualBillable}
                    onChange={(e) => setManualBillable(e.target.checked)}
                    className="rounded border-slate-300 text-blue-700 focus:ring-blue-700"
                  />
                  Billable
                </label>
                <button
                  type="submit"
                  className="md:col-span-1 rounded-lg bg-blue-700 px-3 py-2 text-xs font-medium text-white hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
                >
                  Save
                </button>
              </form>
            )}
          </div>
        )}
      </section>

      {/* Filter Bar */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 border border-slate-200 overflow-x-auto">
          {STATUS_FILTERS.map((st) => {
            const count =
              st === 'All'
                ? state.projects.length
                : state.projects.filter((p) => p.status === st).length;
            return (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  statusFilter === st
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {st} <span className="font-mono tabular-nums text-slate-400 ml-1">{count}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Projects List */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {filteredProjects.map((project) => {
          const client = state.clients.find((c) => c.id === project.clientId);
          const unbilledEntries = state.timeEntries.filter(
            (t) => t.projectId === project.id && t.billable && !t.invoiceId
          );
          const unbilledMinutes = unbilledEntries.reduce((s, t) => s + t.minutes, 0);
          const totalMinutes = state.timeEntries
            .filter((t) => t.projectId === project.id)
            .reduce((s, t) => s + t.minutes, 0);
          const doneCount = project.milestones.filter((m) => m.completed).length;

          return (
            <div
              key={project.id}
              className="rounded-xl border border-slate-200 bg-white p-5 flex flex-col justify-between gap-5"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="text-base font-semibold text-slate-900 truncate">
                      {project.title}
                    </h3>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                      <span>{client?.company ?? 'Unknown Client'}</span>
                      <span aria-hidden="true">·</span>
                      <span className={`font-medium ${PROJECT_STATUS_TEXT_COLOR[project.status]}`}>
                        {project.status}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {project.billingType} ({formatCurrency(project.budget)})
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        Due {formatDate(project.deadline)}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => onEditProject(project)}
                      aria-label={`Edit ${project.title}`}
                      className="rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setProjectToDelete(project)}
                      aria-label={`Delete ${project.title}`}
                      className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Milestones */}
                <div className="mt-5">
                  <div className="flex items-center justify-between text-xs font-medium text-slate-500 mb-2">
                    <span>Milestones</span>
                    <span className="font-mono tabular-nums">
                      {doneCount}/{project.milestones.length} completed
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    {project.milestones.map((ms) => (
                      <div
                        key={ms.id}
                        className="group flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 hover:bg-slate-50"
                      >
                        <button
                          type="button"
                          onClick={() => toggleMilestone(project.id, ms.id)}
                          className="flex items-center gap-2.5 text-left min-w-0 flex-1"
                        >
                          {ms.completed ? (
                            <CheckSquare className="h-4 w-4 text-emerald-600 shrink-0" />
                          ) : (
                            <Square className="h-4 w-4 text-slate-300 shrink-0" />
                          )}
                          <span
                            className={`text-sm truncate ${
                              ms.completed ? 'line-through text-slate-400' : 'text-slate-800'
                            }`}
                          >
                            {ms.title}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteMilestone(project.id, ms.id)}
                          aria-label={`Remove milestone ${ms.title}`}
                          className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-red-600 transition-opacity"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>

                  {/* Quick Add Milestone */}
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const val = milestoneInputs[project.id] || '';
                      if (!val.trim()) return;
                      addMilestone(project.id, val, project.deadline);
                      setMilestoneInputs((prev) => ({...prev, [project.id]: ''}));
                    }}
                    className="mt-2 flex items-center gap-2"
                  >
                    <input
                      type="text"
                      value={milestoneInputs[project.id] || ''}
                      onChange={(e) =>
                        setMilestoneInputs((prev) => ({
                          ...prev,
                          [project.id]: e.target.value,
                        }))
                      }
                      placeholder="Add milestone..."
                      className="flex-1 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:bg-white focus:outline-none"
                    />
                    <button
                      type="submit"
                      aria-label="Add milestone"
                      className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add
                    </button>
                  </form>
                </div>
              </div>

              {/* Project Footer: Hours & Billing Action */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 text-xs">
                <div className="font-mono tabular-nums text-slate-600">
                  Logged: <span className="font-semibold text-slate-900">{formatHours(totalMinutes)}</span>
                  <span className="mx-2 text-slate-300" aria-hidden="true">·</span>
                  Unbilled:{' '}
                  <span className={unbilledMinutes > 0 ? 'font-semibold text-blue-700' : 'text-slate-500'}>
                    {formatHours(unbilledMinutes)}
                  </span>
                </div>
                {unbilledMinutes > 0 && (
                  <button
                    type="button"
                    onClick={() => onBillProject(project.clientId, project.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-100 transition-colors whitespace-nowrap shrink-0"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    Bill Unbilled Hours
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Time Log Ledger */}
      <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="border-b border-slate-200 px-5 py-4 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Time Entry Log</h3>
            <p className="text-xs text-slate-500">Tracked and manually logged studio hours</p>
          </div>
        </div>
        {sortedTimeEntries.length === 0 ? (
          <div className="p-6 text-sm text-slate-500">No time entries recorded yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-2.5 pl-5 pr-4">Date</th>
                  <th className="py-2.5 px-4">Project</th>
                  <th className="py-2.5 px-4">Description</th>
                  <th className="py-2.5 px-4">Billing State</th>
                  <th className="py-2.5 px-4 text-right">Duration</th>
                  <th className="py-2.5 pl-4 pr-5 text-right">Remove</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {sortedTimeEntries.slice(0, 12).map((entry) => {
                  const project = state.projects.find((p) => p.id === entry.projectId);
                  return (
                    <tr key={entry.id} className="hover:bg-slate-50 transition-colors">
                      <td className="py-2.5 pl-5 pr-4 font-mono text-xs tabular-nums text-slate-500 whitespace-nowrap">
                        {formatDate(entry.date)}
                      </td>
                      <td className="py-2.5 px-4 text-xs font-medium text-slate-800 whitespace-nowrap">
                        {project?.title ?? 'Deleted Project'}
                      </td>
                      <td className="py-2.5 px-4 text-sm text-slate-700">{entry.description}</td>
                      <td className="py-2.5 px-4 text-xs whitespace-nowrap">
                        {!entry.billable ? (
                          <span className="text-slate-400">Non-billable</span>
                        ) : entry.invoiceId ? (
                          <span className="text-emerald-700 font-medium">Billed</span>
                        ) : (
                          <span className="text-amber-700 font-medium">Unbilled</span>
                        )}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono text-xs tabular-nums font-medium text-slate-900 whitespace-nowrap">
                        {formatHours(entry.minutes)}
                      </td>
                      <td className="py-2.5 pl-4 pr-5 text-right">
                        <button
                          type="button"
                          onClick={() => deleteTimeEntry(entry.id)}
                          aria-label="Delete time entry"
                          className="rounded p-1 text-slate-400 hover:text-red-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <ConfirmModal
        open={Boolean(projectToDelete)}
        title="Delete Project"
        message={`Delete "${projectToDelete?.title}" and its associated time entries?`}
        confirmLabel="Delete Project"
        destructive
        onConfirm={() => projectToDelete && deleteProject(projectToDelete.id)}
        onCancel={() => setProjectToDelete(null)}
      />
    </div>
  );
}
