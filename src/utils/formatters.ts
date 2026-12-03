import {ClientStatus, DealStage, Invoice, InvoiceStatus, ProjectStatus} from '../types/crm';

export function uid(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function todayISO(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
  }).format(amount);
}

export function formatHours(minutes: number): string {
  const hrs = minutes / 60;
  return `${hrs.toFixed(1)}h`;
}

export function formatClock(totalSeconds: number): string {
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  return [hrs, mins, secs].map((n) => String(n).padStart(2, '0')).join(':');
}

export function formatDate(dateStr?: string): string {
  if (!dateStr) return '—';
  const parsed = dateStr.includes('T') ? new Date(dateStr) : new Date(`${dateStr}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatShortDate(dateStr?: string): string {
  if (!dateStr) return '—';
  const parsed = dateStr.includes('T') ? new Date(dateStr) : new Date(`${dateStr}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

export function isDateOverdue(dateStr?: string): boolean {
  if (!dateStr) return false;
  return dateStr < todayISO();
}

export function isDateToday(dateStr?: string): boolean {
  if (!dateStr) return false;
  return dateStr === todayISO();
}

export function calcInvoiceTotals(invoice: Invoice): {
  subtotal: number;
  tax: number;
  total: number;
} {
  const subtotal = invoice.lineItems.reduce(
    (sum, item) => sum + item.quantity * item.unitPrice,
    0
  );
  const tax = subtotal * ((invoice.taxRate || 0) / 100);
  return {
    subtotal,
    tax,
    total: subtotal + tax,
  };
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export const DEAL_STAGES: DealStage[] = [
  'Lead',
  'Discovery',
  'Proposal Sent',
  'Negotiation',
  'Won',
  'Lost',
];

export const CLIENT_STATUS_TEXT_COLOR: Record<ClientStatus, string> = {
  Retainer: 'text-blue-700',
  Active: 'text-emerald-700',
  Lead: 'text-amber-700',
  Past: 'text-slate-500',
};

export const INVOICE_STATUS_TEXT_COLOR: Record<InvoiceStatus, string> = {
  Paid: 'text-emerald-700',
  Sent: 'text-blue-700',
  Draft: 'text-slate-600',
  Overdue: 'text-red-700',
};

export const PROJECT_STATUS_TEXT_COLOR: Record<ProjectStatus, string> = {
  Active: 'text-emerald-700',
  'On Hold': 'text-amber-700',
  Completed: 'text-slate-600',
};

export function downloadTextFile(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], {type: mimeType});
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function escapeCSV(value: string | number | undefined | null): string {
  const str = String(value ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}
