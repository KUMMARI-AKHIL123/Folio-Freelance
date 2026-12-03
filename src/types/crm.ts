export type WorkspaceTab = 'overview' | 'clients' | 'pipeline' | 'projects' | 'invoices';

export type ClientStatus = 'Lead' | 'Active' | 'Retainer' | 'Past';

export type InteractionType = 'Call' | 'Email' | 'Meeting' | 'Note';

export type DealStage =
  | 'Lead'
  | 'Discovery'
  | 'Proposal Sent'
  | 'Negotiation'
  | 'Won'
  | 'Lost';

export type ProjectBillingType = 'Fixed' | 'Hourly' | 'Retainer';

export type ProjectStatus = 'Active' | 'On Hold' | 'Completed';

export type InvoiceStatus = 'Draft' | 'Sent' | 'Paid' | 'Overdue';

export interface FreelancerProfile {
  name: string;
  studioName: string;
  email: string;
  defaultHourlyRate: number;
  defaultTaxRate: number;
  avatarUrl: string;
}

export interface Client {
  id: string;
  name: string;
  company: string;
  role: string;
  email: string;
  phone: string;
  industry: string;
  status: ClientStatus;
  hourlyRate: number;
  monthlyRetainer: number;
  nextFollowUpDate: string; // YYYY-MM-DD or ''
  nextFollowUpNote: string;
  notes: string;
  avatarUrl?: string;
  createdAt: string;
}

export interface Interaction {
  id: string;
  clientId: string;
  type: InteractionType;
  summary: string;
  occurredAt: string; // ISO string
}

export interface Deal {
  id: string;
  clientId: string;
  title: string;
  value: number;
  stage: DealStage;
  probability: number; // 0-100
  expectedCloseDate: string; // YYYY-MM-DD
  notes: string;
  createdAt: string;
}

export interface Milestone {
  id: string;
  title: string;
  dueDate: string; // YYYY-MM-DD
  completed: boolean;
}

export interface Project {
  id: string;
  clientId: string;
  dealId?: string;
  title: string;
  billingType: ProjectBillingType;
  budget: number;
  hourlyRate: number;
  deadline: string; // YYYY-MM-DD
  status: ProjectStatus;
  milestones: Milestone[];
  createdAt: string;
}

export interface TimeEntry {
  id: string;
  projectId: string;
  clientId: string;
  description: string;
  minutes: number;
  date: string; // YYYY-MM-DD
  billable: boolean;
  invoiceId: string | null;
}

export interface InvoiceLineItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  clientId: string;
  projectId?: string;
  issueDate: string; // YYYY-MM-DD
  dueDate: string; // YYYY-MM-DD
  lineItems: InvoiceLineItem[];
  taxRate: number; // percentage e.g. 0 or 8.5
  status: InvoiceStatus;
  paidDate?: string;
  notes: string;
}

export interface ActiveTimer {
  projectId: string;
  description: string;
  startedAt: number; // epoch ms
}

export interface CRMState {
  profile: FreelancerProfile;
  clients: Client[];
  interactions: Interaction[];
  deals: Deal[];
  projects: Project[];
  timeEntries: TimeEntry[];
  invoices: Invoice[];
  activeTimer: ActiveTimer | null;
}
