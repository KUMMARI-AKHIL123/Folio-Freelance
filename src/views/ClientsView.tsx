import {useMemo, useState} from 'react';
import {Search} from 'lucide-react';
import {useCRM} from '../context/CRMContext';
import {Client, ClientStatus} from '../types/crm';
import {
  calcInvoiceTotals,
  CLIENT_STATUS_TEXT_COLOR,
  formatCurrency,
  formatShortDate,
  isDateOverdue,
} from '../utils/formatters';
import {Avatar} from '../components/Avatar';

interface ClientsViewProps {
  onSelectClient: (client: Client) => void;
  onNewClient: () => void;
}

type StatusFilter = 'All' | ClientStatus;
const STATUS_FILTERS: StatusFilter[] = ['All', 'Retainer', 'Active', 'Lead', 'Past'];

export function ClientsView({onSelectClient, onNewClient}: ClientsViewProps) {
  const {state} = useCRM();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('All');

  const filteredClients = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.clients.filter((c) => {
      if (statusFilter !== 'All' && c.status !== statusFilter) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.company.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.industry.toLowerCase().includes(q)
      );
    });
  }, [state.clients, search, statusFilter]);

  if (state.clients.length === 0) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-10 text-center max-w-xl mx-auto mt-6">
        <h2 className="text-lg font-semibold text-slate-900">No clients yet</h2>
        <p className="mt-2 text-sm text-slate-600">
          Add your first client or prospect to track contact details, rates, follow-up reminders, and conversation history.
        </p>
        <button
          type="button"
          onClick={onNewClient}
          className="mt-5 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
        >
          Add First Client
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="relative w-full md:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, company, industry..."
            aria-label="Search clients"
            className="w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 border border-slate-200 self-start overflow-x-auto">
          {STATUS_FILTERS.map((st) => {
            const count =
              st === 'All'
                ? state.clients.length
                : state.clients.filter((c) => c.status === st).length;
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

      {/* Table */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        {filteredClients.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm text-slate-600">No clients match your current filters.</p>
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
                  <th className="py-3 pl-5 pr-4">Client</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Sector</th>
                  <th className="py-3 px-4">Next Follow-Up</th>
                  <th className="py-3 px-4 text-right">Rate</th>
                  <th className="py-3 pl-4 pr-5 text-right">Lifetime Paid</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredClients.map((client) => {
                  const lifetimePaid = state.invoices
                    .filter((inv) => inv.clientId === client.id && inv.status === 'Paid')
                    .reduce((sum, inv) => sum + calcInvoiceTotals(inv).total, 0);
                  const followOverdue = isDateOverdue(client.nextFollowUpDate);

                  return (
                    <tr
                      key={client.id}
                      onClick={() => onSelectClient(client)}
                      className="cursor-pointer hover:bg-slate-50 transition-colors"
                    >
                      <td className="py-3 pl-5 pr-4">
                        <div className="flex items-center gap-3 min-w-0">
                          <Avatar name={client.name} src={client.avatarUrl} size="sm" />
                          <div className="min-w-0">
                            <div className="font-medium text-slate-900 truncate">{client.name}</div>
                            <div className="text-xs text-slate-500 truncate">
                              {client.company} · {client.email}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className={`text-xs font-medium ${CLIENT_STATUS_TEXT_COLOR[client.status]}`}>
                          {client.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                        {client.industry || '—'}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        {client.nextFollowUpDate ? (
                          <span
                            className={`font-mono text-xs tabular-nums ${
                              followOverdue ? 'text-red-700 font-medium' : 'text-slate-600'
                            }`}
                          >
                            {formatShortDate(client.nextFollowUpDate)}
                            {followOverdue ? ' (Overdue)' : ''}
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400">None</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-xs text-slate-700 whitespace-nowrap">
                        {client.monthlyRetainer > 0
                          ? `${formatCurrency(client.monthlyRetainer)}/mo`
                          : `${formatCurrency(client.hourlyRate)}/hr`}
                      </td>
                      <td className="py-3 pl-4 pr-5 text-right font-mono tabular-nums font-medium text-slate-900 whitespace-nowrap">
                        {formatCurrency(lifetimePaid)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
