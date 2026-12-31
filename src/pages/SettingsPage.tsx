import React, { useState } from 'react';
import {
  Building2,
  Shield,
  DatabaseBackup,
  RotateCcw,
  Download,
  Upload,
  Save,
  Sun,
  Moon,
  History,
} from 'lucide-react';
import { useIcePlantStore } from '../store/useIcePlantStore';
import { ROLE_LIST } from '../domain/permissions';
import { localRepository } from '../repository/localStorageAdapter';
import { Button, Card, Field, PageHeader, StatusBadge, inputCls } from '../components/ui/primitives';
import { downloadTextFile, formatDateTime } from '../utils/format';

export function SettingsPage() {
  const db = useIcePlantStore((s) => s.db);
  const updateSettings = useIcePlantStore((s) => s.updateSettings);
  const toggleTheme = useIcePlantStore((s) => s.toggleTheme);
  const restoreFromJson = useIcePlantStore((s) => s.restoreFromJson);
  const resetDemoData = useIcePlantStore((s) => s.resetDemoData);

  const [tab, setTab] = useState<'general' | 'branches' | 'roles' | 'backup' | 'audit'>('general');
  const [form, setForm] = useState({
    companyName: db.settings.companyName,
    gstinDemo: db.settings.gstinDemo,
    registeredAddress: db.settings.registeredAddress,
    defaultTaxLabel: db.settings.defaultTaxLabel,
    defaultTaxRatePercent: String(db.settings.defaultTaxRatePercent),
    defaultElectricityRatePerKwh: String(db.settings.defaultElectricityRatePerKwh),
    invoiceFooterNote: db.settings.invoiceFooterNote,
  });
  const [restoreText, setRestoreText] = useState('');
  const [restoreError, setRestoreError] = useState('');

  const saveGeneral = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings({
      companyName: form.companyName,
      gstinDemo: form.gstinDemo,
      registeredAddress: form.registeredAddress,
      defaultTaxLabel: form.defaultTaxLabel,
      defaultTaxRatePercent: Number(form.defaultTaxRatePercent) || 0,
      defaultElectricityRatePerKwh: Number(form.defaultElectricityRatePerKwh) || 0,
      invoiceFooterNote: form.invoiceFooterNote,
    });
  };

  const handleExportBackup = () => {
    const json = localRepository.exportJson(db);
    downloadTextFile(`leo-iceplant-backup-${new Date().toISOString().slice(0, 10)}.json`, json);
  };

  const handleRestore = () => {
    setRestoreError('');
    const res = restoreFromJson(restoreText);
    if (!res.ok) {
      setRestoreError(res.error || 'Backup validation failed.');
    } else {
      setRestoreText('');
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Settings & Backup"
        subtitle="Company branding, branch configuration, demo RBAC matrix, JSON backup/restore, and activity audit log."
      />

      <div className="flex flex-wrap gap-1.5 border-b border-[var(--border-color)] pb-2">
        {(
          [
            ['general', 'General & Billing', Save],
            ['branches', 'Branches', Building2],
            ['roles', 'Demo Roles Matrix', Shield],
            ['backup', 'Backup & Reset', DatabaseBackup],
            ['audit', 'Activity Log', History],
          ] as [typeof tab, string, React.FC<{ className?: string }>][]
        ).map(([key, label, Icon]) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer ${
              tab === key ? 'bg-[#0284C7] text-white' : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Icon className="w-3.5 h-3.5" /> {label}
          </button>
        ))}
      </div>

      {tab === 'general' && (
        <Card className="p-5">
          <form onSubmit={saveGeneral} className="space-y-4">
            <div className="flex items-center justify-between p-3 rounded-xl bg-[var(--bg-subtle)]">
              <div>
                <div className="text-xs font-semibold">Appearance Theme</div>
                <div className="text-[11px] text-[var(--text-muted)]">Currently {db.settings.theme === 'dark' ? 'Dark Arctic Navy' : 'Light Glacier Blue'}</div>
              </div>
              <Button type="button" variant="outline" size="sm" onClick={toggleTheme}>
                {db.settings.theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                Switch to {db.settings.theme === 'dark' ? 'Light' : 'Dark'}
              </Button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Field label="Company / Plant Display Name">
                <input className={inputCls} value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} />
              </Field>
              <Field label="GSTIN (Demo Placeholder)">
                <input className={inputCls} value={form.gstinDemo} onChange={(e) => setForm({ ...form, gstinDemo: e.target.value })} />
              </Field>
              <Field label="Default Tax Label">
                <input className={inputCls} value={form.defaultTaxLabel} onChange={(e) => setForm({ ...form, defaultTaxLabel: e.target.value })} />
              </Field>
              <Field label="Default Tax Rate (%)">
                <input type="number" step="0.5" className={inputCls} value={form.defaultTaxRatePercent} onChange={(e) => setForm({ ...form, defaultTaxRatePercent: e.target.value })} />
              </Field>
              <Field label="Default Electricity Tariff (₹/kWh)">
                <input type="number" step="0.1" className={inputCls} value={form.defaultElectricityRatePerKwh} onChange={(e) => setForm({ ...form, defaultElectricityRatePerKwh: e.target.value })} />
              </Field>
            </div>
            <Field label="Registered Address (Printable Documents)">
              <textarea className={inputCls} rows={2} value={form.registeredAddress} onChange={(e) => setForm({ ...form, registeredAddress: e.target.value })} />
            </Field>
            <Field label="Printable Invoice Footer Notice">
              <textarea className={inputCls} rows={2} value={form.invoiceFooterNote} onChange={(e) => setForm({ ...form, invoiceFooterNote: e.target.value })} />
            </Field>
            <div className="flex justify-end">
              <Button type="submit"><Save className="w-3.5 h-3.5" /> Save Settings</Button>
            </div>
          </form>
        </Card>
      )}

      {tab === 'branches' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {db.branches.map((b) => (
            <Card key={b.id} className="p-4 space-y-2">
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-[10px] font-mono text-[var(--text-muted)]">{b.code}</span>
                  <h3 className="text-sm font-semibold">{b.name}</h3>
                </div>
                <StatusBadge status={b.active ? 'Active' : 'Inactive'} />
              </div>
              <p className="text-xs text-[var(--text-secondary)]">{b.address}</p>
              <div className="text-[11px] text-[var(--text-muted)] pt-2 border-t border-[var(--border-color)]">
                Manager alias: {b.managerAlias} · {b.phone}
              </div>
            </Card>
          ))}
        </div>
      )}

      {tab === 'roles' && (
        <Card className="overflow-hidden">
          <div className="p-3 bg-amber-50 dark:bg-amber-950/30 border-b border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-300">
            <strong>Demo roles — not secure authentication.</strong> Switch active roles in the top header to test access guards.
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[var(--bg-subtle)] border-b border-[var(--border-color)]">
                  <th className="py-2.5 px-3 font-semibold">Role</th>
                  <th className="py-2.5 px-3 font-semibold">Scope Description</th>
                  <th className="py-2.5 px-3 font-semibold">Orders</th>
                  <th className="py-2.5 px-3 font-semibold">Billing</th>
                  <th className="py-2.5 px-3 font-semibold">Settings</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-color)]">
                {ROLE_LIST.map((r) => (
                  <tr key={r.id}>
                    <td className="py-2.5 px-3 font-semibold">{r.label}</td>
                    <td className="py-2.5 px-3 text-[var(--text-muted)]">{r.description}</td>
                    <td className="py-2.5 px-3 text-[11px]">{r.permissions.orders.join(', ') || 'No access'}</td>
                    <td className="py-2.5 px-3 text-[11px]">{r.permissions.billing.join(', ') || 'No access'}</td>
                    <td className="py-2.5 px-3 text-[11px]">{r.permissions.settings.join(', ') || 'No access'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {tab === 'backup' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Card className="p-5 space-y-3">
            <h3 className="text-sm font-semibold">Export & Reset Local Data</h3>
            <p className="text-xs text-[var(--text-secondary)]">
              All records live inside your browser's LocalStorage (`leo_iceplant_db_v1`). Download a validated JSON snapshot anytime.
            </p>
            <div className="flex flex-wrap gap-2 pt-2">
              <Button size="sm" onClick={handleExportBackup}>
                <Download className="w-3.5 h-3.5" /> Export JSON Backup
              </Button>
              <Button
                variant="danger"
                size="sm"
                onClick={() => {
                  if (window.confirm('Reset all local data back to the initial LEO IcePlant demo dataset?')) {
                    resetDemoData();
                  }
                }}
              >
                <RotateCcw className="w-3.5 h-3.5" /> Reset Demo Data
              </Button>
            </div>
          </Card>

          <Card className="p-5 space-y-3">
            <h3 className="text-sm font-semibold">Restore from JSON Backup</h3>
            <p className="text-xs text-[var(--text-secondary)]">
              Schema and foreign-key relationships are validated before replacing state. Invalid JSON fails safely without overwriting good data.
            </p>
            {restoreError && <div className="p-2 rounded-lg bg-rose-50 text-xs text-rose-700 border border-rose-200">{restoreError}</div>}
            <textarea
              className={inputCls}
              rows={5}
              value={restoreText}
              onChange={(e) => setRestoreText(e.target.value)}
              placeholder='Paste exported JSON backup here...'
            />
            <Button variant="secondary" size="sm" disabled={!restoreText.trim()} onClick={handleRestore}>
              <Upload className="w-3.5 h-3.5" /> Validate & Restore
            </Button>
          </Card>
        </div>
      )}

      {tab === 'audit' && (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[var(--bg-subtle)] border-b border-[var(--border-color)]">
                  <th className="py-2.5 px-3 font-semibold">Time</th>
                  <th className="py-2.5 px-3 font-semibold">Actor</th>
                  <th className="py-2.5 px-3 font-semibold">Module</th>
                  <th className="py-2.5 px-3 font-semibold">Reference</th>
                  <th className="py-2.5 px-3 font-semibold">Summary</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-color)]">
                {db.auditLog.slice(0, 40).map((a) => (
                  <tr key={a.id}>
                    <td className="py-2 px-3 whitespace-nowrap text-[var(--text-muted)]">{formatDateTime(a.timestamp)}</td>
                    <td className="py-2 px-3 font-medium">{a.actorName}</td>
                    <td className="py-2 px-3 capitalize">{a.module}</td>
                    <td className="py-2 px-3 font-mono text-[11px]">{a.entityRef}</td>
                    <td className="py-2 px-3">{a.summary}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
