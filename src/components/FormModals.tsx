import React, {useEffect, useMemo, useRef, useState} from 'react';
import {Download, Plus, RotateCcw, Trash2, Upload, X} from 'lucide-react';
import {useCRM} from '../context/CRMContext';
import {
  Client,
  ClientStatus,
  Deal,
  DealStage,
  InvoiceLineItem,
  InvoiceStatus,
  Project,
  ProjectBillingType,
  ProjectStatus,
} from '../types/crm';
import {DEAL_STAGES, formatCurrency, formatHours, todayISO, uid} from '../utils/formatters';
import {ConfirmModal} from './ConfirmModal';

/* ----------------------------- CLIENT MODAL ----------------------------- */

interface ClientFormModalProps {
  open: boolean;
  editingClient: Client | null;
  onClose: () => void;
}

export function ClientFormModal({open, editingClient, onClose}: ClientFormModalProps) {
  const {state, addClient, updateClient} = useCRM();

  const [name, setName] = useState('');
  const [company, setCompany] = useState('');
  const [role, setRole] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [industry, setIndustry] = useState('');
  const [status, setStatus] = useState<ClientStatus>('Lead');
  const [hourlyRate, setHourlyRate] = useState(state.profile.defaultHourlyRate);
  const [monthlyRetainer, setMonthlyRetainer] = useState(0);
  const [nextFollowUpDate, setNextFollowUpDate] = useState('');
  const [nextFollowUpNote, setNextFollowUpNote] = useState('');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (!open) return;
    if (editingClient) {
      setName(editingClient.name);
      setCompany(editingClient.company);
      setRole(editingClient.role);
      setEmail(editingClient.email);
      setPhone(editingClient.phone);
      setIndustry(editingClient.industry);
      setStatus(editingClient.status);
      setHourlyRate(editingClient.hourlyRate);
      setMonthlyRetainer(editingClient.monthlyRetainer);
      setNextFollowUpDate(editingClient.nextFollowUpDate);
      setNextFollowUpNote(editingClient.nextFollowUpNote);
      setNotes(editingClient.notes);
    } else {
      setName('');
      setCompany('');
      setRole('');
      setEmail('');
      setPhone('');
      setIndustry('');
      setStatus('Lead');
      setHourlyRate(state.profile.defaultHourlyRate);
      setMonthlyRetainer(0);
      setNextFollowUpDate('');
      setNextFollowUpNote('');
      setNotes('');
    }
  }, [open, editingClient, state.profile.defaultHourlyRate]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !company.trim()) return;
    const payload = {
      name: name.trim(),
      company: company.trim(),
      role: role.trim(),
      email: email.trim(),
      phone: phone.trim(),
      industry: industry.trim(),
      status,
      hourlyRate: Number(hourlyRate) || 0,
      monthlyRetainer: Number(monthlyRetainer) || 0,
      nextFollowUpDate,
      nextFollowUpNote: nextFollowUpNote.trim(),
      notes: notes.trim(),
      avatarUrl: editingClient?.avatarUrl,
    };
    if (editingClient) {
      updateClient(editingClient.id, payload);
    } else {
      addClient(payload);
    }
    onClose();
  };

  return (
    <ModalShell
      title={editingClient ? `Edit ${editingClient.name}` : 'New Client'}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Contact Name *">
            <input
              required
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Elena Vance"
              className={INPUT_CLS}
            />
          </Field>
          <Field label="Company / Studio *">
            <input
              required
              type="text"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              placeholder="e.g. Vance Architecture"
              className={INPUT_CLS}
            />
          </Field>
          <Field label="Role / Title">
            <input
              type="text"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              placeholder="e.g. Founder"
              className={INPUT_CLS}
            />
          </Field>
          <Field label="Industry">
            <input
              type="text"
              value={industry}
              onChange={(e) => setIndustry(e.target.value)}
              placeholder="e.g. B2B SaaS"
              className={INPUT_CLS}
            />
          </Field>
          <Field label="Email">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@company.com"
              className={INPUT_CLS}
            />
          </Field>
          <Field label="Phone">
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+1 (415) 555-0192"
              className={INPUT_CLS}
            />
          </Field>
          <Field label="Relationship Status">
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as ClientStatus)}
              className={INPUT_CLS}
            >
              <option value="Lead">Lead</option>
              <option value="Active">Active</option>
              <option value="Retainer">Retainer</option>
              <option value="Past">Past</option>
            </select>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Hourly Rate ($)">
              <input
                type="number"
                min={0}
                value={hourlyRate}
                onChange={(e) => setHourlyRate(Number(e.target.value))}
                className={`${INPUT_CLS} font-mono tabular-nums`}
              />
            </Field>
            <Field label="Retainer ($/mo)">
              <input
                type="number"
                min={0}
                value={monthlyRetainer}
                onChange={(e) => setMonthlyRetainer(Number(e.target.value))}
                className={`${INPUT_CLS} font-mono tabular-nums`}
              />
            </Field>
          </div>
          <Field label="Next Follow-Up Date">
            <input
              type="date"
              value={nextFollowUpDate}
              onChange={(e) => setNextFollowUpDate(e.target.value)}
              className={`${INPUT_CLS} font-mono tabular-nums`}
            />
          </Field>
          <Field label="Follow-Up Reminder">
            <input
              type="text"
              value={nextFollowUpNote}
              onChange={(e) => setNextFollowUpNote(e.target.value)}
              placeholder="e.g. Send revised proposal"
              className={INPUT_CLS}
            />
          </Field>
        </div>
        <Field label="Working Notes">
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Preferences, key stakeholders, billing notes..."
            className={INPUT_CLS}
          />
        </Field>
        <ModalFooter onClose={onClose} submitLabel={editingClient ? 'Save Changes' : 'Create Client'} />
      </form>
    </ModalShell>
  );
}

