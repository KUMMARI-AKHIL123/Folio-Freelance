import {CheckCircle2, Printer, Send, X} from 'lucide-react';
import {useCRM} from '../context/CRMContext';
import {Invoice} from '../types/crm';
import {
  calcInvoiceTotals,
  formatCurrency,
  formatDate,
  INVOICE_STATUS_TEXT_COLOR,
} from '../utils/formatters';

interface InvoicePreviewModalProps {
  invoice: Invoice | null;
  onClose: () => void;
}

export function InvoicePreviewModal({invoice, onClose}: InvoicePreviewModalProps) {
  const {state, setInvoiceStatus} = useCRM();

  if (!invoice) return null;

  const client = state.clients.find((c) => c.id === invoice.clientId);
  const project = state.projects.find((p) => p.id === invoice.projectId);
  const {subtotal, tax, total} = calcInvoiceTotals(invoice);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 overflow-y-auto print:static print:bg-white print:p-0 print:overflow-visible"
      role="dialog"
      aria-modal="true"
      aria-label={`Invoice ${invoice.invoiceNumber}`}
    >
      <div className="w-full max-w-3xl rounded-xl border border-slate-200 bg-white shadow-xl print-only-sheet my-auto">
        {/* Action Bar (Hidden when printing) */}
        <div className="no-print flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-6 py-4">
          <div className="flex items-center gap-3">
            <span className="font-mono text-sm font-semibold text-slate-900">
              {invoice.invoiceNumber}
            </span>
            <span className="text-slate-300" aria-hidden="true">·</span>
            <span className={`text-xs font-medium ${INVOICE_STATUS_TEXT_COLOR[invoice.status]}`}>
              {invoice.status}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {invoice.status === 'Draft' && (
              <button
                type="button"
                onClick={() => setInvoiceStatus(invoice.id, 'Sent')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
              >
                <Send className="h-3.5 w-3.5" />
                Mark Sent
              </button>
            )}
            {invoice.status !== 'Paid' && (
              <button
                type="button"
                onClick={() => setInvoiceStatus(invoice.id, 'Paid')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-100 transition-colors whitespace-nowrap shrink-0"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Mark Paid
              </button>
            )}
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
            >
              <Printer className="h-3.5 w-3.5" />
              Print / PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close invoice preview"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Printable Invoice Sheet */}
        <div className="p-8 sm:p-10 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-6 border-b border-slate-200 pb-6">
            <div>
              <div className="font-display text-xl font-bold text-slate-900">
                {state.profile.studioName}
              </div>
              <div className="mt-1 text-sm text-slate-600">{state.profile.name}</div>
              <div className="text-sm text-slate-500">{state.profile.email}</div>
            </div>
            <div className="sm:text-right">
              <div className="text-xs font-medium text-slate-500">Invoice Number</div>
              <div className="font-mono text-lg font-semibold text-slate-900 tabular-nums">
                {invoice.invoiceNumber}
              </div>
              <div className="mt-2 text-xs text-slate-500 space-y-0.5 tabular-nums">
                <div>Issued: {formatDate(invoice.issueDate)}</div>
                <div>Due: {formatDate(invoice.dueDate)}</div>
                {invoice.paidDate && (
                  <div className="text-emerald-700 font-medium">
                    Paid: {formatDate(invoice.paidDate)}
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div>
              <div className="text-xs font-medium text-slate-500">Bill To</div>
              <div className="mt-1 text-sm font-semibold text-slate-900">
                {client?.company || 'Client'}
              </div>
              <div className="text-sm text-slate-700">{client?.name}</div>
              <div className="text-sm text-slate-500">{client?.email}</div>
            </div>
            {project && (
              <div className="sm:text-right">
                <div className="text-xs font-medium text-slate-500">Project Reference</div>
                <div className="mt-1 text-sm font-medium text-slate-800">{project.title}</div>
              </div>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                  <th className="py-2.5 pr-4">Description</th>
                  <th className="py-2.5 px-3 text-right">Qty / Hrs</th>
                  <th className="py-2.5 px-3 text-right">Rate</th>
                  <th className="py-2.5 pl-3 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {invoice.lineItems.map((item) => (
                  <tr key={item.id}>
                    <td className="py-3 pr-4 text-slate-800">{item.description}</td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-600">
                      {item.quantity}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-600">
                      {formatCurrency(item.unitPrice)}
                    </td>
                    <td className="py-3 pl-3 text-right font-mono tabular-nums font-medium text-slate-900">
                      {formatCurrency(item.quantity * item.unitPrice)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 border-t border-slate-200 pt-6">
            <div className="max-w-sm">
              {invoice.notes && (
                <>
                  <div className="text-xs font-medium text-slate-500">Payment Notes</div>
                  <p className="mt-1 text-sm text-slate-600 leading-relaxed">{invoice.notes}</p>
                </>
              )}
            </div>
            <div className="w-full sm:w-64 space-y-2 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums">{formatCurrency(subtotal)}</span>
              </div>
              {invoice.taxRate > 0 && (
                <div className="flex justify-between text-slate-600">
                  <span>Tax ({invoice.taxRate}%)</span>
                  <span className="font-mono tabular-nums">{formatCurrency(tax)}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-semibold text-slate-900">
                <span>Total Due</span>
                <span className="font-mono tabular-nums">{formatCurrency(total)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
