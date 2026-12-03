import {useMemo, useState} from 'react';
import {CheckCircle2, Eye, Search, Send, Trash2} from 'lucide-react';
import {useCRM} from '../context/CRMContext';
import {Invoice, InvoiceStatus} from '../types/crm';
import {
  calcInvoiceTotals,
  formatCurrency,
  formatDate,
  INVOICE_STATUS_TEXT_COLOR,
} from '../utils/formatters';
import {ConfirmModal} from '../components/ConfirmModal';

interface InvoicesViewProps {
  onNewInvoice: () => void;
  onPreviewInvoice: (invoice: Invoice) => void;
}

type StatusFilter = 'All' | InvoiceStatus;
const STATUS_FILTERS: StatusFilter[] = ['All', 'Draft', 'Sent', 'Paid', 'Overdue'];

export function InvoicesView({onNewInvoice, onPreviewInvoice}: InvoicesViewProps) {
  const {state, setInvoiceStatus, deleteInvoice} = useCRM();
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('All');
  const [search, setSearch] = useState('');
  const [invoiceToDelete, setInvoiceToDelete] = useState<Invoice | null>(null);

  const summary = useMemo(() => {
    let paid = 0;
    let sent = 0;
    let overdue = 0;
    let draft = 0;
    for (const inv of state.invoices) {
      const {total} = calcInvoiceTotals(inv);
      if (inv.status === 'Paid') paid += total;
      else if (inv.status === 'Sent') sent += total;
      else if (inv.status === 'Overdue') overdue += total;
      else draft += total;
    }
    return {paid, sent, overdue, draft};
  }, [state.invoices]);

  const filteredInvoices = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...state.invoices]
      .sort((a, b) => b.issueDate.localeCompare(a.issueDate))
      .filter((inv) => {
        if (statusFilter !== 'All' && inv.status !== statusFilter) return false;
        if (!q) return true;
        const client = state.clients.find((c) => c.id === inv.clientId);
        return (
          inv.invoiceNumber.toLowerCase().includes(q) ||
          (client?.name.toLowerCase().includes(q) ?? false) ||
          (client?.company.toLowerCase().includes(q) ?? false)
        );
      });
  }, [state.invoices, state.clients, statusFilter, search]);

  if (state.invoices.length === 0) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-10 text-center max-w-xl mx-auto mt-6">
        <h2 className="text-lg font-semibold text-slate-900">No invoices created yet</h2>
        <p className="mt-2 text-sm text-slate-600">
          Generate itemized invoices directly from your unbilled project hours or fixed-fee milestones, then export print-ready PDFs.
        </p>
        <button
          type="button"
          onClick={onNewInvoice}
          className="mt-5 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
        >
          Create First Invoice
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Financial Totals Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs font-medium text-slate-500">Collected (Paid)</div>
          <div className="mt-1.5 font-mono text-xl font-semibold text-emerald-700 tabular-nums">
            {formatCurrency(summary.paid)}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs font-medium text-slate-500">Awaiting Payment</div>
          <div className="mt-1.5 font-mono text-xl font-semibold text-blue-700 tabular-nums">
            {formatCurrency(summary.sent)}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs font-medium text-slate-500">Overdue</div>
          <div className="mt-1.5 font-mono text-xl font-semibold text-red-700 tabular-nums">
            {formatCurrency(summary.overdue)}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs font-medium text-slate-500">Drafts</div>
          <div className="mt-1.5 font-mono text-xl font-semibold text-slate-700 tabular-nums">
            {formatCurrency(summary.draft)}
          </div>
        </div>
      </section>

      {/* Filter & Search Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="relative w-full md:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search invoice # or client..."
            aria-label="Search invoices"
            className="w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 border border-slate-200 self-start overflow-x-auto">
          {STATUS_FILTERS.map((st) => {
            const count =
              st === 'All'
                ? state.invoices.length
                : state.invoices.filter((inv) => inv.status === st).length;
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

      {/* Invoices Table */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        {filteredInvoices.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm text-slate-600">No invoices match your filters.</p>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setStatusFilter('All');
              }}
              className="mt-3 text-xs font-medium text-blue-700 hover:text-blue-800"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-3 pl-5 pr-4">Invoice</th>
                  <th className="py-3 px-4">Client</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Issued</th>
                  <th className="py-3 px-4">Due</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                  <th className="py-3 pl-4 pr-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredInvoices.map((inv) => {
                  const client = state.clients.find((c) => c.id === inv.clientId);
                  const {total} = calcInvoiceTotals(inv);
                  return (
                    <tr key={inv.id} className="hover:bg-slate-50 transition-colors">
                      <td className="py-3 pl-5 pr-4 font-mono text-xs font-semibold text-slate-900 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onPreviewInvoice(inv)}
                          className="hover:text-blue-700 transition-colors"
                        >
                          {inv.invoiceNumber}
                        </button>
                      </td>
                      <td className="py-3 px-4">
                        <div className="text-sm font-medium text-slate-900">
                          {client?.company ?? 'Unknown Client'}
                        </div>
                        <div className="text-xs text-slate-500">{client?.name ?? ''}</div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className={`text-xs font-medium ${INVOICE_STATUS_TEXT_COLOR[inv.status]}`}>
                          {inv.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono text-xs tabular-nums text-slate-500 whitespace-nowrap">
                        {formatDate(inv.issueDate)}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs tabular-nums text-slate-600 whitespace-nowrap">
                        {formatDate(inv.dueDate)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                        {formatCurrency(total)}
                      </td>
                      <td className="py-3 pl-4 pr-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onPreviewInvoice(inv)}
                            title="Preview & Print"
                            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            View
                          </button>
                          {inv.status === 'Draft' && (
                            <button
                              type="button"
                              onClick={() => setInvoiceStatus(inv.id, 'Sent')}
                              title="Mark Sent"
                              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-blue-700 hover:bg-blue-50 transition-colors"
                            >
                              <Send className="h-3.5 w-3.5" />
                              Send
                            </button>
                          )}
                          {(inv.status === 'Sent' || inv.status === 'Overdue') && (
                            <button
                              type="button"
                              onClick={() => setInvoiceStatus(inv.id, 'Paid')}
                              title="Mark Paid"
                              className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-100 transition-colors"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Paid
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setInvoiceToDelete(inv)}
                            aria-label={`Delete ${inv.invoiceNumber}`}
                            className="rounded p-1 text-slate-400 hover:text-red-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmModal
        open={Boolean(invoiceToDelete)}
        title="Delete Invoice"
        message={`Delete ${invoiceToDelete?.invoiceNumber}? Any linked billable hours will automatically return to unbilled status.`}
        confirmLabel="Delete Invoice"
        destructive
        onConfirm={() => invoiceToDelete && deleteInvoice(invoiceToDelete.id)}
        onCancel={() => setInvoiceToDelete(null)}
      />
    </div>
  );
}
