import React, {useState} from 'react';
import {Edit3, FolderPlus, Trash2} from 'lucide-react';
import {useCRM} from '../context/CRMContext';
import {Deal, DealStage} from '../types/crm';
import {DEAL_STAGES, formatCurrency, formatShortDate} from '../utils/formatters';
import {ConfirmModal} from '../components/ConfirmModal';

interface PipelineViewProps {
  onNewDeal: () => void;
  onEditDeal: (deal: Deal) => void;
  onConvertDealToProject: (deal: Deal) => void;
}

const BOARD_STAGES: DealStage[] = ['Lead', 'Discovery', 'Proposal Sent', 'Negotiation', 'Won'];

export function PipelineView({
  onNewDeal,
  onEditDeal,
  onConvertDealToProject,
}: PipelineViewProps) {
  const {state, moveDealStage, deleteDeal} = useCRM();
  const [layout, setLayout] = useState<'board' | 'list'>('board');
  const [draggedDealId, setDraggedDealId] = useState<string | null>(null);
  const [dragOverStage, setDragOverStage] = useState<DealStage | null>(null);
  const [dealToDelete, setDealToDelete] = useState<Deal | null>(null);

  const openDeals = state.deals.filter((d) => d.stage !== 'Won' && d.stage !== 'Lost');
  const openTotal = openDeals.reduce((sum, d) => sum + d.value, 0);
  const weightedTotal = openDeals.reduce(
    (sum, d) => sum + d.value * (d.probability / 100),
    0
  );
  const wonTotal = state.deals
    .filter((d) => d.stage === 'Won')
    .reduce((sum, d) => sum + d.value, 0);

  if (state.deals.length === 0) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-10 text-center max-w-xl mx-auto mt-6">
        <h2 className="text-lg font-semibold text-slate-900">Your deal pipeline is empty</h2>
        <p className="mt-2 text-sm text-slate-600">
          Track client proposals from initial inquiry to signed contract, and convert won deals directly into projects.
        </p>
        <button
          type="button"
          onClick={onNewDeal}
          className="mt-5 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
        >
          Add First Deal
        </button>
      </div>
    );
  }

  const handleDropOnStage = (e: React.DragEvent, stage: DealStage) => {
    e.preventDefault();
    const id = e.dataTransfer.getData('text/plain') || draggedDealId;
    if (id) {
      moveDealStage(id, stage);
    }
    setDraggedDealId(null);
    setDragOverStage(null);
  };

  return (
    <div className="space-y-5">
      {/* Top Pipeline Summary & View Switch */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
          <div>
            <span className="text-slate-500 mr-2">Open Pipeline:</span>
            <span className="font-mono font-semibold text-slate-900 tabular-nums">
              {formatCurrency(openTotal)}
            </span>
          </div>
          <div>
            <span className="text-slate-500 mr-2">Weighted Forecast:</span>
            <span className="font-mono font-semibold text-slate-900 tabular-nums">
              {formatCurrency(weightedTotal)}
            </span>
          </div>
          <div>
            <span className="text-slate-500 mr-2">Closed Won:</span>
            <span className="font-mono font-semibold text-emerald-700 tabular-nums">
              {formatCurrency(wonTotal)}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 border border-slate-200 self-start">
          <button
            type="button"
            onClick={() => setLayout('board')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              layout === 'board'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Board
          </button>
          <button
            type="button"
            onClick={() => setLayout('list')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              layout === 'list'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            List
          </button>
        </div>
      </div>

      {layout === 'board' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-4 items-start">
          {BOARD_STAGES.map((stage) => {
            const stageDeals = state.deals.filter((d) => d.stage === stage);
            const stageSum = stageDeals.reduce((sum, d) => sum + d.value, 0);
            const isOver = dragOverStage === stage;

            return (
              <div
                key={stage}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOverStage(stage);
                }}
                onDragLeave={() => setDragOverStage(null)}
                onDrop={(e) => handleDropOnStage(e, stage)}
                className={`rounded-xl border transition-colors min-h-[340px] flex flex-col ${
                  isOver
                    ? 'border-blue-600 bg-blue-50/40'
                    : 'border-slate-200 bg-slate-50/70'
                }`}
              >
                <div className="flex items-center justify-between border-b border-slate-200 px-3.5 py-3 bg-white rounded-t-xl">
                  <div className="text-xs font-semibold text-slate-900">
                    {stage}{' '}
                    <span className="font-mono tabular-nums text-slate-400 ml-1">
                      {stageDeals.length}
                    </span>
                  </div>
                  <div className="font-mono text-xs font-medium text-slate-600 tabular-nums">
                    {formatCurrency(stageSum)}
                  </div>
                </div>

                <div className="p-2.5 space-y-2.5 flex-1">
                  {stageDeals.length === 0 ? (
                    <div className="py-8 text-center text-xs text-slate-400">
                      Drop deal here
                    </div>
                  ) : (
                    stageDeals.map((deal) => {
                      const client = state.clients.find((c) => c.id === deal.clientId);
                      const alreadyLinkedProject = state.projects.some(
                        (p) => p.dealId === deal.id
                      );

                      return (
                        <div
                          key={deal.id}
                          draggable
                          onDragStart={(e) => {
                            setDraggedDealId(deal.id);
                            e.dataTransfer.setData('text/plain', deal.id);
                          }}
                          onDragEnd={() => {
                            setDraggedDealId(null);
                            setDragOverStage(null);
                          }}
                          className="rounded-lg border border-slate-200 bg-white p-3.5 cursor-grab active:cursor-grabbing hover:border-slate-300 transition-colors"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="text-sm font-medium text-slate-900 leading-snug">
                              {deal.title}
                            </h3>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => onEditDeal(deal)}
                                aria-label={`Edit ${deal.title}`}
                                className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                              >
                                <Edit3 className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDealToDelete(deal)}
                                aria-label={`Delete ${deal.title}`}
                                className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>

                          <div className="mt-1 text-xs text-slate-500 truncate">
                            {client ? `${client.name} · ${client.company}` : 'Unknown Client'}
                          </div>

                          <div className="mt-3 flex items-center justify-between text-xs">
                            <span className="font-mono font-semibold text-slate-900 tabular-nums">
                              {formatCurrency(deal.value)}
                            </span>
                            <span className="font-mono text-slate-500 tabular-nums">
                              {deal.probability}% · {formatShortDate(deal.expectedCloseDate)}
                            </span>
                          </div>

                          <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
                            <select
                              aria-label={`Change stage for ${deal.title}`}
                              value={deal.stage}
                              onChange={(e) => moveDealStage(deal.id, e.target.value as DealStage)}
                              className="w-full rounded border border-slate-200 bg-slate-50 px-2 py-1 text-xs text-slate-700 focus:border-blue-700 focus:outline-none"
                            >
                              {DEAL_STAGES.map((st) => (
                                <option key={st} value={st}>
                                  {st}
                                </option>
                              ))}
                            </select>

                            {deal.stage === 'Won' && !alreadyLinkedProject && (
                              <button
                                type="button"
                                onClick={() => onConvertDealToProject(deal)}
                                title="Create project from this won deal"
                                className="inline-flex items-center gap-1 rounded bg-blue-700 px-2 py-1 text-xs font-medium text-white hover:bg-blue-800 whitespace-nowrap shrink-0"
                              >
                                <FolderPlus className="h-3 w-3" />
                                Project
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                <th className="py-3 pl-5 pr-4">Deal</th>
                <th className="py-3 px-4">Client</th>
                <th className="py-3 px-4">Stage</th>
                <th className="py-3 px-4 text-right">Prob.</th>
                <th className="py-3 px-4">Target Close</th>
                <th className="py-3 px-4 text-right">Value</th>
                <th className="py-3 pl-4 pr-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {state.deals.map((deal) => {
                const client = state.clients.find((c) => c.id === deal.clientId);
                return (
                  <tr key={deal.id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3 pl-5 pr-4 font-medium text-slate-900">{deal.title}</td>
                    <td className="py-3 px-4 text-xs text-slate-600">
                      {client ? `${client.name} · ${client.company}` : '—'}
                    </td>
                    <td className="py-3 px-4">
                      <select
                        value={deal.stage}
                        onChange={(e) => moveDealStage(deal.id, e.target.value as DealStage)}
                        className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700 focus:border-blue-700 focus:outline-none"
                      >
                        {DEAL_STAGES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-xs text-slate-600">
                      {deal.probability}%
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-xs text-slate-600">
                      {formatShortDate(deal.expectedCloseDate)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-medium text-slate-900">
                      {formatCurrency(deal.value)}
                    </td>
                    <td className="py-3 pl-4 pr-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        {deal.stage === 'Won' && (
                          <button
                            type="button"
                            onClick={() => onConvertDealToProject(deal)}
                            className="text-xs font-medium text-blue-700 hover:text-blue-800"
                          >
                            Convert
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onEditDeal(deal)}
                          aria-label={`Edit ${deal.title}`}
                          className="rounded p-1 text-slate-400 hover:text-slate-700"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDealToDelete(deal)}
                          aria-label={`Delete ${deal.title}`}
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

      <ConfirmModal
        open={Boolean(dealToDelete)}
        title="Delete Deal"
        message={`Remove "${dealToDelete?.title}" from your pipeline?`}
        confirmLabel="Delete Deal"
        destructive
        onConfirm={() => dealToDelete && deleteDeal(dealToDelete.id)}
        onCancel={() => setDealToDelete(null)}
      />
    </div>
  );
}
