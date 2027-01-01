import { useEffect, useId, useRef } from 'react';
import { Link } from 'react-router-dom';
import { X } from 'lucide-react';

export const cx = (...a) => a.filter(Boolean).join(' ');

export function Card({ className, children, as: Tag = 'section', ...rest }) {
  return <Tag className={cx('min-w-0 rounded-3xl border border-line bg-card p-4 sm:p-5 xl:p-6', className)} {...rest}>{children}</Tag>;
}

const chipKinds = {
  ok: 'bg-ok-bg text-ok', bad: 'bg-bad-bg text-bad', warn: 'bg-warn-bg text-warn', off: 'bg-off-bg text-off',
};
export function Chip({ kind = 'off', children, className }) {
  return <span className={cx('inline-flex shrink-0 items-center whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold', chipKinds[kind], className)}>{children}</span>;
}
const statusKind = { Running: 'ok', Live: 'ok', Online: 'ok', Active: 'ok', Stopped: 'bad', 'Needs attention': 'bad', Alarm: 'bad', Warning: 'warn', Offline: 'off', Disabled: 'off', 'Pending approval': 'warn', Approved: 'ok', Rejected: 'bad' };
export const StatusChip = ({ status, className }) => <Chip kind={statusKind[status] || 'off'} className={className}>{status}</Chip>;
export const statusDot = { Running: 'bg-ok', Stopped: 'bg-bad', Offline: 'bg-off' };

export function Btn({ to, variant = 'ghost', icon: Icon, children, className, ...rest }) {
  const styles = variant === 'primary'
    ? 'bg-brand text-on-brand hover:brightness-95'
    : 'border border-line bg-card text-ink hover:bg-soft';
  const cls = cx('inline-flex min-h-[44px] items-center justify-center gap-2 rounded-2xl px-4 py-2 text-sm font-semibold transition sm:min-h-[40px]', styles, className);
  const inner = <>{Icon && <Icon size={18} aria-hidden />}{children}</>;
  return to ? <Link to={to} className={cls} {...rest}>{inner}</Link> : <button type="button" className={cls} {...rest}>{inner}</button>;
}

export function Tile({ icon: Icon, size = 'md', className }) {
  const box = size === 'lg' ? 'h-16 w-16 rounded-2xl' : size === 'sm' ? 'h-9 w-9 rounded-xl' : 'h-11 w-11 rounded-xl';
  return <span className={cx('inline-flex shrink-0 items-center justify-center bg-brand text-on-brand', box, className)}><Icon size={size === 'lg' ? 30 : size === 'sm' ? 18 : 22} aria-hidden /></span>;
}

export function Mini({ label, value, unit, className }) {
  return (
    <div className={cx('min-w-0 rounded-xl border border-line bg-bg px-3.5 py-2.5', className)}>
      <div className="truncate text-xs text-mute">{label}</div>
      <div className="mt-0.5 font-display text-xl font-bold tabular">{value}{unit && <span className="ml-1 font-sans text-xs font-medium text-mute">{unit}</span>}</div>
    </div>
  );
}

export function PageHead({ eyebrow, title, sub, actions }) {
  return (
    <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
      <div className="min-w-0">
        {eyebrow && <div className="text-[11px] font-bold uppercase tracking-[.14em] text-accent">{eyebrow}</div>}
        <h1 className="mt-1 font-display text-3xl font-semibold leading-tight sm:text-4xl">{title}</h1>
        {sub && <p className="mt-1.5 text-sm text-mute">{sub}</p>}
      </div>
      {actions && <div className="no-print flex flex-wrap gap-2.5">{actions}</div>}
    </div>
  );
}

export function SectionTitle({ title, sub, right }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0"><h2 className="font-display text-lg font-semibold sm:text-xl">{title}</h2>{sub && <div className="mt-0.5 text-sm text-mute">{sub}</div>}</div>
      {right}
    </div>
  );
}