/* ----------------------------- DEAL MODAL ----------------------------- */

interface DealFormModalProps {
  open: boolean;
  editingDeal: Deal | null;
  defaultClientId?: string;
  onClose: () => void;
}

export function DealFormModal({open, editingDeal, defaultClientId, onClose}: DealFormModalProps) {
  const {state, addDeal, updateDeal} = useCRM();

  const [clientId, setClientId] = useState('');
  const [title, setTitle] = useState('');
  const [value, setValue] = useState(5000);
  const [stage, setStage] = useState<DealStage>('Lead');
  const [probability, setProbability] = useState(25);
  const [expectedCloseDate, setExpectedCloseDate] = useState(todayISO());
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (!open) return;
    if (editingDeal) {
      setClientId(editingDeal.clientId);
      setTitle(editingDeal.title);
      setValue(editingDeal.value);
      setStage(editingDeal.stage);
      setProbability(editingDeal.probability);
      setExpectedCloseDate(editingDeal.expectedCloseDate);
      setNotes(editingDeal.notes);
    } else {
      setClientId(defaultClientId || state.clients[0]?.id || '');
      setTitle('');
      setValue(5000);
      setStage('Lead');
      setProbability(25);
      setExpectedCloseDate(todayISO());
      setNotes('');
    }
  }, [open, editingDeal, defaultClientId, state.clients]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !clientId) return;
    const payload = {
      clientId,
      title: title.trim(),
      value: Number(value) || 0,
      stage,
      probability: Math.min(100, Math.max(0, Number(probability) || 0)),
      expectedCloseDate,
      notes: notes.trim(),
    };
    if (editingDeal) {
      updateDeal(editingDeal.id, payload);
    } else {
      addDeal(payload);
    }
    onClose();
  };

  return (
    <ModalShell title={editingDeal ? 'Edit Deal' : 'New Deal'} onClose={onClose}>
      {state.clients.length === 0 ? (
        <p className="text-sm text-slate-600 py-4">
          Add a client first before creating a deal in your pipeline.
        </p>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <Field label="Client *">
            <select
              required
              value={clientId}
              onChange={(e) => setClientId(e.target.value)}
              className={INPUT_CLS}
            >
              {state.clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} — {c.company}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Deal Title *">
            <input
              required
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Brand Identity & Marketing Site"
              className={INPUT_CLS}
            />
          </Field>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Estimated Value ($)">
              <input
                type="number"
                min={0}
                value={value}
                onChange={(e) => setValue(Number(e.target.value))}
                className={`${INPUT_CLS} font-mono tabular-nums`}
              />
            </Field>
            <Field label="Pipeline Stage">
              <select
                value={stage}
                onChange={(e) => setStage(e.target.value as DealStage)}
                className={INPUT_CLS}
              >
                {DEAL_STAGES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Win Probability (%)">
              <input
                type="number"
                min={0}
                max={100}
                value={probability}
                onChange={(e) => setProbability(Number(e.target.value))}
                className={`${INPUT_CLS} font-mono tabular-nums`}
              />
            </Field>
            <Field label="Expected Close Date">
              <input
                type="date"
                value={expectedCloseDate}
                onChange={(e) => setExpectedCloseDate(e.target.value)}
                className={`${INPUT_CLS} font-mono tabular-nums`}
              />
            </Field>
          </div>
          <Field label="Scope & Notes">
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Deliverables, timeline expectations, decision makers..."
              className={INPUT_CLS}
            />
          </Field>
          <ModalFooter onClose={onClose} submitLabel={editingDeal ? 'Save Deal' : 'Create Deal'} />
        </form>
      )}
    </ModalShell>
  );
}

