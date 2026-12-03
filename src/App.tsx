import {useEffect, useState} from 'react';
import {
  Briefcase,
  FileText,
  FolderKanban,
  LayoutDashboard,
  Menu,
  Plus,
  Settings,
  Square,
  Users,
  X,
} from 'lucide-react';
import {Avatar} from './components/Avatar';
import {ClientDrawer} from './components/ClientDrawer';
import {
  ClientFormModal,
  DealFormModal,
  InvoiceFormModal,
  ProjectFormModal,
  SettingsModal,
} from './components/FormModals';
import {InvoicePreviewModal} from './components/InvoicePreviewModal';
import {CRMProvider, useCRM} from './context/CRMContext';
import {Client, Deal, Invoice, Project, WorkspaceTab} from './types/crm';
import {formatClock} from './utils/formatters';
import {ClientsView} from './views/ClientsView';
import {InvoicesView} from './views/InvoicesView';
import {OverviewView} from './views/OverviewView';
import {PipelineView} from './views/PipelineView';
import {ProjectsView} from './views/ProjectsView';

const NAV_ITEMS: {id: WorkspaceTab; label: string; icon: typeof LayoutDashboard}[] = [
  {id: 'overview', label: 'Overview', icon: LayoutDashboard},
  {id: 'clients', label: 'Clients', icon: Users},
  {id: 'pipeline', label: 'Pipeline', icon: FolderKanban},
  {id: 'projects', label: 'Projects', icon: Briefcase},
  {id: 'invoices', label: 'Invoices', icon: FileText},
];

const TAB_TITLES: Record<WorkspaceTab, string> = {
  overview: 'Overview',
  clients: 'Clients',
  pipeline: 'Pipeline',
  projects: 'Projects & Time',
  invoices: 'Invoices',
};

