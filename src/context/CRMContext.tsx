import React, {createContext, useCallback, useContext, useEffect, useMemo, useState} from 'react';
import {createEmptyCRMState, createSeedCRMState} from '../data/seedData';
import {
  ActiveTimer,
  Client,
  CRMState,
  Deal,
  DealStage,
  FreelancerProfile,
  Interaction,
  Invoice,
  InvoiceStatus,
  Project,
  TimeEntry,
} from '../types/crm';
import {
  calcInvoiceTotals,
  downloadTextFile,
  escapeCSV,
  todayISO,
  uid,
} from '../utils/formatters';

const STORAGE_KEY = 'foliodesk_crm_v1';

interface ToastMessage {
  id: string;
  text: string;
  tone?: 'neutral' | 'success' | 'warning';
}

interface CRMContextValue {
  state: CRMState;
  toast: ToastMessage | null;
  dismissToast: () => void;
  showToast: (text: string, tone?: ToastMessage['tone']) => void;

  // Profile
  updateProfile: (patch: Partial<FreelancerProfile>) => void;

  // Clients
  addClient: (data: Omit<Client, 'id' | 'createdAt'>) => Client;
  updateClient: (id: string, patch: Partial<Client>) => void;
  deleteClient: (id: string) => void;
  completeClientFollowUp: (clientId: string) => void;

  // Interactions
  addInteraction: (data: Omit<Interaction, 'id' | 'occurredAt'> & {occurredAt?: string}) => void;
  deleteInteraction: (id: string) => void;

  // Deals
  addDeal: (data: Omit<Deal, 'id' | 'createdAt'>) => Deal;
  updateDeal: (id: string, patch: Partial<Deal>) => void;
  moveDealStage: (id: string, stage: DealStage) => void;
  deleteDeal: (id: string) => void;

  // Projects & Milestones
  addProject: (data: Omit<Project, 'id' | 'createdAt'>) => Project;
  updateProject: (id: string, patch: Partial<Project>) => void;
  deleteProject: (id: string) => void;
  toggleMilestone: (projectId: string, milestoneId: string) => void;
  addMilestone: (projectId: string, title: string, dueDate: string) => void;
  deleteMilestone: (projectId: string, milestoneId: string) => void;

  // Time Entries & Live Timer
  addTimeEntry: (data: Omit<TimeEntry, 'id' | 'invoiceId'>) => void;
  deleteTimeEntry: (id: string) => void;
  startTimer: (projectId: string, description: string) => void;
  updateTimerDescription: (description: string) => void;
  stopTimer: () => void;
  discardTimer: () => void;

  // Invoices
  addInvoice: (
    data: Omit<Invoice, 'id' | 'invoiceNumber'>,
    markTimeEntryIds?: string[]
  ) => Invoice;
  updateInvoice: (id: string, patch: Partial<Invoice>) => void;
  setInvoiceStatus: (id: string, status: InvoiceStatus) => void;
  deleteInvoice: (id: string) => void;
  nextInvoiceNumber: () => string;

  // Data portability
  exportJSON: () => void;
  exportClientsCSV: () => void;
  exportInvoicesCSV: () => void;
  importJSON: (raw: string) => boolean;
  resetDemoData: () => void;
  clearAllData: () => void;
}

const CRMContext = createContext<CRMContextValue | null>(null);

function loadInitialState(): CRMState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return createSeedCRMState();
    }
    const parsed = JSON.parse(raw) as Partial<CRMState>;
    if (!parsed || !Array.isArray(parsed.clients) || !parsed.profile) {
      return createSeedCRMState();
    }
    return {
      profile: parsed.profile,
      clients: parsed.clients ?? [],
      interactions: parsed.interactions ?? [],
      deals: parsed.deals ?? [],
      projects: parsed.projects ?? [],
      timeEntries: parsed.timeEntries ?? [],
      invoices: parsed.invoices ?? [],
      activeTimer: parsed.activeTimer ?? null,
    };
  } catch {
    return createSeedCRMState();
  }
}

