import React, { useEffect, useState } from 'react';
import { X, AlertTriangle, CheckCircle2, Info, XCircle } from 'lucide-react';
import { useIcePlantStore } from '../../store/useIcePlantStore';

export function BrandLogo({ compact = false, onDark = false }: { compact?: boolean; onDark?: boolean }) {
  const [failed, setFailed] = useState(false);

  return (
    <div className="flex items-center gap-2.5 min-w-0">
      <div
        className={`shrink-0 rounded-lg overflow-hidden flex items-center justify-center ${
          onDark ? 'bg-white/95 p-1' : 'bg-white border border-[var(--border-color)] p-1'
        } ${compact ? 'w-8 h-8' : 'w-9 h-9'}`}
      >
        {!failed ? (
          <img
            src="/logo.png"
            alt="Legendary One logo"
            className="w-full h-full object-contain"
            onError={() => setFailed(true)}
          />
        ) : (
          <span className="text-[11px] font-bold text-[#0B192C] leading-none">L1</span>
        )}
      </div>
      {!compact && (
        <div className="min-w-0 leading-tight">
          <div className={`font-bold tracking-tight truncate ${onDark ? 'text-white' : 'text-[var(--text-primary)]'} text-sm`}>
            LEO IcePlant
          </div>
          <div className={`text-[10px] truncate ${onDark ? 'text-sky-200/80' : 'text-[var(--text-muted)]'}`}>
            Powered by Legendary One
          </div>
        </div>
      )}
    </div>
  );
}

const BADGE_TONES: Record<string, string> = {
  success: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800',
  warning: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800',
  danger: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800',
  info: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-800',
  neutral: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800/70 dark:text-slate-300 dark:border-slate-700',
};