function WorkspaceShell() {
  const {state, stopTimer, toast, dismissToast} = useCRM();

  const [activeTab, setActiveTab] = useState<WorkspaceTab>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Selected client ID for 360 drawer (resolved dynamically from state)
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
  const selectedClient =
    state.clients.find((c) => c.id === selectedClientId) ?? null;

  // Modal states
  const [clientModalOpen, setClientModalOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);

  const [dealModalOpen, setDealModalOpen] = useState(false);
  const [editingDeal, setEditingDeal] = useState<Deal | null>(null);
  const [dealDefaultClientId, setDealDefaultClientId] = useState<string | undefined>();

  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [projectDefaultClientId, setProjectDefaultClientId] = useState<string | undefined>();
  const [projectFromDeal, setProjectFromDeal] = useState<Deal | null>(null);

  const [invoiceModalOpen, setInvoiceModalOpen] = useState(false);
  const [invoiceDefaultClientId, setInvoiceDefaultClientId] = useState<string | undefined>();
  const [invoiceDefaultProjectId, setInvoiceDefaultProjectId] = useState<string | undefined>();

  const [previewInvoiceId, setPreviewInvoiceId] = useState<string | null>(null);
  const previewInvoice: Invoice | null =
    state.invoices.find((inv) => inv.id === previewInvoiceId) ?? null;

  const [settingsOpen, setSettingsOpen] = useState(false);

  // Sidebar live timer display when running
  const [timerSeconds, setTimerSeconds] = useState(0);
  useEffect(() => {
    if (!state.activeTimer) {
      setTimerSeconds(0);
      return;
    }
    const sync = () =>
      setTimerSeconds(
        Math.max(0, Math.floor((Date.now() - state.activeTimer!.startedAt) / 1000))
      );
    sync();
    const id = window.setInterval(sync, 1000);
    return () => window.clearInterval(id);
  }, [state.activeTimer]);

  const openNewClient = () => {
    setEditingClient(null);
    setClientModalOpen(true);
  };

  const openNewDeal = (clientId?: string) => {
    setEditingDeal(null);
    setDealDefaultClientId(clientId);
    setDealModalOpen(true);
  };

  const openNewProject = (clientId?: string, fromDeal?: Deal) => {
    setEditingProject(null);
    setProjectDefaultClientId(clientId);
    setProjectFromDeal(fromDeal ?? null);
    setProjectModalOpen(true);
  };

  const openNewInvoice = (clientId?: string, projectId?: string) => {
    setInvoiceDefaultClientId(clientId);
    setInvoiceDefaultProjectId(projectId);
    setInvoiceModalOpen(true);
  };

  const primaryHeaderAction = () => {
    switch (activeTab) {
      case 'clients':
        return {label: 'New Client', onClick: openNewClient};
      case 'pipeline':
        return {label: 'New Deal', onClick: () => openNewDeal()};
      case 'projects':
        return {label: 'New Project', onClick: () => openNewProject()};
      case 'invoices':
        return {label: 'New Invoice', onClick: () => openNewInvoice()};
      case 'overview':
      default:
        return {label: 'New Client', onClick: openNewClient};
    }
  };

  const cta = primaryHeaderAction();

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-white border-r border-slate-200">
      <div>
        {/* Brand Header */}
        <div className="flex items-center justify-between px-5 h-14 border-b border-slate-200">
          <button
            type="button"
            onClick={() => {
              setActiveTab('overview');
              setMobileMenuOpen(false);
            }}
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            FolioDesk
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close navigation menu"
            className="lg:hidden rounded-md p-1 text-slate-500 hover:bg-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav aria-label="Primary Workspace" className="px-3 py-4 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`w-full flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-slate-100 text-slate-900'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    active ? 'text-blue-700' : 'text-slate-400'
                  }`}
                />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="p-3 space-y-3 border-t border-slate-200">
        {/* Live Timer Dock (only shown when actively running) */}
        {state.activeTimer && (
          <div className="rounded-lg border border-blue-200 bg-blue-50/70 p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-blue-800">Active Timer</span>
              <span className="font-mono text-xs font-semibold text-blue-800 tabular-nums">
                {formatClock(timerSeconds)}
              </span>
            </div>
            <div className="text-xs text-slate-700 truncate">
              {state.projects.find((p) => p.id === state.activeTimer?.projectId)?.title ??
                'Project session'}
            </div>
            <button
              type="button"
              onClick={stopTimer}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-md bg-blue-700 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-blue-800 transition-colors"
            >
              <Square className="h-3 w-3 fill-current" />
              Stop & Log
            </button>
          </div>
        )}

        {/* Studio Profile & Data Button */}
        <button
          type="button"
          onClick={() => {
            setSettingsOpen(true);
            setMobileMenuOpen(false);
          }}
          className="w-full flex items-center justify-between gap-2.5 rounded-lg px-2.5 py-2 text-left hover:bg-slate-50 transition-colors"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <Avatar name={state.profile.name} src={state.profile.avatarUrl} size="sm" />
            <div className="min-w-0">
              <div className="text-xs font-semibold text-slate-900 truncate">
                {state.profile.name}
              </div>
              <div className="text-xs text-slate-500 truncate">
                {state.profile.studioName}
              </div>
            </div>
          </div>
          <Settings className="h-4 w-4 text-slate-400 shrink-0" />
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileMenuOpen && (
        <div className="no-print fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/30"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-64 h-full">{sidebarContent}</aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar Contract: Breadcrumb on left, 1 primary CTA on right */}
        <header className="no-print sticky top-0 z-20 flex items-center justify-between gap-8 h-14 px-4 sm:px-8 border-b border-slate-200 bg-white">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden rounded-md p-1.5 text-slate-600 hover:bg-slate-100"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-400 hidden sm:inline whitespace-nowrap">
                {state.profile.studioName}
              </span>
              <span className="text-slate-300 hidden sm:inline" aria-hidden="true">
                /
              </span>
              <h1 className="font-display text-sm sm:text-base font-semibold text-slate-900 truncate">
                {TAB_TITLES[activeTab]}
              </h1>
            </div>
          </div>

          <button
            type="button"
            onClick={cta.onClick}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            {cta.label}
          </button>
        </header>

        {/* Active View Canvas */}
        <main className="no-print flex-1 px-4 sm:px-8 py-6 max-w-[1440px] w-full mx-auto">
          {activeTab === 'overview' && (
            <OverviewView
              onNavigate={setActiveTab}
              onSelectClient={(c) => setSelectedClientId(c.id)}
              onNewClient={openNewClient}
              onNewDeal={() => openNewDeal()}
            />
          )}
          {activeTab === 'clients' && (
            <ClientsView
              onSelectClient={(c) => setSelectedClientId(c.id)}
              onNewClient={openNewClient}
            />
          )}
          {activeTab === 'pipeline' && (
            <PipelineView
              onNewDeal={() => openNewDeal()}
              onEditDeal={(deal) => {
                setEditingDeal(deal);
                setDealDefaultClientId(undefined);
                setDealModalOpen(true);
              }}
              onConvertDealToProject={(deal) => openNewProject(deal.clientId, deal)}
            />
          )}
          {activeTab === 'projects' && (
            <ProjectsView
              onNewProject={() => openNewProject()}
              onEditProject={(proj) => {
                setEditingProject(proj);
                setProjectDefaultClientId(undefined);
                setProjectFromDeal(null);
                setProjectModalOpen(true);
              }}
              onBillProject={(clientId, projectId) => openNewInvoice(clientId, projectId)}
            />
          )}
          {activeTab === 'invoices' && (
            <InvoicesView
              onNewInvoice={() => openNewInvoice()}
              onPreviewInvoice={(inv) => setPreviewInvoiceId(inv.id)}
            />
          )}
        </main>
      </div>

      {/* Drawers & Modals */}
      <ClientDrawer
        client={selectedClient}
        onClose={() => setSelectedClientId(null)}
        onEditClient={(client) => {
          setEditingClient(client);
          setClientModalOpen(true);
        }}
        onNewDealForClient={(cid) => openNewDeal(cid)}
        onNewProjectForClient={(cid) => openNewProject(cid)}
        onNewInvoiceForClient={(cid) => openNewInvoice(cid)}
      />

      <ClientFormModal
        open={clientModalOpen}
        editingClient={editingClient}
        onClose={() => setClientModalOpen(false)}
      />

      <DealFormModal
        open={dealModalOpen}
        editingDeal={editingDeal}
        defaultClientId={dealDefaultClientId}
        onClose={() => setDealModalOpen(false)}
      />

      <ProjectFormModal
        open={projectModalOpen}
        editingProject={editingProject}
        defaultClientId={projectDefaultClientId}
        prefillFromDeal={projectFromDeal}
        onClose={() => setProjectModalOpen(false)}
      />

      <InvoiceFormModal
        open={invoiceModalOpen}
        defaultClientId={invoiceDefaultClientId}
        defaultProjectId={invoiceDefaultProjectId}
        onClose={() => setInvoiceModalOpen(false)}
      />

      <InvoicePreviewModal
        invoice={previewInvoice}
        onClose={() => setPreviewInvoiceId(null)}
      />

      <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />

      {/* Toast Banner */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="no-print fixed bottom-5 right-5 z-50 flex items-center gap-3 rounded-lg border border-slate-200 bg-slate-900 px-4 py-2.5 text-xs font-medium text-white shadow-lg"
        >
          <span>{toast.text}</span>
          <button
            type="button"
            onClick={dismissToast}
            aria-label="Dismiss notification"
            className="text-slate-400 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <CRMProvider>
      <WorkspaceShell />
    </CRMProvider>
  );
}
