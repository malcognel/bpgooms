import React, { useState, useEffect, createContext, useContext } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { num } from './engine.js';

export const cx = (...a) => a.filter(Boolean).join(' ');
const W = (base, className) => (/(^|\s)!?w-/.test(className || '') ? base.replace('w-full ', '') : base);

export function Card({ title, subtitle, right, children, className, pad = true }) {
  return (
    <section className={cx('bg-white border border-slate-200 rounded-xl shadow-sm', className)}>
      {(title || right) && (
        <header className="flex flex-wrap items-start justify-between gap-3 px-5 pt-4 pb-3 border-b border-slate-100">
          <div className="min-w-0">
            <h3 className="text-[15px] font-semibold text-slate-900">{title}</h3>
            {subtitle && <p className="text-[13px] text-slate-500 mt-0.5">{subtitle}</p>}
          </div>
          {right && <div className="flex flex-wrap items-center gap-2 no-print">{right}</div>}
        </header>
      )}
      <div className={pad ? 'p-5' : ''}>{children}</div>
    </section>
  );
}

export function Btn({ icon: Icon, children, variant = 'secondary', size = 'md', className, ...p }) {
  const v = {
    primary: 'bg-indigo-600 text-white hover:bg-indigo-700 border-indigo-600',
    secondary: 'bg-white text-slate-700 hover:bg-slate-50 border-slate-200',
    ghost: 'bg-transparent text-slate-500 hover:text-slate-900 hover:bg-slate-100 border-transparent',
    danger: 'bg-white text-rose-600 hover:bg-rose-50 border-rose-200',
  }[variant];
  const s = size === 'sm' ? 'h-8 px-2.5 text-[13px] gap-1.5' : 'h-9 px-3 text-sm gap-2';
  return (
    <button type="button" className={cx('inline-flex items-center justify-center rounded-lg border font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-50 whitespace-nowrap', v, s, className)} {...p}>
      {Icon && <Icon size={size === 'sm' ? 14 : 16} strokeWidth={2} />}
      {children}
    </button>
  );
}

export const IconBtn = ({ icon: Icon, label, className, ...p }) => (
  <button type="button" aria-label={label} title={label} className={cx('no-print inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500', className)} {...p}>
    <Icon size={15} />
  </button>
);
// Mọi thao tác xóa đi qua ConfirmCtx: hỏi xác nhận, sau đó hiện thanh "Hoàn tác".
export const ConfirmCtx = createContext(null);
export const useAsk = () => { const ask = useContext(ConfirmCtx); return ask || ((what, fn) => fn()); };
export const DelBtn = ({ onClick, what, ...p }) => { const ask = useAsk(); return <IconBtn icon={Trash2} label="Xóa" onClick={() => ask(what || 'dòng này', onClick)} {...p} />; };
export const AddBtn = ({ children = 'Thêm dòng', ...p }) => <Btn icon={Plus} size="sm" {...p}>{children}</Btn>;

const inputCls = 'w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20';
export const cellCls = 'w-full rounded-md border border-transparent bg-transparent px-2 py-1.5 text-sm text-slate-900 hover:border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20';

export function TextInput({ value, onChange, cell, className, multiline, ...p }) {
  const C = multiline ? 'textarea' : 'input';
  return <C className={cx(W(cell ? cellCls : inputCls, className), multiline && 'resize-y min-h-[72px]', className)} value={value ?? ''} onChange={(e) => onChange(e.target.value)} {...p} />;
}

const fmtNum = (v, dec) => (Number.isFinite(v) ? v.toLocaleString('vi-VN', { maximumFractionDigits: dec }) : '');
const parseVN = (s) => {
  const t = String(s).trim().replace(/\./g, '').replace(',', '.').replace(/[^\d.\-]/g, '');
  const n = parseFloat(t);
  return Number.isFinite(n) ? n : 0;
};

