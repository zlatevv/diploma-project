import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Loader2, Minus, Plus, SearchX, X } from 'lucide-react';
import { FORMATS } from '../utils/helpers.js';

export const cx = (...a) => a.filter(Boolean).join(' ');

export const listVariants = { hidden: {}, show: { transition: { staggerChildren: 0.05 } } };
export const itemVariants = { hidden: { opacity: 0, y: 8 }, show: { opacity: 1, y: 0 } };

const PILL = {
  DRAFT: 'bg-amber-100 text-amber-700 ring-amber-200',
  ONGOING: 'bg-brand-600 text-white ring-brand-600',
  COMPLETED: 'bg-slate-200 text-slate-600 ring-slate-300',
  SCHEDULED: 'bg-slate-100 text-slate-600 ring-slate-200',
  FINISHED: 'bg-slate-200 text-slate-600 ring-slate-300',
  LIVE: 'bg-gradient-to-r from-rose-500 to-rose-600 text-white ring-rose-500',
};

export function LiveDot({ className = 'bg-white' }) {
  return (
    <span className="relative flex h-2 w-2">
      <motion.span
        className={cx('absolute inline-flex h-full w-full rounded-full', className)}
        animate={{ scale: [1, 2.6], opacity: [0.7, 0] }}
        transition={{ duration: 1.4, repeat: Infinity, ease: 'easeOut' }}
      />
      <span className={cx('relative inline-flex h-2 w-2 rounded-full', className)} />
    </span>
  );
}

export function StatusPill({ status }) {
  const s = (status || 'UNKNOWN').toUpperCase();
  return (
    <span className={cx('inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ring-inset', PILL[s] || PILL.SCHEDULED)}>
      {s === 'LIVE' && <LiveDot />}
      {s}
    </span>
  );
}

export function FormatBadge({ format }) {
  return <span className="inline-flex rounded-full bg-brand-50 px-2.5 py-0.5 text-[11px] font-semibold text-brand-700 ring-1 ring-inset ring-brand-100">{FORMATS[format] || format || 'Format'}</span>;
}

export function AnimatedNumber({ value, className }) {
  return (
    <span className={cx('relative inline-flex tabular-nums', className)}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={value}
          initial={{ y: -18, opacity: 0, scale: 1.35 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          exit={{ y: 18, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 420, damping: 24 }}
          className="inline-block"
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

const TINTS = ['bg-indigo-100 text-indigo-700', 'bg-emerald-100 text-emerald-700', 'bg-amber-100 text-amber-700', 'bg-sky-100 text-sky-700', 'bg-rose-100 text-rose-700', 'bg-violet-100 text-violet-700'];
export function TeamBadge({ name = '?', size = 'md', dark = false, type }) {
  const hash = [...name].reduce((a, c) => a + c.charCodeAt(0), 0);
  const dim = size === 'lg' ? 'h-14 w-14 text-xl' : size === 'sm' ? 'h-6 w-6 text-[10px]' : 'h-8 w-8 text-xs';
  return (
    <span className={cx('inline-flex shrink-0 items-center justify-center font-bold', type === 'INDIVIDUAL' ? 'rounded-lg' : 'rounded-full', dim, dark ? 'bg-white/15 text-white ring-1 ring-white/30' : TINTS[hash % TINTS.length])}>
      {name.trim().slice(0, 2).toUpperCase()}
    </span>
  );
}

export function Modal({ open, onClose, title, children, maxWidth = 'max-w-md' }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-50 flex items-center justify-center p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={onClose} />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            className={cx('relative max-h-[90vh] w-full overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl', maxWidth)}
            initial={{ opacity: 0, y: 16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 380, damping: 30 }}
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold">{title}</h2>
              <button onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700" aria-label="Close"><X size={18} /></button>
            </div>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function Tabs({ tabs, value, onChange, id = 'tabs' }) {
  return (
    <div className="flex gap-1 overflow-x-auto border-b border-slate-200" role="tablist">
      {tabs.map((t) => (
        <button key={t.key} role="tab" aria-selected={value === t.key} onClick={() => onChange(t.key)} className={cx('relative whitespace-nowrap px-4 py-2.5 text-sm font-medium transition-colors', value === t.key ? 'text-brand-700' : 'text-slate-500 hover:text-slate-800')}>
          {t.label}
          {value === t.key && <motion.span layoutId={id} className="absolute inset-x-0 -bottom-px h-0.5 rounded bg-brand-600" />}
        </button>
      ))}
    </div>
  );
}

export function PageLoader({ label = 'Loading…' }) {
  return (
    <div className="flex items-center justify-center gap-2 py-20 text-sm text-slate-500">
      <Loader2 className="animate-spin" size={18} /> {label}
    </div>
  );
}

export function EmptyState({ icon: Icon = SearchX, title, text, action }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-6 py-14 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400"><Icon size={22} /></span>
      <h3 className="text-base font-semibold text-slate-800">{title}</h3>
      {text && <p className="max-w-sm text-sm text-slate-500">{text}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export function Field({ label, children, hint }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-slate-400">{hint}</span>}
    </label>
  );
}

export function Stepper({ value, onChange, min = 1, max = 99, label }) {
  return (
    <div className="inline-flex items-center overflow-hidden rounded-lg border border-slate-200 bg-white" role="group" aria-label={label}>
      <button type="button" className="px-2.5 py-2 text-slate-500 hover:bg-slate-50 disabled:opacity-40" disabled={value <= min} onClick={() => onChange(value - 1)} aria-label="Decrease"><Minus size={14} /></button>
      <span className="w-10 text-center text-sm font-semibold tabular-nums">{value}</span>
      <button type="button" className="px-2.5 py-2 text-slate-500 hover:bg-slate-50 disabled:opacity-40" disabled={value >= max} onClick={() => onChange(value + 1)} aria-label="Increase"><Plus size={14} /></button>
    </div>
  );
}

export function Toggle({ checked, onChange, label }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)} className={cx('relative h-6 w-11 rounded-full transition-colors', checked ? 'bg-brand-600' : 'bg-slate-300')}>
      <motion.span layout transition={{ type: 'spring', stiffness: 500, damping: 32 }} className={cx('absolute top-0.5 h-5 w-5 rounded-full bg-white shadow', checked ? 'right-0.5' : 'left-0.5')} />
    </button>
  );
}

export function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
      </div>
      {actions}
    </div>
  );
}
