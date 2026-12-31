import { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { Download, FileSpreadsheet, FileText, Printer } from 'lucide-react';
import { useIcePlantStore } from '../store/useIcePlantStore';
import { calcInventoryAvailable, filterByBranch } from '../domain/calculations';
import { Button, Card, PageHeader, StatusBadge } from '../components/ui/primitives';
import {
  downloadCsv,
  downloadExcel,
  downloadPdfTable,
  formatCurrency,
  formatNumber,
} from '../utils/format';

type ReportKey = 'production_energy' | 'stock_status' | 'revenue_cost' | 'order_fulfillment';

export function ReportsPage() {
  const db = useIcePlantStore((s) => s.db);
  const [report, setReport] = useState<ReportKey>('production_energy');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const inRange = (d: string) => {
    if (fromDate && d < fromDate) return false;
    if (toDate && d > toDate) return false;
    return true;
  };

  const reportData = useMemo(() => {
    if (report === 'production_energy') {
      const items = filterByBranch(db.meterLogs, db.activeBranchId).filter((m) => inRange(m.date));
      const headers = ['Ref', 'Batch', 'Date', 'Output', 'Unit', 'Energy (kWh)', 'kWh/Unit', 'Loss', 'Status'];
      const rows = items.map((m) => [
        m.refCode,
        m.batchCode,
        m.date,
        m.recordedOutput,
        m.unit,
        m.energyDeltaKwh,
        m.energyPerUnitKwh ?? 0,
        m.lossQty,
        m.status,
      ]);
      const totalKwh = items.reduce((s, m) => s + m.energyDeltaKwh, 0);
      const totalOut = items.reduce((s, m) => s + m.recordedOutput, 0);
      return {
        title: 'Production Output & Electricity Report',
        headers,
        rows,
        summary: [
          { label: 'Batch Records', value: String(items.length) },
          { label: 'Total Recorded Output', value: formatNumber(totalOut) },
          { label: 'Total Electricity (kWh)', value: formatNumber(totalKwh) },
        ],
        chart: items.map((m) => ({ name: m.batchCode.replace('LOT-', ''), value: m.energyDeltaKwh })),
        chartLabel: 'kWh Used',
      };
    }

    if (report === 'stock_status') {
      const items = filterByBranch(db.inventory, db.activeBranchId).filter((i) => inRange(i.date));
      const headers = ['Ref', 'Batch', 'Date', 'Room', 'Accepted', 'Held', 'Waste', 'Reserved', 'Dispatched', 'Available', 'Review'];
      const rows = items.map((i) => [
        i.refCode,
        i.batchCode,
        i.date,
        i.location,
        i.acceptedQty,
        i.heldQty,
        i.wasteQty,
        i.reservedQty,
        i.dispatchedQty,
        calcInventoryAvailable(i),
        i.reviewResult,
      ]);
      return {
        title: 'Cold Stock Reconciliation Report',
        headers,
        rows,
        summary: [
          { label: 'Lots Reviewed', value: String(items.length) },
          { label: 'Available Stock', value: formatNumber(items.reduce((s, i) => s + calcInventoryAvailable(i), 0)) },
          { label: 'Held Quantity', value: formatNumber(items.reduce((s, i) => s + i.heldQty, 0)) },
        ],
        chart: items.map((i) => ({ name: i.batchCode.replace('LOT-', ''), value: calcInventoryAvailable(i) })),
        chartLabel: 'Available Units',
      };
    }

    if (report === 'revenue_cost') {
      const items = filterByBranch(db.billings, db.activeBranchId)
        .filter((b) => b.status !== 'Voided' && inRange(b.issueDate));
      const headers = ['Invoice', 'Date', 'Customer', 'Qty', 'Utility Cost', 'Grand Total', 'Paid', 'Balance', 'Status'];
      const rows = items.map((b) => [
        b.refCode,
        b.issueDate,
        db.customers.find((c) => c.id === b.customerId)?.name || b.customerId,
        b.qty,
        b.enteredUtilityCost,
        b.grandTotal,
        b.paidAmount,
        b.balanceAmount,
        b.status,
      ]);
      return {
        title: 'Revenue vs Entered Utility Cost Report',
        headers,
        rows,
        summary: [
          { label: 'Active Invoices', value: String(items.length) },
          { label: 'Grand Total', value: formatCurrency(items.reduce((s, b) => s + b.grandTotal, 0)) },
          { label: 'Entered Utility Cost', value: formatCurrency(items.reduce((s, b) => s + b.enteredUtilityCost, 0)) },
        ],
        chart: items.map((b) => ({ name: b.refCode.slice(-3), value: b.grandTotal })),
        chartLabel: 'Invoice Total (₹)',
      };
    }

    const items = filterByBranch(db.orders, db.activeBranchId).filter((o) => inRange(o.deliveryDate));
    const headers = ['Order', 'Customer', 'Delivery Date', 'Requested', 'Reserved', 'Dispatched', 'Unit', 'Status'];
    const rows = items.map((o) => [
      o.refCode,
      db.customers.find((c) => c.id === o.customerId)?.name || o.customerId,
      o.deliveryDate,
      o.requestedQty,
      o.reservedQty,
      o.actualDispatchQty,
      o.unit,
      o.status,
    ]);
    return {
      title: 'Order Fulfillment & Dispatch Report',
      headers,
      rows,
      summary: [
        { label: 'Orders', value: String(items.length) },
        { label: 'Requested Units', value: formatNumber(items.reduce((s, o) => s + o.requestedQty, 0)) },
        { label: 'Dispatched Units', value: formatNumber(items.reduce((s, o) => s + o.actualDispatchQty, 0)) },
      ],
      chart: items.map((o) => ({ name: o.refCode.slice(-3), value: o.actualDispatchQty })),
      chartLabel: 'Dispatched Qty',
    };
  }, [report, db, fromDate, toDate]);

  const branchScope =
    db.activeBranchId === 'ALL'
      ? 'All Branches'
      : db.branches.find((b) => b.id === db.activeBranchId)?.name || db.activeBranchId;

  return (
    <div className="space-y-4">
      <PageHeader
        title="Report Centre"
        subtitle={`Reconciled operational reports matching exported CSV, Excel, and PDF rows (${branchScope}).`}
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => downloadCsv(`leo-${report}.csv`, reportData.headers, reportData.rows)}>
              <Download className="w-3.5 h-3.5" /> CSV
            </Button>
            <Button variant="outline" size="sm" onClick={() => downloadExcel(`leo-${report}.xlsx`, reportData.title, reportData.headers, reportData.rows)}>
              <FileSpreadsheet className="w-3.5 h-3.5" /> Excel
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                downloadPdfTable({
                  filename: `leo-${report}.pdf`,
                  title: reportData.title,
                  subtitle: `Scope: ${branchScope} • Generated from local synthetic data`,
                  headers: reportData.headers,
                  rows: reportData.rows,
                  footerNote: db.settings.invoiceFooterNote,
                })
              }
            >
              <FileText className="w-3.5 h-3.5" /> PDF
            </Button>
            <Button variant="secondary" size="sm" onClick={() => window.print()}>
              <Printer className="w-3.5 h-3.5" /> Print
            </Button>
          </>
        }
      />

      <Card className="p-3.5 no-print">
        <div className="flex flex-wrap gap-2.5 items-center justify-between">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ['production_energy', 'Output & Electricity'],
                ['stock_status', 'Cold Stock Reconciliation'],
                ['revenue_cost', 'Revenue & Utility Cost'],
                ['order_fulfillment', 'Order Fulfillment'],
              ] as [ReportKey, string][]
            ).map(([key, label]) => (
              <button
                key={key}
                onClick={() => setReport(key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer border transition-colors ${
                  report === key
                    ? 'bg-[#0284C7] text-white border-[#0284C7]'
                    : 'bg-[var(--bg-subtle)] text-[var(--text-primary)] border-[var(--border-color)] hover:border-[#0284C7]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2 text-xs">
            <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} className="rounded-lg border border-[var(--border-color)] bg-[var(--bg-surface)] px-2 py-1" />
            <span className="text-[var(--text-muted)]">to</span>
            <input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} className="rounded-lg border border-[var(--border-color)] bg-[var(--bg-surface)] px-2 py-1" />
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {reportData.summary.map((s) => (
          <Card key={s.label} className="p-4">
            <div className="text-xs text-[var(--text-secondary)]">{s.label}</div>
            <div className="text-xl font-bold tabular-nums mt-1">{s.value}</div>
          </Card>
        ))}
      </div>

      <Card className="p-4">
        <h2 className="text-sm font-semibold mb-3">{reportData.title}</h2>
        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={reportData.chart}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
              <YAxis tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
              <Tooltip contentStyle={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)', borderRadius: 8, fontSize: 12 }} />
              <Bar dataKey="value" name={reportData.chartLabel} fill="#0284C7" radius={[5, 5, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[var(--bg-subtle)] border-b border-[var(--border-color)]">
                {reportData.headers.map((h) => (
                  <th key={h} className="py-2.5 px-3 font-semibold text-[var(--text-secondary)]">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-color)]">
              {reportData.rows.map((row, rIdx) => (
                <tr key={rIdx} className="hover:bg-[var(--bg-subtle)]/50">
                  {row.map((cell, cIdx) => (
                    <td key={cIdx} className="py-2 px-3 tabular-nums">
                      {cIdx === row.length - 1 ? <StatusBadge status={String(cell)} /> : String(cell)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