/* ----------------------------- PROJECT MODAL ----------------------------- */

interface ProjectFormModalProps {
  open: boolean;
  editingProject: Project | null;
  defaultClientId?: string;
  prefillFromDeal?: Deal | null;
  onClose: () => void;
}

export function ProjectFormModal({
  open,
  editingProject,
  defaultClientId,
  prefillFromDeal,
  onClose,
}: ProjectFormModalProps) {
  const {state, addProject, updateProject} = useCRM();

  const [clientId, setClientId] = useState('');
  const [title, setTitle] = useState('');
  const [billingType, setBillingType] = useState<ProjectBillingType>('Fixed');
  const [budget, setBudget] = useState(8000);
  const [hourlyRate, setHourlyRate] = useState(state.profile.defaultHourlyRate);
  const [deadline, setDeadline] = useState(todayISO());
  const [status, setStatus] = useState<ProjectStatus>('Active');
  const [initialMilestonesText, setInitialMilestonesText] = useState('');

  useEffect(() => {
    if (!open) return;
    if (editingProject) {
      setClientId(editingProject.clientId);
      setTitle(editingProject.title);
      setBillingType(editingProject.billingType);
      setBudget(editingProject.budget);
      setHourlyRate(editingProject.hourlyRate);
      setDeadline(editingProject.deadline);
      setStatus(editingProject.status);
      setInitialMilestonesText('');
    } else if (prefillFromDeal) {
      const client = state.clients.find((c) => c.id === prefillFromDeal.clientId);
      setClientId(prefillFromDeal.clientId);
      setTitle(prefillFromDeal.title);
      setBillingType('Fixed');
      setBudget(prefillFromDeal.value);
      setHourlyRate(client?.hourlyRate ?? state.profile.defaultHourlyRate);
      setDeadline(prefillFromDeal.expectedCloseDate || todayISO());
      setStatus('Active');
      setInitialMilestonesText('Kickoff & Discovery\nDesign Concepts\nFinal Delivery');
    } else {
      const cid = defaultClientId || state.clients[0]?.id || '';
      const client = state.clients.find((c) => c.id === cid);
      setClientId(cid);
      setTitle('');
      setBillingType('Fixed');
      setBudget(8000);
      setHourlyRate(client?.hourlyRate ?? state.profile.defaultHourlyRate);
      setDeadline(todayISO());
      setStatus('Active');
      setInitialMilestonesText('Kickoff & Scope Alignment\nCore Deliverable Draft\nFinal Handoff');
    }
  }, [open, editingProject, defaultClientId, prefillFromDeal, state.clients, state.profile.defaultHourlyRate]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !clientId) return;
    if (editingProject) {
      updateProject(editingProject.id, {
        clientId,
        title: title.trim(),
        billingType,
        budget: Number(budget) || 0,
        hourlyRate: Number(hourlyRate) || 0,
        deadline,
        status,
      });
    } else {
      const milestones = initialMilestonesText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
        .map((mTitle) => ({
          id: uid('ms'),
          title: mTitle,
          dueDate: deadline,
          completed: false,
        }));
      addProject({
        clientId,
        dealId: prefillFromDeal?.id,
        title: title.trim(),
        billingType,
        budget: Number(budget) || 0,
        hourlyRate: Number(hourlyRate) || 0,
        deadline,
        status,
        milestones,
      });
    }
    onClose();
  };

  return (
    <ModalShell
      title={editingProject ? 'Edit Project' : prefillFromDeal ? 'Convert Won Deal to Project' : 'New Project'}
      onClose={onClose}
    >
      {state.clients.length === 0 ? (
        <p className="text-sm text-slate-600 py-4">
          Add a client first before creating a project.
        </p>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <Field label="Client *">
            <select
              required
              value={clientId}
              onChange={(e) => setClientId(e.target.value)}
              className={INPUT_CLS}
            >
              {state.clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} — {c.company}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Project Name *">
            <input
              required
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Web App Redesign"
              className={INPUT_CLS}
            />
          </Field>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Billing Model">
              <select
                value={billingType}
                onChange={(e) => setBillingType(e.target.value as ProjectBillingType)}
                className={INPUT_CLS}
              >
                <option value="Fixed">Fixed Scope</option>
                <option value="Hourly">Hourly</option>
                <option value="Retainer">Monthly Retainer</option>
              </select>
            </Field>
            <Field label="Project Status">
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ProjectStatus)}
                className={INPUT_CLS}
              >
                <option value="Active">Active</option>
                <option value="On Hold">On Hold</option>
                <option value="Completed">Completed</option>
              </select>
            </Field>
            <Field label={billingType === 'Retainer' ? 'Monthly Retainer ($)' : 'Budget ($)'}>
              <input
                type="number"
                min={0}
                value={budget}
                onChange={(e) => setBudget(Number(e.target.value))}
                className={`${INPUT_CLS} font-mono tabular-nums`}
              />
            </Field>
            <Field label="Hourly Rate ($)">
              <input
                type="number"
                min={0}
                value={hourlyRate}
                onChange={(e) => setHourlyRate(Number(e.target.value))}
                className={`${INPUT_CLS} font-mono tabular-nums`}
              />
            </Field>
            <Field label="Target Deadline">
              <input
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className={`${INPUT_CLS} font-mono tabular-nums`}
              />
            </Field>
          </div>
          {!editingProject && (
            <Field label="Starter Milestones (one per line)">
              <textarea
                rows={3}
                value={initialMilestonesText}
                onChange={(e) => setInitialMilestonesText(e.target.value)}
                placeholder="Kickoff call&#10;Wireframes&#10;Final handoff"
                className={INPUT_CLS}
              />
            </Field>
          )}
          <ModalFooter onClose={onClose} submitLabel={editingProject ? 'Save Project' : 'Create Project'} />
        </form>
      )}
    </ModalShell>
  );
}