export function StatusBadge({ status }: { status: string }) {
  const s = status.toLowerCase();
  let tone = BADGE_TONES.neutral;
  if (['completed', 'verified', 'accepted', 'dispatched', 'paid', 'active', 'simulated sent'].some((k) => s.includes(k))) {
    tone = BADGE_TONES.success;
  } else if (['planned', 'in progress', 'logged', 'reserved', 'confirmed', 'posted', 'partial'].some((k) => s.includes(k))) {
    tone = BADGE_TONES.info;
  } else if (['pending', 'held', 'draft', 'overdue'].some((k) => s.includes(k))) {
    tone = BADGE_TONES.warning;
  } else if (['exception', 'rejected', 'cancelled', 'voided', 'inactive', 'archived'].some((k) => s.includes(k))) {
    tone = BADGE_TONES.danger;
  }

  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium border whitespace-nowrap ${tone}`}>
      {status}
    </span>
  );
}

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-[var(--text-primary)]">{title}</h1>
        {subtitle && <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-0.5">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 no-print">{actions}</div>}
    </div>
  );
}

export function Card({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`bg-[var(--bg-surface)] border border-[var(--border-color)] rounded-xl shadow-[0_1px_2px_rgba(11,25,44,0.04)] ${className}`}>
      {children}
    </div>
  );
}

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'outline' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'icon';
}) {
  const variants = {
    primary: 'bg-[#0284C7] hover:bg-[#0369A1] text-white border border-transparent shadow-xs',
    secondary: 'bg-[var(--bg-subtle)] hover:bg-[var(--border-color)] text-[var(--text-primary)] border border-[var(--border-color)]',
    outline: 'bg-transparent hover:bg-[var(--bg-subtle)] text-[var(--text-primary)] border border-[var(--border-strong)]',
    danger: 'bg-rose-600 hover:bg-rose-700 text-white border border-transparent',
    ghost: 'bg-transparent hover:bg-[var(--bg-subtle)] text-[var(--text-secondary)] border border-transparent',
  };
  const sizes = {
    sm: 'px-2.5 py-1.5 text-xs rounded-lg gap-1.5',
    md: 'px-3.5 py-2 text-xs sm:text-sm rounded-lg gap-2',
    icon: 'p-2 rounded-lg',
  };
  return (
    <button
      {...props}
      className={`inline-flex items-center justify-center font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer ${variants[variant]} ${sizes[size]} ${className}`}
    >
      {children}
    </button>
  );
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  maxWidth = 'max-w-2xl',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  maxWidth?: string;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 no-print" role="dialog" aria-modal="true" aria-label={title}>
      <div className="fixed inset-0 bg-[#050D18]/60 backdrop-blur-[1px]" onClick={onClose} />
      <div className={`relative z-10 w-full ${maxWidth} max-h-[90vh] flex flex-col bg-[var(--bg-surface)] border border-[var(--border-color)] rounded-xl shadow-2xl overflow-hidden`}>
        <div className="flex items-start justify-between px-5 py-4 border-b border-[var(--border-color)]">
          <div>
            <h2 className="text-base font-semibold text-[var(--text-primary)]">{title}</h2>
            {subtitle && <p className="text-xs text-[var(--text-muted)] mt-0.5">{subtitle}</p>}
          </div>
          <button
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 overflow-y-auto flex-1">{children}</div>
      </div>
    </div>
  );
}

export function Drawer({
  open,
  onClose,
  title,
  subtitle,
  children,
  width = 'max-w-xl',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  width?: string;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex justify-end no-print" role="dialog" aria-modal="true" aria-label={title}>
      <div className="fixed inset-0 bg-[#050D18]/50" onClick={onClose} />
      <div className={`relative z-10 w-full ${width} h-full bg-[var(--bg-surface)] border-l border-[var(--border-color)] shadow-2xl flex flex-col`}>
        <div className="flex items-start justify-between px-5 py-4 border-b border-[var(--border-color)]">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-[var(--text-primary)] truncate">{title}</h2>
            {subtitle && <p className="text-xs text-[var(--text-muted)] mt-0.5 truncate">{subtitle}</p>}
          </div>
          <button
            onClick={onClose}
            aria-label="Close drawer"
            className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 overflow-y-auto flex-1">{children}</div>
      </div>
    </div>
  );
}

export function Field({
  label,
  error,
  required,
  children,
  hint,
}: {
  label: string;
  error?: string;
  required?: boolean;
  children: React.ReactNode;
  hint?: string;
}) {
  return (
    <label className="block space-y-1">
      <span className="text-xs font-medium text-[var(--text-secondary)]">
        {label} {required && <span className="text-rose-500">*</span>}
      </span>
      {children}
      {hint && !error && <span className="block text-[11px] text-[var(--text-muted)]">{hint}</span>}
      {error && <span className="block text-[11px] text-rose-600 dark:text-rose-400">{error}</span>}
    </label>
  );
}

export const inputCls =
  'w-full rounded-lg border border-[var(--border-color)] bg-[var(--bg-surface)] text-[var(--text-primary)] px-3 py-2 text-sm placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[#0284C7]/40 focus:border-[#0284C7]';

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
      <div className="w-11 h-11 rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center mb-3">
        {icon}
      </div>
      <h3 className="text-sm font-semibold text-[var(--text-primary)]">{title}</h3>
      <p className="text-xs text-[var(--text-muted)] mt-1 max-w-sm">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ToastHost() {
  const toasts = useIcePlantStore((s) => s.toasts);
  const dismissToast = useIcePlantStore((s) => s.dismissToast);
  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-[60] flex flex-col gap-2 w-80 max-w-[calc(100vw-2rem)] no-print">
      {toasts.map((t) => {
        const Icon =
          t.tone === 'success'
            ? CheckCircle2
            : t.tone === 'error'
            ? XCircle
            : t.tone === 'warning'
            ? AlertTriangle
            : Info;
        const color =
          t.tone === 'success'
            ? 'text-emerald-600 dark:text-emerald-400'
            : t.tone === 'error'
            ? 'text-rose-600 dark:text-rose-400'
            : t.tone === 'warning'
            ? 'text-amber-600 dark:text-amber-400'
            : 'text-sky-600 dark:text-sky-400';

        return (
          <div
            key={t.id}
            className="flex items-start gap-2.5 p-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-color)] shadow-lg"
          >
            <Icon className={`w-4 h-4 shrink-0 mt-0.5 ${color}`} />
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold text-[var(--text-primary)]">{t.title}</div>
              {t.description && (
                <div className="text-[11px] text-[var(--text-secondary)] mt-0.5">{t.description}</div>
              )}
            </div>
            <button
              onClick={() => dismissToast(t.id)}
              className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              aria-label="Dismiss notification"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