export function CRMProvider({children}: {children: React.ReactNode}) {
  const [state, setState] = useState<CRMState>(loadInitialState);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota issues silently
    }
  }, [state]);

  const showToast = useCallback((text: string, tone: ToastMessage['tone'] = 'neutral') => {
    const id = uid('toast');
    setToast({id, text, tone});
  }, []);

  const dismissToast = useCallback(() => {
    setToast(null);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => {
      setToast((curr) => (curr?.id === toast.id ? null : curr));
    }, 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const updateProfile = useCallback(
    (patch: Partial<FreelancerProfile>) => {
      setState((prev) => ({...prev, profile: {...prev.profile, ...patch}}));
      showToast('Studio profile updated', 'success');
    },
    [showToast]
  );

  const addClient = useCallback(
    (data: Omit<Client, 'id' | 'createdAt'>): Client => {
      const client: Client = {
        ...data,
        id: uid('cli'),
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({...prev, clients: [client, ...prev.clients]}));
      showToast(`Added ${client.name}`, 'success');
      return client;
    },
    [showToast]
  );

  const updateClient = useCallback(
    (id: string, patch: Partial<Client>) => {
      setState((prev) => ({
        ...prev,
        clients: prev.clients.map((c) => (c.id === id ? {...c, ...patch} : c)),
      }));
      showToast('Client updated', 'success');
    },
    [showToast]
  );

  const deleteClient = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        clients: prev.clients.filter((c) => c.id !== id),
        interactions: prev.interactions.filter((i) => i.clientId !== id),
        deals: prev.deals.filter((d) => d.clientId !== id),
        projects: prev.projects.filter((p) => p.clientId !== id),
        timeEntries: prev.timeEntries.filter((t) => t.clientId !== id),
        invoices: prev.invoices.filter((inv) => inv.clientId !== id),
      }));
      showToast('Client and linked records removed', 'neutral');
    },
    [showToast]
  );

  const completeClientFollowUp = useCallback(
    (clientId: string) => {
      setState((prev) => {
        const client = prev.clients.find((c) => c.id === clientId);
        if (!client) return prev;
        const noteText = client.nextFollowUpNote || 'Completed scheduled follow-up';
        const interaction: Interaction = {
          id: uid('int'),
          clientId,
          type: 'Note',
          summary: `Follow-up completed: ${noteText}`,
          occurredAt: new Date().toISOString(),
        };
        return {
          ...prev,
          clients: prev.clients.map((c) =>
            c.id === clientId ? {...c, nextFollowUpDate: '', nextFollowUpNote: ''} : c
          ),
          interactions: [interaction, ...prev.interactions],
        };
      });
      showToast('Follow-up marked complete', 'success');
    },
    [showToast]
  );

  const addInteraction = useCallback(
    (data: Omit<Interaction, 'id' | 'occurredAt'> & {occurredAt?: string}) => {
      const entry: Interaction = {
        id: uid('int'),
        clientId: data.clientId,
        type: data.type,
        summary: data.summary,
        occurredAt: data.occurredAt || new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        interactions: [entry, ...prev.interactions],
      }));
      showToast('Interaction logged', 'success');
    },
    [showToast]
  );

  const deleteInteraction = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      interactions: prev.interactions.filter((i) => i.id !== id),
    }));
  }, []);

  const addDeal = useCallback(
    (data: Omit<Deal, 'id' | 'createdAt'>): Deal => {
      const deal: Deal = {
        ...data,
        id: uid('deal'),
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({...prev, deals: [deal, ...prev.deals]}));
      showToast(`Deal "${deal.title}" created`, 'success');
      return deal;
    },
    [showToast]
  );

  const updateDeal = useCallback(
    (id: string, patch: Partial<Deal>) => {
      setState((prev) => ({
        ...prev,
        deals: prev.deals.map((d) => (d.id === id ? {...d, ...patch} : d)),
      }));
      showToast('Deal updated', 'success');
    },
    [showToast]
  );

  const moveDealStage = useCallback(
    (id: string, stage: DealStage) => {
      const defaultProb: Record<DealStage, number> = {
        Lead: 20,
        Discovery: 40,
        'Proposal Sent': 65,
        Negotiation: 85,
        Won: 100,
        Lost: 0,
      };
      setState((prev) => ({
        ...prev,
        deals: prev.deals.map((d) =>
          d.id === id ? {...d, stage, probability: defaultProb[stage]} : d
        ),
      }));
      showToast(`Moved deal to ${stage}`, 'success');
    },
    [showToast]
  );

  const deleteDeal = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        deals: prev.deals.filter((d) => d.id !== id),
      }));
      showToast('Deal removed', 'neutral');
    },
    [showToast]
  );

  const addProject = useCallback(
    (data: Omit<Project, 'id' | 'createdAt'>): Project => {
      const project: Project = {
        ...data,
        id: uid('proj'),
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({...prev, projects: [project, ...prev.projects]}));
      showToast(`Project "${project.title}" created`, 'success');
      return project;
    },
    [showToast]
  );

  const updateProject = useCallback(
    (id: string, patch: Partial<Project>) => {
      setState((prev) => ({
        ...prev,
        projects: prev.projects.map((p) => (p.id === id ? {...p, ...patch} : p)),
      }));
      showToast('Project updated', 'success');
    },
    [showToast]
  );

  const deleteProject = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        projects: prev.projects.filter((p) => p.id !== id),
        timeEntries: prev.timeEntries.filter((t) => t.projectId !== id),
        activeTimer: prev.activeTimer?.projectId === id ? null : prev.activeTimer,
      }));
      showToast('Project deleted', 'neutral');
    },
    [showToast]
  );

  const toggleMilestone = useCallback((projectId: string, milestoneId: string) => {
    setState((prev) => ({
      ...prev,
      projects: prev.projects.map((p) =>
        p.id === projectId
          ? {
              ...p,
              milestones: p.milestones.map((m) =>
                m.id === milestoneId ? {...m, completed: !m.completed} : m
              ),
            }
          : p
      ),
    }));
  }, []);

  const addMilestone = useCallback(
    (projectId: string, title: string, dueDate: string) => {
      const trimmed = title.trim();
      if (!trimmed) return;
      setState((prev) => ({
        ...prev,
        projects: prev.projects.map((p) =>
          p.id === projectId
            ? {
                ...p,
                milestones: [
                  ...p.milestones,
                  {id: uid('ms'), title: trimmed, dueDate: dueDate || todayISO(), completed: false},
                ],
              }
            : p
        ),
      }));
      showToast('Milestone added', 'success');
    },
    [showToast]
  );

  const deleteMilestone = useCallback((projectId: string, milestoneId: string) => {
    setState((prev) => ({
      ...prev,
      projects: prev.projects.map((p) =>
        p.id === projectId
          ? {...p, milestones: p.milestones.filter((m) => m.id !== milestoneId)}
          : p
      ),
    }));
  }, []);

  const addTimeEntry = useCallback(
    (data: Omit<TimeEntry, 'id' | 'invoiceId'>) => {
      const entry: TimeEntry = {
        ...data,
        id: uid('te'),
        invoiceId: null,
      };
      setState((prev) => ({
        ...prev,
        timeEntries: [entry, ...prev.timeEntries],
      }));
      showToast('Time entry logged', 'success');
    },
    [showToast]
  );

  const deleteTimeEntry = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        timeEntries: prev.timeEntries.filter((t) => t.id !== id),
      }));
      showToast('Time entry removed', 'neutral');
    },
    [showToast]
  );

  const startTimer = useCallback(
    (projectId: string, description: string) => {
      const timer: ActiveTimer = {
        projectId,
        description: description.trim() || 'Focused studio work',
        startedAt: Date.now(),
      };
      setState((prev) => ({...prev, activeTimer: timer}));
      showToast('Timer started', 'success');
    },
    [showToast]
  );

  const updateTimerDescription = useCallback((description: string) => {
    setState((prev) =>
      prev.activeTimer
        ? {...prev, activeTimer: {...prev.activeTimer, description}}
        : prev
    );
  }, []);

  const stopTimer = useCallback(() => {
    setState((prev) => {
      if (!prev.activeTimer) return prev;
      const elapsedMinutes = Math.max(
        1,
        Math.round((Date.now() - prev.activeTimer.startedAt) / 60000)
      );
      const project = prev.projects.find((p) => p.id === prev.activeTimer?.projectId);
      if (!project) {
        return {...prev, activeTimer: null};
      }
      const newEntry: TimeEntry = {
        id: uid('te'),
        projectId: project.id,
        clientId: project.clientId,
        description: prev.activeTimer.description.trim() || 'Tracked session',
        minutes: elapsedMinutes,
        date: todayISO(),
        billable: true,
        invoiceId: null,
      };
      return {
        ...prev,
        timeEntries: [newEntry, ...prev.timeEntries],
        activeTimer: null,
      };
    });
    showToast('Timer stopped and logged', 'success');
  }, [showToast]);

  const discardTimer = useCallback(() => {
    setState((prev) => ({...prev, activeTimer: null}));
    showToast('Timer discarded', 'neutral');
  }, [showToast]);

  const nextInvoiceNumber = useCallback(() => {
    const year = new Date().getFullYear();
    const existingNums = state.invoices
      .map((inv) => {
        const match = inv.invoiceNumber.match(/(\d+)$/);
        return match ? parseInt(match[1], 10) : 0;
      })
      .filter((n) => !Number.isNaN(n));
    const maxNum = existingNums.length > 0 ? Math.max(...existingNums) : 0;
    return `INV-${year}-${String(maxNum + 1).padStart(3, '0')}`;
  }, [state.invoices]);

  const addInvoice = useCallback(
    (data: Omit<Invoice, 'id' | 'invoiceNumber'>, markTimeEntryIds?: string[]): Invoice => {
      const year = new Date().getFullYear();
      let created!: Invoice;
      setState((prev) => {
        const existingNums = prev.invoices
          .map((inv) => {
            const match = inv.invoiceNumber.match(/(\d+)$/);
            return match ? parseInt(match[1], 10) : 0;
          })
          .filter((n) => !Number.isNaN(n));
        const maxNum = existingNums.length > 0 ? Math.max(...existingNums) : 0;
        const invoiceNumber = `INV-${year}-${String(maxNum + 1).padStart(3, '0')}`;
        created = {
          ...data,
          id: uid('inv'),
          invoiceNumber,
        };
        const updatedTimeEntries =
          markTimeEntryIds && markTimeEntryIds.length > 0
            ? prev.timeEntries.map((te) =>
                markTimeEntryIds.includes(te.id) ? {...te, invoiceId: created.id} : te
              )
            : prev.timeEntries;
        return {
          ...prev,
          invoices: [created, ...prev.invoices],
          timeEntries: updatedTimeEntries,
        };
      });
      showToast('Invoice created', 'success');
      return created;
    },
    [showToast]
  );

  const updateInvoice = useCallback(
    (id: string, patch: Partial<Invoice>) => {
      setState((prev) => ({
        ...prev,
        invoices: prev.invoices.map((inv) => (inv.id === id ? {...inv, ...patch} : inv)),
      }));
      showToast('Invoice updated', 'success');
    },
    [showToast]
  );

  const setInvoiceStatus = useCallback(
    (id: string, status: InvoiceStatus) => {
      setState((prev) => ({
        ...prev,
        invoices: prev.invoices.map((inv) =>
          inv.id === id
            ? {
                ...inv,
                status,
                paidDate: status === 'Paid' ? inv.paidDate || todayISO() : undefined,
              }
            : inv
        ),
      }));
      showToast(`Invoice marked ${status}`, 'success');
    },
    [showToast]
  );

  const deleteInvoice = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        invoices: prev.invoices.filter((inv) => inv.id !== id),
        timeEntries: prev.timeEntries.map((te) =>
          te.invoiceId === id ? {...te, invoiceId: null} : te
        ),
      }));
      showToast('Invoice deleted; linked hours returned to unbilled', 'neutral');
    },
    [showToast]
  );

  const exportJSON = useCallback(() => {
    downloadTextFile(
      `foliodesk-backup-${todayISO()}.json`,
      JSON.stringify(state, null, 2),
      'application/json'
    );
    showToast('Workspace JSON exported', 'success');
  }, [state, showToast]);

  const exportClientsCSV = useCallback(() => {
    const headers = [
      'Name',
      'Company',
      'Role',
      'Email',
      'Phone',
      'Industry',
      'Status',
      'HourlyRate',
      'MonthlyRetainer',
      'NextFollowUpDate',
    ];
    const rows = state.clients.map((c) =>
      [
        c.name,
        c.company,
        c.role,
        c.email,
        c.phone,
        c.industry,
        c.status,
        c.hourlyRate,
        c.monthlyRetainer,
        c.nextFollowUpDate,
      ]
        .map(escapeCSV)
        .join(',')
    );
    downloadTextFile(
      `foliodesk-clients-${todayISO()}.csv`,
      [headers.join(','), ...rows].join('\n'),
      'text/csv;charset=utf-8'
    );
    showToast('Clients CSV downloaded', 'success');
  }, [state.clients, showToast]);

  const exportInvoicesCSV = useCallback(() => {
    const headers = [
      'InvoiceNumber',
      'Client',
      'Company',
      'IssueDate',
      'DueDate',
      'Status',
      'Subtotal',
      'Tax',
      'Total',
      'PaidDate',
    ];
    const rows = state.invoices.map((inv) => {
      const client = state.clients.find((c) => c.id === inv.clientId);
      const totals = calcInvoiceTotals(inv);
      return [
        inv.invoiceNumber,
        client?.name ?? 'Unknown',
        client?.company ?? '',
        inv.issueDate,
        inv.dueDate,
        inv.status,
        totals.subtotal.toFixed(2),
        totals.tax.toFixed(2),
        totals.total.toFixed(2),
        inv.paidDate ?? '',
      ]
        .map(escapeCSV)
        .join(',');
    });
    downloadTextFile(
      `foliodesk-invoices-${todayISO()}.csv`,
      [headers.join(','), ...rows].join('\n'),
      'text/csv;charset=utf-8'
    );
    showToast('Invoices CSV downloaded', 'success');
  }, [state.invoices, state.clients, showToast]);

  const importJSON = useCallback(
    (raw: string): boolean => {
      try {
        const parsed = JSON.parse(raw) as Partial<CRMState>;
        if (!parsed || !Array.isArray(parsed.clients) || !parsed.profile) {
          showToast('Invalid backup file structure', 'warning');
          return false;
        }
        setState({
          profile: parsed.profile,
          clients: parsed.clients ?? [],
          interactions: parsed.interactions ?? [],
          deals: parsed.deals ?? [],
          projects: parsed.projects ?? [],
          timeEntries: parsed.timeEntries ?? [],
          invoices: parsed.invoices ?? [],
          activeTimer: parsed.activeTimer ?? null,
        });
        showToast('Backup restored successfully', 'success');
        return true;
      } catch {
        showToast('Could not parse JSON backup', 'warning');
        return false;
      }
    },
    [showToast]
  );

  const resetDemoData = useCallback(() => {
    setState(createSeedCRMState());
    showToast('Sample studio data restored', 'success');
  }, [showToast]);

  const clearAllData = useCallback(() => {
    setState(createEmptyCRMState());
    showToast('Workspace cleared to a fresh slate', 'neutral');
  }, [showToast]);

  const value = useMemo<CRMContextValue>(
    () => ({
      state,
      toast,
      dismissToast,
      showToast,
      updateProfile,
      addClient,
      updateClient,
      deleteClient,
      completeClientFollowUp,
      addInteraction,
      deleteInteraction,
      addDeal,
      updateDeal,
      moveDealStage,
      deleteDeal,
      addProject,
      updateProject,
      deleteProject,
      toggleMilestone,
      addMilestone,
      deleteMilestone,
      addTimeEntry,
      deleteTimeEntry,
      startTimer,
      updateTimerDescription,
      stopTimer,
      discardTimer,
      addInvoice,
      updateInvoice,
      setInvoiceStatus,
      deleteInvoice,
      nextInvoiceNumber,
      exportJSON,
      exportClientsCSV,
      exportInvoicesCSV,
      importJSON,
      resetDemoData,
      clearAllData,
    }),
    [
      state,
      toast,
      dismissToast,
      showToast,
      updateProfile,
      addClient,
      updateClient,
      deleteClient,
      completeClientFollowUp,
      addInteraction,
      deleteInteraction,
      addDeal,
      updateDeal,
      moveDealStage,
      deleteDeal,
      addProject,
      updateProject,
      deleteProject,
      toggleMilestone,
      addMilestone,
      deleteMilestone,
      addTimeEntry,
      deleteTimeEntry,
      startTimer,
      updateTimerDescription,
      stopTimer,
      discardTimer,
      addInvoice,
      updateInvoice,
      setInvoiceStatus,
      deleteInvoice,
      nextInvoiceNumber,
      exportJSON,
      exportClientsCSV,
      exportInvoicesCSV,
      importJSON,
      resetDemoData,
      clearAllData,
    ]
  );

  return <CRMContext.Provider value={value}>{children}</CRMContext.Provider>;
}

export function useCRM(): CRMContextValue {
  const ctx = useContext(CRMContext);
  if (!ctx) {
    throw new Error('useCRM must be used within CRMProvider');
  }
  return ctx;
}