/* ----------------------------- INVOICE MODAL ----------------------------- */

interface InvoiceFormModalProps {
  open: boolean;
  defaultClientId?: string;
  defaultProjectId?: string;
  onClose: () => void;
}

export function InvoiceFormModal({
  open,
  defaultClientId,
  defaultProjectId,
  onClose,
}: InvoiceFormModalProps) {
  const {state, addInvoice} = useCRM();

  const [clientId, setClientId] = useState('');
  const [projectId, setProjectId] = useState('');
  const [issueDate, setIssueDate] = useState(todayISO());
  const [dueDate, setDueDate] = useState('');
  const [status, setStatus] = useState<InvoiceStatus>('Draft');
  const [taxRate, setTaxRate] = useState(state.profile.defaultTaxRate);
  const [notes, setNotes] = useState('Net 14 terms. Thank you for your business.');
  const [lineItems, setLineItems] = useState<InvoiceLineItem[]>([]);
  const [selectedTimeIds, setSelectedTimeIds] = useState<string[]>([]);

  useEffect(() => {
    if (!open) return;
    const cid = defaultClientId || state.clients[0]?.id || '';
    const pid = defaultProjectId || '';
    setClientId(cid);
    setProjectId(pid);
    setIssueDate(todayISO());
    const due = new Date();
    due.setDate(due.getDate() + 14);
    setDueDate(due.toISOString().slice(0, 10));
    setStatus('Draft');
    setTaxRate(state.profile.defaultTaxRate);
    setNotes('Net 14 terms. Wire or ACH preferred.');

    // If opened directly from a project with unbilled hours, auto-select them!
    if (pid) {
      const unbilled = state.timeEntries.filter(
        (t) => t.projectId === pid && t.billable && !t.invoiceId
      );
      const proj = state.projects.find((p) => p.id === pid);
      const client = state.clients.find((c) => c.id === cid);
      const rate = proj?.hourlyRate || client?.hourlyRate || state.profile.defaultHourlyRate;
      if (unbilled.length > 0) {
        setSelectedTimeIds(unbilled.map((u) => u.id));
        setLineItems(
          unbilled.map((u) => ({
            id: uid('li'),
            description: `${u.description} (${u.date})`,
            quantity: Number((u.minutes / 60).toFixed(2)),
            unitPrice: rate,
          }))
        );
        return;
      }
    }

    setSelectedTimeIds([]);
    setLineItems([
      {
        id: uid('li'),
        description: 'Design & consulting services',
        quantity: 1,
        unitPrice: 1500,
      },
    ]);
  }, [open, defaultClientId, defaultProjectId, state.clients, state.projects, state.timeEntries, state.profile.defaultHourlyRate, state.profile.defaultTaxRate]);

  const unbilledForClient = useMemo(() => {
    return state.timeEntries.filter(
      (t) =>
        t.clientId === clientId &&
        t.billable &&
        !t.invoiceId &&
        (!projectId || t.projectId === projectId)
    );
  }, [state.timeEntries, clientId, projectId]);

  const clientProjects = useMemo(
    () => state.projects.filter((p) => p.clientId === clientId),
    [state.projects, clientId]
  );

  if (!open) return null;

  const toggleTimeEntry = (entryId: string) => {
    const entry = state.timeEntries.find((t) => t.id === entryId);
    if (!entry) return;
    if (selectedTimeIds.includes(entryId)) {
      setSelectedTimeIds((prev) => prev.filter((id) => id !== entryId));
    } else {
      const proj = state.projects.find((p) => p.id === entry.projectId);
      const client = state.clients.find((c) => c.id === entry.clientId);
      const rate = proj?.hourlyRate || client?.hourlyRate || state.profile.defaultHourlyRate;
      setSelectedTimeIds((prev) => [...prev, entryId]);
      setLineItems((prev) => [
        ...prev,
        {
          id: uid('li'),
          description: `${entry.description} (${entry.date})`,
          quantity: Number((entry.minutes / 60).toFixed(2)),
          unitPrice: rate,
        },
      ]);
    }
  };

  const subtotal = lineItems.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);
  const total = subtotal * (1 + (Number(taxRate) || 0) / 100);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientId || lineItems.length === 0) return;
    addInvoice(
      {
        clientId,
        projectId: projectId || undefined,
        issueDate,
        dueDate,
        lineItems: lineItems.filter((l) => l.description.trim()),
        taxRate: Number(taxRate) || 0,
        status,
        paidDate: status === 'Paid' ? issueDate : undefined,
        notes: notes.trim(),
      },
      selectedTimeIds
    );
    onClose();
  };

  return (
    <ModalShell title="Create Invoice" onClose={onClose} wide>
      {state.clients.length === 0 ? (
        <p className="text-sm text-slate-600 py-4">
          Add a client first before issuing an invoice.
        </p>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Client *">
              <select
                required
                value={clientId}
                onChange={(e) => {
                  setClientId(e.target.value);
                  setProjectId('');
                  setSelectedTimeIds([]);
                }}
                className={INPUT_CLS}
              >
                {state.clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} — {c.company}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Linked Project (Optional)">
              <select
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                className={INPUT_CLS}
              >
                <option value="">None</option>
                {clientProjects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Issue Date">
              <input
                type="date"
                value={issueDate}
                onChange={(e) => setIssueDate(e.target.value)}
                className={`${INPUT_CLS} font-mono tabular-nums`}
              />
            </Field>
            <Field label="Due Date">
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className={`${INPUT_CLS} font-mono tabular-nums`}
              />
            </Field>
            <Field label="Initial Status">
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as InvoiceStatus)}
                className={INPUT_CLS}
              >
                <option value="Draft">Draft</option>
                <option value="Sent">Sent</option>
                <option value="Paid">Paid</option>
              </select>
            </Field>
            <Field label="Tax Rate (%)">
              <input
                type="number"
                min={0}
                step="0.1"
                value={taxRate}
                onChange={(e) => setTaxRate(Number(e.target.value))}
                className={`${INPUT_CLS} font-mono tabular-nums`}
              />
            </Field>
          </div>

          {/* Unbilled Hours Picker */}
          {unbilledForClient.length > 0 && (
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
              <div className="text-xs font-semibold text-slate-700 mb-2">
                Unbilled Billable Hours Available ({unbilledForClient.length} entries)
              </div>
              <div className="space-y-1.5 max-h-32 overflow-y-auto">
                {unbilledForClient.map((entry) => {
                  const checked = selectedTimeIds.includes(entry.id);
                  return (
                    <label
                      key={entry.id}
                      className="flex items-center justify-between gap-3 rounded-md bg-white px-3 py-1.5 border border-slate-200 text-xs cursor-pointer hover:border-slate-300"
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleTimeEntry(entry.id)}
                          className="rounded border-slate-300 text-blue-700 focus:ring-blue-700"
                        />
                        <span className="truncate text-slate-800">{entry.description}</span>
                      </span>
                      <span className="font-mono tabular-nums text-slate-500 shrink-0">
                        {formatHours(entry.minutes)} · {entry.date}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          {/* Line Items */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-slate-700">Line Items</span>
              <button
                type="button"
                onClick={() =>
                  setLineItems((prev) => [
                    ...prev,
                    {id: uid('li'), description: '', quantity: 1, unitPrice: 0},
                  ])
                }
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap shrink-0"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Line
              </button>
            </div>
            <div className="space-y-2">
              {lineItems.map((item, idx) => (
                <div key={item.id} className="grid grid-cols-12 gap-2 items-center">
                  <input
                    required
                    type="text"
                    value={item.description}
                    onChange={(e) =>
                      setLineItems((prev) =>
                        prev.map((li, i) =>
                          i === idx ? {...li, description: e.target.value} : li
                        )
                      )
                    }
                    placeholder="Service or milestone description"
                    className={`${INPUT_CLS} col-span-6`}
                  />
                  <input
                    type="number"
                    min={0}
                    step="0.25"
                    value={item.quantity}
                    onChange={(e) =>
                      setLineItems((prev) =>
                        prev.map((li, i) =>
                          i === idx ? {...li, quantity: Number(e.target.value)} : li
                        )
                      )
                    }
                    aria-label="Quantity"
                    className={`${INPUT_CLS} col-span-2 font-mono tabular-nums text-right`}
                  />
                  <input
                    type="number"
                    min={0}
                    step="1"
                    value={item.unitPrice}
                    onChange={(e) =>
                      setLineItems((prev) =>
                        prev.map((li, i) =>
                          i === idx ? {...li, unitPrice: Number(e.target.value)} : li
                        )
                      )
                    }
                    aria-label="Unit Price"
                    className={`${INPUT_CLS} col-span-3 font-mono tabular-nums text-right`}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setLineItems((prev) =>
                        prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev
                      )
                    }
                    aria-label="Remove line item"
                    className="col-span-1 flex items-center justify-center p-2 text-slate-400 hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
            <div className="mt-3 flex justify-end text-sm font-semibold text-slate-900 font-mono tabular-nums">
              Total: {formatCurrency(total)}
            </div>
          </div>

          <Field label="Invoice Notes">
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className={INPUT_CLS}
            />
          </Field>

          <ModalFooter onClose={onClose} submitLabel="Create Invoice" />
        </form>
      )}
    </ModalShell>
  );
}

/* ----------------------------- SETTINGS & BACKUP MODAL ----------------------------- */

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
}

export function SettingsModal({open, onClose}: SettingsModalProps) {
  const {
    state,
    updateProfile,
    exportJSON,
    exportClientsCSV,
    exportInvoicesCSV,
    importJSON,
    resetDemoData,
    clearAllData,
  } = useCRM();

  const [name, setName] = useState(state.profile.name);
  const [studioName, setStudioName] = useState(state.profile.studioName);
  const [email, setEmail] = useState(state.profile.email);
  const [defaultHourlyRate, setDefaultHourlyRate] = useState(state.profile.defaultHourlyRate);
  const [defaultTaxRate, setDefaultTaxRate] = useState(state.profile.defaultTaxRate);
  const [confirmAction, setConfirmAction] = useState<'reset' | 'clear' | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setName(state.profile.name);
    setStudioName(state.profile.studioName);
    setEmail(state.profile.email);
    setDefaultHourlyRate(state.profile.defaultHourlyRate);
    setDefaultTaxRate(state.profile.defaultTaxRate);
  }, [open, state.profile]);

  if (!open) return null;

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile({
      name: name.trim() || state.profile.name,
      studioName: studioName.trim() || state.profile.studioName,
      email: email.trim() || state.profile.email,
      defaultHourlyRate: Number(defaultHourlyRate) || 0,
      defaultTaxRate: Number(defaultTaxRate) || 0,
    });
    onClose();
  };

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        importJSON(reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <>
      <ModalShell title="Studio Profile & Data Portability" onClose={onClose} wide>
        <div className="space-y-6">
          <form onSubmit={handleSaveProfile} className="space-y-4 border-b border-slate-200 pb-6">
            <h4 className="text-sm font-semibold text-slate-900">Freelancer Identity & Defaults</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Your Name">
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className={INPUT_CLS}
                />
              </Field>
              <Field label="Studio / Business Name">
                <input
                  type="text"
                  value={studioName}
                  onChange={(e) => setStudioName(e.target.value)}
                  className={INPUT_CLS}
                />
              </Field>
              <Field label="Invoice Email">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={INPUT_CLS}
                />
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Default Rate ($/hr)">
                  <input
                    type="number"
                    min={0}
                    value={defaultHourlyRate}
                    onChange={(e) => setDefaultHourlyRate(Number(e.target.value))}
                    className={`${INPUT_CLS} font-mono tabular-nums`}
                  />
                </Field>
                <Field label="Default Tax (%)">
                  <input
                    type="number"
                    min={0}
                    step="0.1"
                    value={defaultTaxRate}
                    onChange={(e) => setDefaultTaxRate(Number(e.target.value))}
                    className={`${INPUT_CLS} font-mono tabular-nums`}
                  />
                </Field>
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
              >
                Save Profile
              </button>
            </div>
          </form>

          <div className="space-y-3 border-b border-slate-200 pb-6">
            <h4 className="text-sm font-semibold text-slate-900">Export & Backup</h4>
            <p className="text-xs text-slate-500">
              All records are saved automatically in your browser. Download backups or CSV spreadsheets anytime.
            </p>
            <div className="flex flex-wrap gap-2.5 pt-1">
              <button
                type="button"
                onClick={exportJSON}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
              >
                <Download className="h-3.5 w-3.5" />
                Export JSON Backup
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
              >
                <Upload className="h-3.5 w-3.5" />
                Restore JSON
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json"
                onChange={handleFileImport}
                className="hidden"
              />
              <button
                type="button"
                onClick={exportClientsCSV}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
              >
                <Download className="h-3.5 w-3.5" />
                Clients CSV
              </button>
              <button
                type="button"
                onClick={exportInvoicesCSV}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
              >
                <Download className="h-3.5 w-3.5" />
                Invoices CSV
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h4 className="text-sm font-semibold text-slate-900">Workspace Data Reset</h4>
              <p className="text-xs text-slate-500">
                Start from an empty CRM or reload the studio sample records.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setConfirmAction('reset')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reload Sample Data
              </button>
              <button
                type="button"
                onClick={() => setConfirmAction('clear')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-medium text-red-700 hover:bg-red-100 transition-colors whitespace-nowrap shrink-0"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear All Data
              </button>
            </div>
          </div>
        </div>
      </ModalShell>

      <ConfirmModal
        open={confirmAction === 'reset'}
        title="Reload Sample Data"
        message="Replace your current workspace with the default sample clients, deals, projects, and invoices?"
        confirmLabel="Reload Samples"
        onConfirm={resetDemoData}
        onCancel={() => setConfirmAction(null)}
      />

      <ConfirmModal
        open={confirmAction === 'clear'}
        title="Clear Workspace to Blank Slate"
        message="Remove all sample or existing clients, deals, projects, time entries, and invoices so you can start fresh?"
        confirmLabel="Clear Workspace"
        destructive
        onConfirm={clearAllData}
        onCancel={() => setConfirmAction(null)}
      />
    </>
  );
}

/* ----------------------------- SHARED SHELLS ----------------------------- */

const INPUT_CLS =
  'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none';

function Field({label, children}: {label: string; children: React.ReactNode}) {
  return (
    <label className="block space-y-1.5">
      <span className="block text-xs font-medium text-slate-600">{label}</span>
      {children}
    </label>
  );
}

function ModalShell({
  title,
  onClose,
  wide = false,
  children,
}: {
  title: string;
  onClose: () => void;
  wide?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`w-full ${wide ? 'max-w-2xl' : 'max-w-lg'} rounded-xl border border-slate-200 bg-white p-6 shadow-xl my-auto`}
      >
        <div className="flex items-center justify-between gap-4 border-b border-slate-200 pb-4 mb-5">
          <h3 className="text-base font-semibold text-slate-900">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function ModalFooter({onClose, submitLabel}: {onClose: () => void; submitLabel: string}) {
  return (
    <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4 mt-2">
      <button
        type="button"
        onClick={onClose}
        className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
      >
        Cancel
      </button>
      <button
        type="submit"
        className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
      >
        {submitLabel}
      </button>
    </div>
  );
}
