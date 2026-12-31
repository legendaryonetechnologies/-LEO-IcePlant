import { ShieldCheck, Database, Cpu, ExternalLink } from 'lucide-react';
import { BrandLogo, Card, PageHeader } from '../components/ui/primitives';

export function AboutPage() {
  return (
    <div className="space-y-4 max-w-4xl">
      <PageHeader
        title="About LEO IcePlant"
        subtitle="Product #166 — Specialized Manufacturing & Processing commercial frontend demonstration."
      />

      <Card className="p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[var(--border-color)]">
          <BrandLogo />
          <a
            href="https://www.legendaryone.in"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0284C7] hover:underline"
          >
            legendaryone.in <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>

        <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
          <strong>LEO IcePlant</strong> demonstrates end-to-end daily operations for commercial ice manufacturing
          plants: product &amp; stated capacity records, shift &amp; line schedules, batch electricity meter logs,
          manual cold stock quality reviews, customer orders &amp; partial dispatches, and demo billing/cost reports.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div className="p-3.5 rounded-xl bg-[var(--bg-subtle)] space-y-1.5">
            <div className="flex items-center gap-1.5 font-semibold text-[var(--text-primary)]">
              <Database className="w-4 h-4 text-[#0284C7]" /> Frontend-Only Persistence
            </div>
            <p className="text-[var(--text-muted)]">
              All records are synthetic fixtures persisted locally in browser LocalStorage via a swappable repository interface.
            </p>
          </div>
          <div className="p-3.5 rounded-xl bg-[var(--bg-subtle)] space-y-1.5">
            <div className="flex items-center gap-1.5 font-semibold text-[var(--text-primary)]">
              <ShieldCheck className="w-4 h-4 text-emerald-600" /> Local Demo Security Notice
            </div>
            <p className="text-[var(--text-muted)]">
              Demo roles illustrate RBAC workflows in the UI only. This build does not implement production authentication, encryption, or compliance guarantees.
            </p>
          </div>
          <div className="p-3.5 rounded-xl bg-[var(--bg-subtle)] space-y-1.5">
            <div className="flex items-center gap-1.5 font-semibold text-[var(--text-primary)]">
              <Cpu className="w-4 h-4 text-indigo-600" /> Simulated Local Assistant
            </div>
            <p className="text-[var(--text-muted)]">
              Uses deterministic keyword filtering over local Zustand selectors. No external AI, API keys, or cloud services are used.
            </p>
          </div>
        </div>

        <div className="text-xs text-[var(--text-muted)] pt-3 border-t border-[var(--border-color)] flex flex-col sm:flex-row justify-between gap-2">
          <span>Legendary One — Where Innovation Meets Excellence</span>
          <span>Powered by Legendary One</span>
        </div>
      </Card>
    </div>
  );
}
