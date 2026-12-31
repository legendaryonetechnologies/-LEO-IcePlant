import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sparkles, Send, ArrowRight, X, ShieldAlert } from 'lucide-react';
import { useIcePlantStore } from '../../store/useIcePlantStore';
import { computeDashboardMetrics, filterByBranch, calcInventoryAvailable } from '../../domain/calculations';
import { formatCurrency, formatNumber, todayIso } from '../../utils/format';

interface AssistantReply {
  id: string;
  query: string;
  summary: string;
  appliedFilterNote: string;
  links: { label: string; to: string }[];
  abstained?: boolean;
}

const SUGGESTIONS = [
  'Show overdue or open orders',
  'Check electricity meter exceptions',
  'Pending quality & cold stock reviews',
  'Summary of today’s revenue & balances',
  'Available cold stock summary',
];

export function LocalAssistantDrawer() {
  const open = useIcePlantStore((s) => s.assistantOpen);
  const setOpen = useIcePlantStore((s) => s.setAssistantOpen);
  const db = useIcePlantStore((s) => s.db);
  const navigate = useNavigate();

  const [input, setInput] = useState('');
  const [history, setHistory] = useState<AssistantReply[]>([]);

  if (!open) return null;

  const branchName =
    db.activeBranchId === 'ALL'
      ? 'All Branches'
      : db.branches.find((b) => b.id === db.activeBranchId)?.name || 'Selected Branch';

  const runQuery = (q: string) => {
    const trimmed = q.trim();
    if (!trimmed) return;
    const lower = trimmed.toLowerCase();
    const today = todayIso();
    const metrics = computeDashboardMetrics(db, db.activeBranchId, today);
    const scopeNote = `Scope: ${branchName} • Source: Local browser store (verified rule-based selectors)`;

    let reply: AssistantReply;

    if (lower.includes('overdue') || lower.includes('order') || lower.includes('dispatch')) {
      const openOrders = filterByBranch(db.orders, db.activeBranchId).filter(
        (o) => !['Dispatched', 'Cancelled', 'Archived'].includes(o.status)
      );
      const overdue = openOrders.filter((o) => o.deliveryDate < today);
      reply = {
        id: String(Date.now()),
        query: trimmed,
        summary: `Found ${openOrders.length} open order(s), of which ${overdue.length} are overdue (${
          overdue.map((o) => o.refCode).join(', ') || 'none'
        }).`,
        appliedFilterNote: `${scopeNote} • Filter: orders not Dispatched/Cancelled`,
        links: [{ label: 'Open Orders & Dispatch', to: '/orders' }],
      };
    } else if (lower.includes('meter') || lower.includes('electric') || lower.includes('energy') || lower.includes('kwh') || lower.includes('exception')) {
      const logs = filterByBranch(db.meterLogs, db.activeBranchId);
      const exceptions = logs.filter((m) => m.status === 'Exception');
      reply = {
        id: String(Date.now()),
        query: trimmed,
        summary: `Recorded electricity usage is ${formatNumber(metrics.enteredElectricityKwh)} kWh across ${logs.length} batch log(s) (${
          metrics.avgEnergyPerUnit !== null ? `${metrics.avgEnergyPerUnit} kWh/unit avg` : 'N/A'
        }). Flagged exceptions: ${exceptions.length} (${exceptions.map((e) => e.refCode).join(', ') || 'none'}).`,
        appliedFilterNote: `${scopeNote} • Filter: meterLogs status = Exception & total energyDeltaKwh`,
        links: [{ label: 'Review Batch & Meter Logs', to: '/meters' }],
      };
    } else if (lower.includes('pending') || lower.includes('hold') || lower.includes('held') || lower.includes('review') || lower.includes('quality')) {
      const inv = filterByBranch(db.inventory, db.activeBranchId);
      const pending = inv.filter((i) => i.reviewResult === 'Pending');
      const held = inv.filter((i) => i.heldQty > 0);
      reply = {
        id: String(Date.now()),
        query: trimmed,
        summary: `There are ${pending.length} pending manual review lot(s) (${
          pending.map((p) => p.batchCode).join(', ') || 'none'
        }) and ${formatNumber(metrics.heldStock)} unit(s) currently held across ${held.length} lot(s).`,
        appliedFilterNote: `${scopeNote} • Filter: inventory reviewResult = Pending or heldQty > 0`,
        links: [{ label: 'Open Quality & Inventory', to: '/inventory' }],
      };
    } else if (lower.includes('revenue') || lower.includes('bill') || lower.includes('balance') || lower.includes('payment') || lower.includes('invoice')) {
      reply = {
        id: String(Date.now()),
        query: trimmed,
        summary: `Posted revenue: ${formatCurrency(metrics.revenuePosted, db.settings.currencySymbol)}. Outstanding balance: ${formatCurrency(
          metrics.outstandingAmount,
          db.settings.currencySymbol
        )}. Entered utility cost total: ${formatCurrency(metrics.utilityCostTotal, db.settings.currencySymbol)}.`,
        appliedFilterNote: `${scopeNote} • Filter: billings status ≠ Voided & ≠ Draft`,
        links: [
          { label: 'Open Billing & Cost Reports', to: '/billing' },
          { label: 'Open Report Centre', to: '/reports' },
        ],
      };
    } else if (lower.includes('stock') || lower.includes('cold') || lower.includes('output') || lower.includes('waste')) {
      const inv = filterByBranch(db.inventory, db.activeBranchId);
      const availableTotal = inv.reduce((s, i) => s + calcInventoryAvailable(i), 0);
      reply = {
        id: String(Date.now()),
        query: trimmed,
        summary: `Available accepted cold stock: ${formatNumber(availableTotal)} mixed unit(s) across ${inv.length} lot(s). Total recorded output: ${formatNumber(
          metrics.recordedIceOutput
        )}. Recorded wastage & loss: ${formatNumber(metrics.wastageQty)}.`,
        appliedFilterNote: `${scopeNote} • Calculation: acceptedQty − reservedQty − dispatchedQty`,
        links: [{ label: 'Inspect Cold Stock Lots', to: '/inventory' }],
      };
    } else {
      reply = {
        id: String(Date.now()),
        query: trimmed,
        summary:
          'I can only answer rule-based questions grounded in your stored LEO IcePlant records (orders, overdue deliveries, electricity meter logs, cold stock, pending reviews, wastage, and billing totals). I cannot run external AI, make predictions, or provide technical/safety guidance.',
        appliedFilterNote: `${scopeNote} • Status: Abstained (unsupported query)`,
        links: [],
        abstained: true,
      };
    }

    setHistory((prev) => [reply, ...prev]);
    setInput('');
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end no-print" role="dialog" aria-modal="true" aria-label="Simulated Local Assistant">
      <div className="fixed inset-0 bg-[#050D18]/45" onClick={() => setOpen(false)} />
      <div className="relative z-10 w-full max-w-md h-full bg-[var(--bg-surface)] border-l border-[var(--border-color)] shadow-2xl flex flex-col">
        <div className="px-4 py-3.5 bg-[#0B192C] text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-sky-500/20 border border-sky-400/30 flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-sky-300" />
            </div>
            <div>
              <div className="text-sm font-semibold">Local Assistant Demo</div>
              <div className="text-[10px] text-sky-200/80">Simulated local assistant — no external AI</div>
            </div>
          </div>
          <button
            onClick={() => setOpen(false)}
            className="p-1.5 rounded-lg text-sky-200 hover:bg-white/10 cursor-pointer"
            aria-label="Close assistant"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-4 py-2.5 bg-amber-50 dark:bg-amber-950/30 border-b border-amber-200 dark:border-amber-800 flex items-start gap-2 text-[11px] text-amber-800 dark:text-amber-300">
          <ShieldAlert className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          <span>Deterministic keyword queries against stored local data only. No external model or automatic record edits.</span>
        </div>

        <div className="p-4 flex-1 overflow-y-auto space-y-4">
          <div>
            <div className="text-[11px] font-medium text-[var(--text-muted)] uppercase tracking-wide mb-2">
              Suggested Operational Questions
            </div>
            <div className="flex flex-wrap gap-1.5">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  onClick={() => runQuery(s)}
                  className="text-left text-xs px-2.5 py-1.5 rounded-lg border border-[var(--border-color)] bg-[var(--bg-subtle)] hover:border-[#0284C7] text-[var(--text-primary)] cursor-pointer transition-colors"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            {history.length === 0 ? (
              <div className="text-xs text-[var(--text-muted)] text-center py-8 border border-dashed border-[var(--border-color)] rounded-xl">
                Pick a suggestion above or type a question about orders, stock, electricity meters, or revenue.
              </div>
            ) : (
              history.map((item) => (
                <div key={item.id} className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-canvas)] p-3 space-y-2">
                  <div className="text-xs font-semibold text-[#0284C7]">{item.query}</div>
                  <p className={`text-xs leading-relaxed ${item.abstained ? 'text-[var(--text-muted)]' : 'text-[var(--text-primary)]'}`}>
                    {item.summary}
                  </p>
                  <div className="text-[10px] text-[var(--text-muted)] border-t border-[var(--border-color)] pt-1.5">
                    {item.appliedFilterNote}
                  </div>
                  {item.links.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {item.links.map((l) => (
                        <button
                          key={l.to}
                          onClick={() => {
                            navigate(l.to);
                            setOpen(false);
                          }}
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-[#0284C7] hover:underline cursor-pointer"
                        >
                          {l.label} <ArrowRight className="w-3 h-3" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            runQuery(input);
          }}
          className="p-3 border-t border-[var(--border-color)] bg-[var(--bg-surface)] flex gap-2"
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about stored records..."
            className="flex-1 rounded-lg border border-[var(--border-color)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[#0284C7]/40"
          />
          <button
            type="submit"
            className="px-3 py-2 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white cursor-pointer"
            aria-label="Send query"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
