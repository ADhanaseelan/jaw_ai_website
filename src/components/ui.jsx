import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchStoredImage } from '../lib/live';
import { AlertCircle, CheckCircle2, Image as ImageIcon, Info, X } from 'lucide-react';

export const cx = (...a) => a.filter(Boolean).join(' ');

const TOAST_EVENT = 'jaw-ai:toast';
export function toast(message, kind = 'success') {
  if (!message) return;
  window.dispatchEvent(new CustomEvent(TOAST_EVENT, { detail: { message: String(message), kind } }));
}
export function ToastViewport() {
  const [current, setCurrent] = useState(null);
  useEffect(() => {
    let timer;
    const onToast = ({ detail }) => {
      window.clearTimeout(timer);
      setCurrent({ ...detail, id: Date.now() });
      timer = window.setTimeout(() => setCurrent(null), 2000);
    };
    window.addEventListener(TOAST_EVENT, onToast);
    return () => { window.removeEventListener(TOAST_EVENT, onToast); window.clearTimeout(timer); };
  }, []);
  if (!current) return null;
  const Icon = current.kind === 'error' ? AlertCircle : current.kind === 'info' ? Info : CheckCircle2;
  const color = current.kind === 'error' ? 'text-bad' : current.kind === 'info' ? 'text-accent' : 'text-ok';
  return <div className="pointer-events-none fixed right-4 top-[5.25rem] z-[100] w-[calc(100vw-2rem)] max-w-sm sm:right-6" role={current.kind === 'error' ? 'alert' : 'status'} aria-live="polite">
    <div className="pointer-events-auto flex items-start gap-3 rounded-2xl border border-line bg-card px-4 py-3 text-sm font-medium text-ink shadow-xl">
      <Icon size={19} className={`mt-0.5 shrink-0 ${color}`} aria-hidden />
      <span className="min-w-0 flex-1 break-words leading-relaxed">{current.message}</span>
      <button type="button" aria-label="Dismiss notification" onClick={() => setCurrent(null)} className="rounded-lg p-1 text-mute hover:bg-soft"><X size={16} aria-hidden /></button>
    </div>
  </div>;
}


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
    <img src={`${import.meta.env.BASE_URL}logo.png`} alt="Nithil Innovations" className={cx('w-auto dark:hidden', className)} />
    <img src={`${import.meta.env.BASE_URL}logo-dark.png`} alt="Nithil Innovations" className={cx('hidden w-auto dark:block', className)} />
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

/** Reads a picture the person chose and shrinks it, so it can be kept in the browser. */
export function readImage(file, max = 320) {
  return new Promise((resolve, reject) => {
    if (!file || !['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type)) return reject(new Error('Choose a JPG, PNG, WebP or GIF image.'));
    if (file.size > 8 * 1024 * 1024) return reject(new Error('Image must be smaller than 8 MB.'));
    if (file.type === 'image/gif') return reject(new Error('Animated GIFs are not supported for profile photos.'));
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      const ctx = c.getContext('2d');
      if (!ctx) { URL.revokeObjectURL(url); reject(new Error('Image preview is unavailable.')); return; }
      ctx.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url); resolve(c.toDataURL('image/jpeg', 0.82));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('That picture could not be read.')); };
    img.src = url;
  });
}

/** Round or rounded-square picture, falling back to initials. */
export function Avatar({ src, name = '?', initials, className = 'h-10 w-10', round = true, icon: Icon,
  cloudKind, cloudId, imageRevision = 0 }) {
  const [failedSrc, setFailedSrc] = useState('');
  const [cloudSrc, setCloudSrc] = useState('');
  useEffect(() => {
    if (!cloudKind || !cloudId) return undefined;
    let alive = true;
    let blobUrl = '';
    setCloudSrc('');
    void fetchStoredImage(cloudKind, cloudId).then(url => {
      if (!alive) { if (url) URL.revokeObjectURL(url); return; }
      blobUrl = url;
      setCloudSrc(url);
    }).catch(() => { if (alive) setCloudSrc(''); });
    return () => { alive = false; if (blobUrl) URL.revokeObjectURL(blobUrl); };
  }, [cloudKind, cloudId, imageRevision]);
  const selectedSrc = cloudSrc || src;
  const visibleImage = Boolean(selectedSrc && selectedSrc !== failedSrc);
  return (
    <span className={cx('inline-flex shrink-0 items-center justify-center overflow-hidden bg-brand font-bold text-on-brand', round ? 'rounded-full' : 'rounded-2xl', className)}>
      {visibleImage
        ? <img src={selectedSrc} alt="" loading="lazy" decoding="async" onError={() => setFailedSrc(selectedSrc)} className="h-full w-full object-cover" />
        : Icon ? <Icon size={20} aria-hidden /> : (initials ?? (name[0] || '?').toUpperCase())}
    </span>
  );
}

/** "Add photo" control used in the plant, machine and profile forms. */
export function PhotoField({ label = 'Photo', value, onChange, round = false }) {
  const id = useId();
  const [err, setErr] = useState('');
  const pick = async (e) => {
    const f = e.target.files?.[0]; e.target.value = '';
    if (!f) return;
    try { setErr(''); onChange(await readImage(f)); } catch (ex) { setErr(ex.message); }
  };
  return (
    <div>
      <div className="text-sm font-medium">{label} <span className="font-normal text-mute">(optional)</span></div>
      <div className="mt-1.5 flex items-center gap-3">
        <Avatar src={value} name="+" round={round} className="h-16 w-16 !bg-soft !text-accent text-2xl" icon={value ? undefined : ImageIcon} />
        <div className="flex flex-wrap gap-2">
          <label htmlFor={id} className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-2xl border border-line bg-card px-4 text-sm font-semibold hover:bg-soft focus-within:outline focus-within:outline-2 focus-within:outline-accent">
            <ImageIcon size={16} aria-hidden />{value ? 'Change photo' : 'Choose photo'}
            <input id={id} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={pick} />
          </label>
          {value && <button type="button" onClick={() => onChange('')} className="inline-flex min-h-[40px] items-center rounded-2xl px-3 text-sm font-semibold text-bad hover:bg-bad-bg">Remove</button>}
        </div>
      </div>
      {err && <p role="alert" className="mt-1.5 text-xs text-bad">{err}</p>}
    </div>
  );
}
