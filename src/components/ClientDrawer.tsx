import React, {useState} from 'react';
import {
  Calendar,
  Check,
  Edit3,
  Mail,
  Phone,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {useCRM} from '../context/CRMContext';
import {Client, InteractionType} from '../types/crm';
import {
  calcInvoiceTotals,
  CLIENT_STATUS_TEXT_COLOR,
  formatCurrency,
  formatDate,
  formatHours,
  INVOICE_STATUS_TEXT_COLOR,
  isDateOverdue,
  PROJECT_STATUS_TEXT_COLOR,
} from '../utils/formatters';
import {Avatar} from './Avatar';
import {ConfirmModal} from './ConfirmModal';

interface ClientDrawerProps {
  client: Client | null;
  onClose: () => void;
  onEditClient: (client: Client) => void;
  onNewDealForClient: (clientId: string) => void;
  onNewProjectForClient: (clientId: string) => void;
  onNewInvoiceForClient: (clientId: string) => void;
}

const INTERACTION_TYPES: InteractionType[] = ['Call', 'Email', 'Meeting', 'Note'];

export function ClientDrawer({
  client,
  onClose,
  onEditClient,
  onNewDealForClient,
  onNewProjectForClient,
  onNewInvoiceForClient,
}: ClientDrawerProps) {
  const {
    state,
    addInteraction,
    deleteInteraction,
    completeClientFollowUp,
    deleteClient,
  } = useCRM();

  const [interactionType, setInteractionType] = useState<InteractionType>('Note');
  const [summary, setSummary] = useState('');
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  if (!client) return null;

  const clientInteractions = state.interactions
    .filter((i) => i.clientId === client.id)
    .sort((a, b) => b.occurredAt.localeCompare(a.occurredAt));

  const clientDeals = state.deals.filter((d) => d.clientId === client.id);
  const clientProjects = state.projects.filter((p) => p.clientId === client.id);
  const clientInvoices = state.invoices.filter((inv) => inv.clientId === client.id);
  const clientTime = state.timeEntries.filter((t) => t.clientId === client.id);

  const totalCollected = clientInvoices
    .filter((inv) => inv.status === 'Paid')
    .reduce((sum, inv) => sum + calcInvoiceTotals(inv).total, 0);

  const unbilledMinutes = clientTime
    .filter((t) => t.billable && !t.invoiceId)
    .reduce((sum, t) => sum + t.minutes, 0);

  const handleLogSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!summary.trim()) return;
    addInteraction({
      clientId: client.id,
      type: interactionType,
      summary: summary.trim(),
    });
    setSummary('');
  };

  const followUpOverdue = isDateOverdue(client.nextFollowUpDate);

  return (
    <>
      <div
        className="fixed inset-0 z-40 flex justify-end bg-slate-900/30"
        role="dialog"
        aria-modal="true"
        aria-label={`Client details for ${client.name}`}
      >
        <div
          className="fixed inset-0"
          onClick={onClose}
          aria-hidden="true"
        />
        <aside className="relative z-10 flex h-full w-full max-w-2xl flex-col border-l border-slate-200 bg-white shadow-xl">
          {/* Header */}
          <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-5">
            <div className="flex items-center gap-4 min-w-0">
              <Avatar name={client.name} src={client.avatarUrl} size="lg" />
              <div className="min-w-0">
                <h2 className="text-lg font-semibold text-slate-900 truncate">
                  {client.name}
                </h2>
                <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm text-slate-500">
                  <span>{client.role ? `${client.role}, ${client.company}` : client.company}</span>
                  <span aria-hidden="true">·</span>
                  <span className={`font-medium ${CLIENT_STATUS_TEXT_COLOR[client.status]}`}>
                    {client.status}
                  </span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onEditClient(client)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
              >
                <Edit3 className="h-3.5 w-3.5" />
                Edit
              </button>
              <button
                type="button"
                onClick={() => setConfirmDeleteOpen(true)}
                aria-label="Delete client"
                className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 hover:border-red-200 hover:bg-red-50 hover:text-red-600 transition-colors"
              >
                <Trash2 className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close drawer"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* Scrollable Body */}
          <div className="flex-1 overflow-y-auto px-6 py-6 space-y-8">
            {/* Contact & Financial Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-b border-slate-200 pb-6">
              <div>
                <div className="text-xs font-medium text-slate-500">Contact</div>
                <div className="mt-1.5 space-y-1 text-sm text-slate-800">
                  <a
                    href={`mailto:${client.email}`}
                    className="flex items-center gap-2 hover:text-blue-700 transition-colors truncate"
                  >
                    <Mail className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    <span className="truncate">{client.email}</span>
                  </a>
                  {client.phone && (
                    <div className="flex items-center gap-2 text-slate-600">
                      <Phone className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                      <span className="tabular-nums">{client.phone}</span>
                    </div>
                  )}
                </div>
              </div>
              <div>
                <div className="text-xs font-medium text-slate-500">Rates & Revenue</div>
                <div className="mt-1.5 space-y-1 text-sm text-slate-800 tabular-nums font-mono">
                  <div>{formatCurrency(client.hourlyRate)}/hr</div>
                  {client.monthlyRetainer > 0 && (
                    <div className="text-xs text-slate-500">
                      Retainer: {formatCurrency(client.monthlyRetainer)}/mo
                    </div>
                  )}
                  <div className="text-xs text-slate-500">
                    Collected: {formatCurrency(totalCollected)}
                  </div>
                </div>
              </div>
              <div>
                <div className="text-xs font-medium text-slate-500">Unbilled & Sector</div>
                <div className="mt-1.5 space-y-1 text-sm text-slate-800">
                  <div className="font-mono tabular-nums">
                    {formatHours(unbilledMinutes)} unbilled
                  </div>
                  <div className="text-xs text-slate-500">
                    {client.industry || 'General Studio'}
                  </div>
                </div>
              </div>
            </div>

            {/* Next Follow-up */}
            {client.nextFollowUpDate && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs font-medium">
                    <Calendar className="h-3.5 w-3.5 text-slate-500" />
                    <span className={followUpOverdue ? 'text-red-700' : 'text-slate-700'}>
                      {followUpOverdue ? 'Overdue Follow-up' : 'Scheduled Follow-up'} ·{' '}
                      <span className="font-mono tabular-nums">
                        {formatDate(client.nextFollowUpDate)}
                      </span>
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-slate-800">
                    {client.nextFollowUpNote || 'Check in with client'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => completeClientFollowUp(client.id)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
                >
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                  Mark Done
                </button>
              </div>
            )}

            {/* Notes */}
            {client.notes && (
              <div>
                <h3 className="text-xs font-semibold text-slate-500">Client Notes</h3>
                <p className="mt-1.5 text-sm text-slate-700 leading-relaxed">{client.notes}</p>
              </div>
            )}

            {/* Quick Links to Deals / Projects / Invoices */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 border-t border-slate-200 pt-6">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-semibold text-slate-900">
                    Deals ({clientDeals.length})
                  </h3>
                  <button
                    type="button"
                    onClick={() => onNewDealForClient(client.id)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap shrink-0"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Deal
                  </button>
                </div>
                {clientDeals.length === 0 ? (
                  <p className="text-xs text-slate-500">No deals linked yet.</p>
                ) : (
                  <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
                    {clientDeals.map((d) => (
                      <div key={d.id} className="px-3 py-2.5 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-slate-800 truncate">{d.title}</div>
                          <div className="text-xs text-slate-500">
                            {d.stage} · Close {formatDate(d.expectedCloseDate)}
                          </div>
                        </div>
                        <div className="text-sm font-mono tabular-nums font-medium text-slate-900 shrink-0">
                          {formatCurrency(d.value)}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-semibold text-slate-900">
                    Projects ({clientProjects.length})
                  </h3>
                  <button
                    type="button"
                    onClick={() => onNewProjectForClient(client.id)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap shrink-0"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Project
                  </button>
                </div>
                {clientProjects.length === 0 ? (
                  <p className="text-xs text-slate-500">No active projects yet.</p>
                ) : (
                  <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
                    {clientProjects.map((p) => {
                      const done = p.milestones.filter((m) => m.completed).length;
                      return (
                        <div key={p.id} className="px-3 py-2.5 flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-sm font-medium text-slate-800 truncate">{p.title}</div>
                            <div className="text-xs text-slate-500">
                              <span className={PROJECT_STATUS_TEXT_COLOR[p.status]}>{p.status}</span>
                              <span aria-hidden="true"> · </span>
                              <span className="tabular-nums">
                                {done}/{p.milestones.length} milestones
                              </span>
                            </div>
                          </div>
                          <div className="text-xs font-mono tabular-nums text-slate-600 shrink-0">
                            {p.billingType}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Client Invoices */}
            <div className="border-t border-slate-200 pt-6">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold text-slate-900">
                  Invoices ({clientInvoices.length})
                </h3>
                <button
                  type="button"
                  onClick={() => onNewInvoiceForClient(client.id)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap shrink-0"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Create Invoice
                </button>
              </div>
              {clientInvoices.length === 0 ? (
                <p className="text-xs text-slate-500">No invoices issued for this client.</p>
              ) : (
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
                  {clientInvoices.map((inv) => {
                    const {total} = calcInvoiceTotals(inv);
                    return (
                      <div key={inv.id} className="px-3 py-2.5 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="font-mono text-xs font-medium text-slate-900">
                            {inv.invoiceNumber}
                          </span>
                          <span className="text-xs text-slate-500">
                            Due {formatDate(inv.dueDate)}
                          </span>
                          <span className={`text-xs font-medium ${INVOICE_STATUS_TEXT_COLOR[inv.status]}`}>
                            {inv.status}
                          </span>
                        </div>
                        <span className="font-mono tabular-nums text-sm font-medium text-slate-900">
                          {formatCurrency(total)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Interaction Log */}
            <div className="border-t border-slate-200 pt-6">
              <h3 className="text-sm font-semibold text-slate-900 mb-3">Interaction Log</h3>

              <form onSubmit={handleLogSubmit} className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-3">
                <div className="flex items-center gap-1.5 flex-wrap">
                  {INTERACTION_TYPES.map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setInteractionType(t)}
                      className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                        interactionType === t
                          ? 'bg-slate-900 text-white'
                          : 'bg-white text-slate-600 border border-slate-200 hover:text-slate-900'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={summary}
                    onChange={(e) => setSummary(e.target.value)}
                    placeholder={`Log a ${interactionType.toLowerCase()} summary...`}
                    className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={!summary.trim()}
                    className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-40 transition-colors whitespace-nowrap shrink-0"
                  >
                    Log
                  </button>
                </div>
              </form>

              <div className="mt-4 space-y-3">
                {clientInteractions.length === 0 ? (
                  <p className="text-xs text-slate-500 py-2">
                    No interactions logged yet. Record your first call, email, or meeting above.
                  </p>
                ) : (
                  clientInteractions.map((item) => (
                    <div
                      key={item.id}
                      className="group flex items-start justify-between gap-3 border-b border-slate-100 pb-3 last:border-b-0"
                    >
                      <div>
                        <div className="flex items-center gap-2 text-xs text-slate-500">
                          <span className="font-medium text-slate-800">{item.type}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">{formatDate(item.occurredAt)}</span>
                        </div>
                        <p className="mt-1 text-sm text-slate-700 leading-relaxed">{item.summary}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => deleteInteraction(item.id)}
                        aria-label="Delete interaction"
                        className="opacity-0 group-hover:opacity-100 rounded p-1 text-slate-400 hover:text-red-600 transition-opacity"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </aside>
      </div>

      <ConfirmModal
        open={confirmDeleteOpen}
        title="Delete Client"
        message={`Remove ${client.name} (${client.company}) along with all linked deals, projects, time entries, and invoices? This cannot be undone.`}
        confirmLabel="Delete Client"
        destructive
        onConfirm={() => {
          deleteClient(client.id);
          onClose();
        }}
        onCancel={() => setConfirmDeleteOpen(false)}
      />
    </>
  );
}