// Money / number input with vi-VN thousands separators
export function NumInput({ value, onChange, cell, dec = 0, suffix, className, min, max, ...p }) {
  const [edit, setEdit] = useState(null);
  const shown = edit ?? fmtNum(num(value), dec);
  const clamp = (n) => Math.min(max ?? Infinity, Math.max(min ?? -Infinity, n));
  return (
    <div className={cx('relative', className)}>
      <input inputMode="decimal" className={cx(cell ? cellCls : inputCls, 'text-right tabular-nums', suffix && 'pr-8')} value={shown}
        onFocus={() => setEdit(fmtNum(num(value), dec))}
        onChange={(e) => { setEdit(e.target.value); onChange(clamp(parseVN(e.target.value))); }}
        onBlur={() => setEdit(null)} {...p} />
      {suffix && <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-slate-400">{suffix}</span>}
    </div>
  );
}

// Percent stored as fraction (0.28), shown as 28
export const PctInput = ({ value, onChange, dec = 2, ...p }) => (
  <NumInput value={num(value) * 100} dec={dec} suffix="%" onChange={(n) => onChange(n / 100)} {...p} />
);

export function SliderField({ label, hint, value, onChange, min, max, step, format, pctMode = true }) {
  const v = num(value);
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3 mb-1.5">
        <label className="text-[13px] font-medium text-slate-700">{label}</label>
        <span className="text-sm font-semibold tabular-nums text-indigo-700">{format ? format(v) : v}</span>
      </div>
      <div className="flex items-center gap-3">
        <input type="range" min={min} max={max} step={step} value={v} onChange={(e) => onChange(parseFloat(e.target.value))}
          className="flex-1 accent-indigo-600 h-2 cursor-pointer" aria-label={label} />
        <div className="w-24 shrink-0">
          {pctMode ? <PctInput value={v} onChange={(n) => onChange(Math.min(max, Math.max(min, n)))} dec={1} /> : <NumInput value={v} onChange={onChange} />}
        </div>
      </div>
      {hint && <p className="text-xs text-slate-500 mt-1">{hint}</p>}
    </div>
  );
}

export function Field({ label, children, hint }) {
  return (
    <label className="block">
      <span className="block text-[13px] font-medium text-slate-700 mb-1">{label}</span>
      {children}
      {hint && <span className="block text-xs text-slate-500 mt-1">{hint}</span>}
    </label>
  );
}

export function Select({ value, onChange, options, cell, className }) {
  return (
    <select className={cx(W(cell ? cellCls : inputCls, className), 'pr-7', className)} value={value} onChange={(e) => onChange(e.target.value)}>
      {options.map((o) => (typeof o === 'string' ? <option key={o} value={o}>{o}</option> : <option key={o.value} value={o.value}>{o.label}</option>))}
    </select>
  );
}

export function Modal({ open, title, children, onClose, footer, wide }) {
  useEffect(() => {
    if (!open) return undefined;
    const k = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center bg-slate-900/40 p-4 overflow-y-auto no-print" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" className={cx('w-full rounded-xl bg-white shadow-xl border border-slate-200', wide ? 'max-w-3xl' : 'max-w-md')}>
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <h2 className="text-base font-semibold text-slate-900">{title}</h2>
          <IconBtn icon={X} label="Đóng" onClick={onClose} className="hover:text-slate-900 hover:bg-slate-100" />
        </div>
        <div className="px-5 py-4 text-sm text-slate-700">{children}</div>
        {footer && <div className="flex flex-wrap justify-end gap-2 px-5 py-3 border-t border-slate-100 bg-slate-50 rounded-b-xl">{footer}</div>}
      </div>
    </div>
  );
}

export const Th = ({ children, className, ...p }) => <th className={cx('px-2 py-2 text-left text-xs font-semibold text-slate-500 bg-slate-50 border-b border-slate-200 whitespace-nowrap', className)} {...p}>{children}</th>;
export const Td = ({ children, className, ...p }) => <td className={cx('px-1 py-1 border-b border-slate-100 align-middle', className)} {...p}>{children}</td>;

export function Badge({ tone = 'slate', children }) {
  const t = { slate: 'bg-slate-100 text-slate-700', indigo: 'bg-indigo-50 text-indigo-700', emerald: 'bg-emerald-50 text-emerald-700', rose: 'bg-rose-50 text-rose-700', amber: 'bg-amber-50 text-amber-800' }[tone];
  return <span className={cx('inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium whitespace-nowrap', t)}>{children}</span>;
}

export function Progress({ value, tone = 'indigo' }) {
  const c = { indigo: 'bg-indigo-600', emerald: 'bg-emerald-500' }[tone];
  return (
    <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
      <div className={cx('h-full rounded-full transition-all', c)} style={{ width: `${Math.max(0, Math.min(100, value * 100))}%` }} />
    </div>
  );
}