export function Segmented({ value, onChange, options, label }) {
  return (
    <div role="group" aria-label={label} className="inline-flex rounded-full border border-line bg-bg p-1">
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={value === o.value} onClick={() => onChange(o.value)}
          className={cx('min-h-[36px] rounded-full px-3.5 text-sm font-semibold transition', value === o.value ? 'bg-brand text-on-brand' : 'text-mute hover:text-ink')}>{o.label}</button>
      ))}
    </div>
  );
}

const inputCls = 'min-h-[44px] w-full rounded-xl border border-line bg-bg px-3.5 py-2 text-sm text-ink placeholder:text-mute focus:border-accent focus:outline-none sm:min-h-[40px]';
export function Field({ label, hint, className, ...props }) {
  const id = useId();
  return (
    <label htmlFor={id} className={cx('block text-sm font-medium', className)}>
      {label}
      <input id={id} className={cx(inputCls, 'mt-1.5')} {...props} />
      {hint && <span className="mt-1 block text-xs font-normal text-mute">{hint}</span>}
    </label>
  );
}
export function SelectField({ label, options, className, ...props }) {
  const id = useId();
  return (
    <label htmlFor={id} className={cx('block text-sm font-medium', className)}>
      {label}
      <select id={id} className={cx(inputCls, 'mt-1.5')} {...props}>{options.map((o) => <option key={o.value ?? o} value={o.value ?? o}>{o.label ?? o}</option>)}</select>
    </label>
  );
}
export const SearchInput = ({ className, ...props }) => (
  <input type="search" className={cx(inputCls, className)} {...props} />
);
export const Select = ({ options, className, ...props }) => (
  <select className={cx(inputCls, className)} {...props}>{options.map((o) => <option key={o.value ?? o} value={o.value ?? o}>{o.label ?? o}</option>)}</select>
);

/** Centered dialog on big screens, bottom sheet on phones. Esc and the backdrop close it. */
export function Modal({ open, onClose, title, children }) {
  const ref = useRef(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && closeRef.current();
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    (ref.current?.querySelector('form input,form select') || ref.current?.querySelector('input,select,button'))?.focus();
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [open]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} role="dialog" aria-modal="true" aria-label={title}
        className="max-h-[92vh] w-full overflow-y-auto rounded-t-3xl border border-line bg-card p-5 shadow-2xl sm:max-w-md sm:rounded-3xl sm:p-6 3xl:max-w-lg">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="font-display text-xl font-bold">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-lg p-2 text-mute hover:bg-soft"><X size={20} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

export const Empty = ({ icon: Icon, title, text }) => (
  <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-line px-6 py-10 text-center">
    {Icon && <Tile icon={Icon} />}
    <div className="font-display text-lg font-bold">{title}</div>
    {text && <p className="max-w-md text-sm text-mute">{text}</p>}
  </div>
);

export const Row = ({ label, children }) => (
  <div className="flex items-center justify-between gap-4 border-b border-line py-3 text-sm">
    <span className="text-mute">{label}</span><b className="text-right font-semibold tabular">{children}</b>
  </div>
);

export const Logo = ({ className = 'h-10' }) => (
  <>
    <img src="./logo.png" alt="Nithil Innovations" className={cx('w-auto dark:hidden', className)} />
    <img src="./logo-dark.png" alt="Nithil Innovations" className={cx('hidden w-auto dark:block', className)} />
  </>
);

/** "Are you sure?" pop-up for deleting something. */
export function ConfirmDialog({ open, title = 'Delete', message, confirmLabel = 'Delete', onConfirm, onClose }) {
  return (
    <Modal open={open} onClose={onClose} title={title}>
      <p className="text-sm text-mute">{message}</p>
      <p className="mt-2 text-sm font-semibold text-bad">This cannot be undone.</p>
      <div className="mt-5 flex justify-end gap-2.5">
        <Btn onClick={onClose}>Cancel</Btn>
        <button type="button" onClick={onConfirm} className="inline-flex min-h-[44px] items-center justify-center rounded-2xl bg-bad px-4 py-2 text-sm font-semibold text-white hover:brightness-95 sm:min-h-[40px]">{confirmLabel}</button>
      </div>
    </Modal>
  );
}
