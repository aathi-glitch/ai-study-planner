import { useEffect, useRef } from "react";
import { useI18n } from "../i18n";

export function PageHeader({ title, children }) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-2xl font-bold text-navy">{title}</h1>
      {children}
    </div>
  );
}

export function Field({ label, children }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      {children}
    </label>
  );
}

export function ErrorMsg({ error }) {
  return error ? <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p> : null;
}

export function Empty({ children }) {
  return <p className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">{children}</p>;
}

export function StatusSelect({ value, onChange }) {
  const { t } = useI18n();
  const tone = { pending: "bg-slate-100 text-slate-700", in_progress: "bg-amber-100 text-amber-800", completed: "bg-emerald-100 text-emerald-800" }[value];
  return (
    <select aria-label="Status" value={value} onChange={(e) => onChange(e.target.value)}
      className={`rounded-full border-0 px-3 py-1 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-brand/40 ${tone}`}>
      {["pending", "in_progress", "completed"].map((s) => <option key={s} value={s}>{t(s)}</option>)}
    </select>
  );
}

export function ProgressBar({ percent }) {
  return (
    <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
      <div className="h-full rounded-full bg-teal transition-all" style={{ width: `${percent}%` }} />
    </div>
  );
}

export function Modal({ title, onClose, children }) {
  const { t } = useI18n();
  const ref = useRef(null);
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    ref.current?.querySelector("input, select, textarea")?.focus();
    return () => document.removeEventListener("keydown", onKey);
  }, []);
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-navy/50 p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} role="dialog" aria-modal="true" aria-label={title} className="mt-12 w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-navy">{title}</h2>
          <button className="btn-ghost" onClick={onClose} aria-label={t("cancel")}>✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function FormButtons({ onCancel }) {
  const { t } = useI18n();
  return (
    <div className="mt-5 flex justify-end gap-2">
      <button type="button" className="btn-ghost" onClick={onCancel}>{t("cancel")}</button>
      <button className="btn">{t("save")}</button>
    </div>
  );
}
