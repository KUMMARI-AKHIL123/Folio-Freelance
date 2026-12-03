import {ArrowRight, Calendar, Check, Clock} from 'lucide-react';
import {useCRM} from '../context/CRMContext';
import {Client, WorkspaceTab} from '../types/crm';
import {
  calcInvoiceTotals,
  formatCurrency,
  formatDate,
  formatHours,
  formatShortDate,
  isDateOverdue,
  isDateToday,
} from '../utils/formatters';
import {Avatar} from '../components/Avatar';

interface OverviewViewProps {
  onNavigate: (tab: WorkspaceTab) => void;
  onSelectClient: (client: Client) => void;
  onNewClient: () => void;
  onNewDeal: () => void;
}

export function OverviewView({
  onNavigate,
  onSelectClient,
  onNewClient,
  onNewDeal,
}: OverviewViewProps) {
  const {state, completeClientFollowUp} = useCRM();

  const openDeals = state.deals.filter((d) => d.stage !== 'Won' && d.stage !== 'Lost');
  const openPipelineValue = openDeals.reduce((sum, d) => sum + d.value, 0);
  const weightedForecast = openDeals.reduce(
    (sum, d) => sum + d.value * (d.probability / 100),
    0
  );

  const collectedRevenue = state.invoices
    .filter((inv) => inv.status === 'Paid')
    .reduce((sum, inv) => sum + calcInvoiceTotals(inv).total, 0);

  const outstandingRevenue = state.invoices
    .filter((inv) => inv.status === 'Sent' || inv.status === 'Overdue')
    .reduce((sum, inv) => sum + calcInvoiceTotals(inv).total, 0);

  const unbilledEntries = state.timeEntries.filter((t) => t.billable && !t.invoiceId);
  const unbilledMinutes = unbilledEntries.reduce((sum, t) => sum + t.minutes, 0);

  const followUps = state.clients
    .filter((c) => Boolean(c.nextFollowUpDate))
    .sort((a, b) => a.nextFollowUpDate.localeCompare(b.nextFollowUpDate));

  const overdueFollowUps = followUps.filter((c) => isDateOverdue(c.nextFollowUpDate)).length;

  const activeProjects = state.projects
    .filter((p) => p.status === 'Active')
    .sort((a, b) => a.deadline.localeCompare(b.deadline));

  const recentInteractions = [...state.interactions]
    .sort((a, b) => b.occurredAt.localeCompare(a.occurredAt))
    .slice(0, 5);

  const hasAnyData =
    state.clients.length > 0 ||
    state.deals.length > 0 ||
    state.projects.length > 0 ||
    state.invoices.length > 0;

  if (!hasAnyData) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-10 text-center max-w-2xl mx-auto mt-8">
        <h2 className="text-xl font-semibold text-slate-900">Your studio workspace is ready</h2>
        <p className="mt-2 text-sm text-slate-600 leading-relaxed max-w-md mx-auto">
          Start by adding your first client or prospect. From there you can track deals, manage project milestones, log billable hours, and issue invoices.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onNewClient}
            className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
          >
            Add First Client
          </button>
          <button
            type="button"
            onClick={onNewDeal}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            Create Deal
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* 4-Column KPI Strip */}
      <section aria-label="Key Studio Metrics" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Open Pipeline</div>
          <div className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {formatCurrency(openPipelineValue)}
          </div>
          <div className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
            {openDeals.length} active · {formatCurrency(weightedForecast)} weighted
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Collected Revenue</div>
          <div className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {formatCurrency(collectedRevenue)}
          </div>
          <div className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
            {formatCurrency(outstandingRevenue)} awaiting payment
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Unbilled Hours</div>
          <div className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {formatHours(unbilledMinutes)}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Across {unbilledEntries.length} unbilled entries
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Follow-Ups Scheduled</div>
          <div className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {followUps.length}
          </div>
          <div className={`mt-1 text-xs ${overdueFollowUps > 0 ? 'text-red-700 font-medium' : 'text-slate-500'}`}>
            {overdueFollowUps > 0
              ? `${overdueFollowUps} overdue attention needed`
              : `${state.clients.length} total clients`}
          </div>
        </div>
      </section>

      {/* Main Two-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 7 cols: Follow-ups + Active Projects */}
        <div className="lg:col-span-7 space-y-6">
          {/* Follow-up Queue */}
          <section className="rounded-xl border border-slate-200 bg-white">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Follow-Up Queue</h2>
                <p className="text-xs text-slate-500">
                  Upcoming client touchpoints ordered by due date
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('clients')}
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap shrink-0"
              >
                All Clients
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            {followUps.length === 0 ? (
              <div className="p-6 text-sm text-slate-500">
                No follow-ups pending. Open any client to schedule a reminder.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {followUps.slice(0, 6).map((client) => {
                  const overdue = isDateOverdue(client.nextFollowUpDate);
                  const today = isDateToday(client.nextFollowUpDate);
                  return (
                    <div
                      key={client.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-3.5 hover:bg-slate-50/70 transition-colors"
                    >
                      <button
                        type="button"
                        onClick={() => onSelectClient(client)}
                        className="flex items-center gap-3 min-w-0 text-left"
                      >
                        <Avatar name={client.name} src={client.avatarUrl} size="sm" />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 text-sm font-medium text-slate-900">
                            <span className="truncate">{client.name}</span>
                            <span className="text-slate-300" aria-hidden="true">·</span>
                            <span className="text-slate-500 font-normal truncate">
                              {client.company}
                            </span>
                          </div>
                          <div className="mt-0.5 text-xs text-slate-600 truncate">
                            {client.nextFollowUpNote || 'Scheduled check-in'}
                          </div>
                        </div>
                      </button>

                      <div className="flex items-center gap-3 shrink-0 pl-11 sm:pl-0">
                        <span
                          className={`inline-flex items-center gap-1 text-xs font-mono tabular-nums ${
                            overdue
                              ? 'text-red-700 font-medium'
                              : today
                              ? 'text-amber-700 font-medium'
                              : 'text-slate-500'
                          }`}
                        >
                          <Calendar className="h-3.5 w-3.5" />
                          {overdue
                            ? `Overdue (${formatShortDate(client.nextFollowUpDate)})`
                            : today
                            ? 'Today'
                            : formatShortDate(client.nextFollowUpDate)}
                        </span>
                        <button
                          type="button"
                          onClick={() => completeClientFollowUp(client.id)}
                          aria-label={`Mark follow-up done for ${client.name}`}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
                        >
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                          Done
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Active Projects */}
          <section className="rounded-xl border border-slate-200 bg-white">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Active Projects</h2>
                <p className="text-xs text-slate-500">Milestone completion and target deadlines</p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('projects')}
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap shrink-0"
              >
                Open Tracker
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            {activeProjects.length === 0 ? (
              <div className="p-6 text-sm text-slate-500">
                No active projects right now.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {activeProjects.map((project) => {
                  const client = state.clients.find((c) => c.id === project.clientId);
                  const completed = project.milestones.filter((m) => m.completed).length;
                  const total = project.milestones.length;
                  const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
                  const loggedMinutes = state.timeEntries
                    .filter((t) => t.projectId === project.id)
                    .reduce((s, t) => s + t.minutes, 0);

                  return (
                    <div key={project.id} className="px-5 py-4">
                      <div className="flex items-start justify-between gap-4">
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-slate-900 truncate">
                            {project.title}
                          </div>
                          <div className="mt-0.5 text-xs text-slate-500">
                            {client?.company ?? 'Unknown Client'} · {project.billingType} · Due{' '}
                            <span className="font-mono tabular-nums">
                              {formatDate(project.deadline)}
                            </span>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="font-mono text-xs font-medium text-slate-700 tabular-nums">
                            {completed}/{total} milestones
                          </div>
                          <div className="mt-0.5 inline-flex items-center gap-1 text-xs text-slate-500 font-mono tabular-nums">
                            <Clock className="h-3 w-3" />
                            {formatHours(loggedMinutes)}
                          </div>
                        </div>
                      </div>
                      <div className="mt-3 h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-blue-700 transition-all"
                          style={{width: `${pct}%`}}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* Right 5 cols: Pipeline Snapshot + Recent Activity */}
        <div className="lg:col-span-5 space-y-6">
          <section className="rounded-xl border border-slate-200 bg-white">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Pipeline Snapshot</h2>
                <p className="text-xs text-slate-500">Top open opportunities</p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('pipeline')}
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap shrink-0"
              >
                View Board
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
            {openDeals.length === 0 ? (
              <div className="p-6 text-sm text-slate-500">No open deals in pipeline.</div>
            ) : (
              <div className="divide-y divide-slate-100">
                {openDeals.slice(0, 5).map((deal) => {
                  const client = state.clients.find((c) => c.id === deal.clientId);
                  return (
                    <div
                      key={deal.id}
                      className="flex items-center justify-between gap-3 px-5 py-3.5"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-slate-900 truncate">
                          {deal.title}
                        </div>
                        <div className="mt-0.5 text-xs text-slate-500 truncate">
                          {client?.company ?? 'Client'} · {deal.stage} · {deal.probability}%
                        </div>
                      </div>
                      <div className="font-mono text-sm font-semibold text-slate-900 tabular-nums shrink-0">
                        {formatCurrency(deal.value)}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <section className="rounded-xl border border-slate-200 bg-white">
            <div className="border-b border-slate-200 px-5 py-4">
              <h2 className="text-base font-semibold text-slate-900">Recent Client Activity</h2>
              <p className="text-xs text-slate-500">Latest logged calls, emails, and notes</p>
            </div>
            {recentInteractions.length === 0 ? (
              <div className="p-6 text-sm text-slate-500">
                No interactions logged yet.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {recentInteractions.map((item) => {
                  const client = state.clients.find((c) => c.id === item.clientId);
                  return (
                    <div key={item.id} className="px-5 py-3.5">
                      <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                        <button
                          type="button"
                          onClick={() => client && onSelectClient(client)}
                          className="font-medium text-slate-800 hover:text-blue-700 truncate text-left"
                        >
                          {client ? `${client.name} · ${client.company}` : 'Unknown Client'}
                        </button>
                        <span className="font-mono tabular-nums shrink-0">
                          {item.type} · {formatShortDate(item.occurredAt)}
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-slate-600 line-clamp-2 leading-relaxed">
                        {item.summary}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
