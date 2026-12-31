import React, { useState } from 'react';
import { MessageSquare, Plus, Copy, CheckCircle2, ShieldAlert } from 'lucide-react';
import { useIcePlantStore } from '../store/useIcePlantStore';
import type { CommunicationDraft } from '../domain/types';
import { Button, Card, Field, Modal, PageHeader, StatusBadge, inputCls } from '../components/ui/primitives';
import { formatDateTime } from '../utils/format';

export function CommunicationsPage() {
  const db = useIcePlantStore((s) => s.db);
  const saveCommunication = useIcePlantStore((s) => s.saveCommunication);
  const markCommunicationSent = useIcePlantStore((s) => s.markCommunicationSent);
  const pushToast = useIcePlantStore((s) => s.pushToast);

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    branchId: db.activeBranchId === 'ALL' ? db.branches[0]?.id || 'br-che' : db.activeBranchId,
    eventType: 'Order Reserved' as CommunicationDraft['eventType'],
    recipientAlias: 'Coromandel Seafood (Alias)',
    channel: 'WhatsApp Demo' as CommunicationDraft['channel'],
    linkedRef: '',
    message: db.settings.whatsappTemplateOrder,
  });

  const rows = db.communications.filter((c) => db.activeBranchId === 'ALL' || c.branchId === db.activeBranchId);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    saveCommunication({ ...form, status: 'Draft' });
    setModalOpen(false);
  };

  const handleCopy = (text: string) => {
    navigator.clipboard?.writeText(text);
    pushToast({ title: 'Message copied to clipboard', tone: 'info' });
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Communications Demo Workspace"
        subtitle="WhatsApp notification demo drafts & local notices. Zero external messages are transmitted."
        actions={
          <Button size="sm" onClick={() => setModalOpen(true)}>
            <Plus className="w-3.5 h-3.5" /> New Demo Draft
          </Button>
        }
      />

      <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 flex items-center gap-2.5 text-xs text-amber-800 dark:text-amber-300">
        <ShieldAlert className="w-4 h-4 shrink-0" />
        <span>
          <strong>WhatsApp notification demo:</strong> Drafts are stored locally with fictional recipient aliases.
          Marking as "Simulated Sent" updates only the local log—no external WhatsApp or SMS API is connected.
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {rows.map((c) => (
          <Card key={c.id} className="p-4 flex flex-col justify-between gap-3">
            <div className="space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold text-[var(--text-primary)]">{c.eventType} · {c.refCode}</div>
                  <div className="text-[11px] text-[var(--text-muted)]">To: {c.recipientAlias} ({c.channel})</div>
                </div>
                <StatusBadge status={c.status} />
              </div>
              <div className="p-3 rounded-lg bg-[var(--bg-subtle)] text-xs text-[var(--text-primary)] leading-relaxed">
                {c.message}
              </div>
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-[var(--border-color)]">
              <span className="text-[10px] text-[var(--text-muted)]">{formatDateTime(c.updatedAt)}</span>
              <div className="flex gap-1.5">
                <Button variant="outline" size="sm" onClick={() => handleCopy(c.message)}>
                  <Copy className="w-3 h-3" /> Copy
                </Button>
                {c.status === 'Draft' && (
                  <Button size="sm" onClick={() => markCommunicationSent(c.id)}>
                    <CheckCircle2 className="w-3 h-3" /> Mark Simulated Sent
                  </Button>
                )}
              </div>
            </div>
          </Card>
        ))}
        {rows.length === 0 && (
          <Card className="p-8 text-center text-xs text-[var(--text-muted)] md:col-span-2">
            <MessageSquare className="w-6 h-6 mx-auto mb-2 text-[var(--accent)]" />
            No communication drafts in this branch.
          </Card>
        )}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create Local Notification Draft" maxWidth="max-w-lg">
        <form onSubmit={handleSave} className="space-y-3">
          <Field label="Event Type">
            <select className={inputCls} value={form.eventType} onChange={(e) => setForm({ ...form, eventType: e.target.value as CommunicationDraft['eventType'] })}>
              <option>Order Reserved</option>
              <option>Dispatch Ready</option>
              <option>Payment Reminder</option>
              <option>Stock Hold Alert</option>
              <option>Shift Notice</option>
            </select>
          </Field>
          <Field label="Channel">
            <select className={inputCls} value={form.channel} onChange={(e) => setForm({ ...form, channel: e.target.value as CommunicationDraft['channel'] })}>
              <option>WhatsApp Demo</option>
              <option>Local Notice</option>
            </select>
          </Field>
          <Field label="Fictional Recipient Alias" required>
            <input className={inputCls} value={form.recipientAlias} onChange={(e) => setForm({ ...form, recipientAlias: e.target.value })} />
          </Field>
          <Field label="Linked Reference (Optional)">
            <input className={inputCls} value={form.linkedRef} onChange={(e) => setForm({ ...form, linkedRef: e.target.value })} placeholder="ORD-2026-001" />
          </Field>
          <Field label="Draft Message" required>
            <textarea className={inputCls} rows={4} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} />
          </Field>
          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border-color)]">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit">Save Draft Locally</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
