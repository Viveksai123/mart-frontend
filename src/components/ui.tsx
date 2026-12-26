"use client";
import { createContext, useCallback, useContext, useState } from "react";
import { AlertCircle, CheckCircle2, ChevronLeft, ChevronRight, Loader2, X } from "lucide-react";

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");
export { cx };

type BtnVariant = "primary" | "secondary" | "outline" | "ghost" | "danger" | "sun";
const btnStyles: Record<BtnVariant, string> = {
  primary: "bg-brand-800 text-white hover:bg-brand-700 active:bg-brand-900",
  secondary: "bg-brand-50 text-brand-800 ring-1 ring-inset ring-brand-100 hover:bg-brand-100",
  outline: "border border-gray-300 bg-white text-gray-800 hover:bg-gray-50 hover:border-gray-400",
  ghost: "text-gray-700 hover:bg-gray-100",
  danger: "bg-red-600 text-white hover:bg-red-700",
  sun: "bg-sun-400 text-gray-900 hover:bg-[#cf9935]",
};

export function Button({
  variant = "primary", size = "md", loading, className, children, disabled, ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: BtnVariant; size?: "sm" | "md" | "lg"; loading?: boolean }) {
  return (
    <button
      {...rest}
      disabled={disabled || loading}
      className={cx(
        "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50",
        size === "sm" && "h-8 px-3 text-[13px]",
        size === "md" && "h-10 px-4 text-sm",
        size === "lg" && "h-11 px-5 text-[15px]",
        btnStyles[variant],
        className,
      )}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  );
}

export function Card({ className, children, ...rest }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div {...rest} className={cx("rounded-xl border border-gray-200 bg-white p-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)] sm:p-5", className)}>
      {children}
    </div>
  );
}

const badgeColors = {
  green: "bg-brand-50 text-brand-700 ring-brand-200",
  yellow: "bg-amber-50 text-amber-800 ring-amber-200",
  red: "bg-red-50 text-red-700 ring-red-200",
  blue: "bg-sky-50 text-sky-700 ring-sky-200",
  gray: "bg-gray-50 text-gray-700 ring-gray-200",
  purple: "bg-violet-50 text-violet-700 ring-violet-200",
};
export type BadgeColor = keyof typeof badgeColors;
export function Badge({ color = "gray", children, className }: { color?: BadgeColor; children: React.ReactNode; className?: string }) {
  return <span className={cx("inline-flex items-center gap-1 whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-inset", badgeColors[color], className)}>{children}</span>;
}

export function Field({ label, hint, error, children }: { label: string; hint?: string; error?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[13px] font-medium text-gray-700">{label}</span>
      {children}
      {hint && !error && <span className="mt-1 block text-xs text-gray-500">{hint}</span>}
      {error && <span className="mt-1 block text-xs text-red-600">{error}</span>}
    </label>
  );
}

const inputCls = "w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 shadow-[0_1px_2px_rgba(16,24,40,0.04)] outline-none transition placeholder:text-gray-400 focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10 disabled:bg-gray-50";
export const Input = (p: React.ComponentProps<"input">) => <input {...p} className={cx(inputCls, p.className)} />;
export const Textarea = (p: React.TextareaHTMLAttributes<HTMLTextAreaElement>) => <textarea rows={3} {...p} className={cx(inputCls, p.className)} />;
export const Select = (p: React.SelectHTMLAttributes<HTMLSelectElement>) => <select {...p} className={cx(inputCls, p.className)} />;

export function Spinner({ label = "Loading…" }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-2 py-16 text-gray-500" role="status">
      <Loader2 className="h-5 w-5 animate-spin text-brand-600" /> {label}
    </div>
  );
}

export function Empty({ icon, title, children }: { icon?: React.ReactNode; title: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-gray-300 bg-white px-6 py-14 text-center">
      {icon && <div className="rounded-full bg-gray-100 p-3 text-gray-500">{icon}</div>}
      <p className="font-medium text-gray-900">{title}</p>
      {children}
    </div>
  );
}

export function PageHeader({ title, sub, actions }: { title: string; sub?: string; actions?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3 border-b border-gray-200 pb-4">
      <div className="max-w-3xl">
        <h1 className="text-xl font-semibold tracking-tight text-gray-900 sm:text-2xl">{title}</h1>
        {sub && <p className="mt-1 text-sm text-gray-500">{sub}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode; wide?: boolean }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-gray-900/50 p-0 sm:items-center sm:p-4" onClick={onClose} role="dialog" aria-modal="true" aria-label={title}>
      <div
        onClick={(e) => e.stopPropagation()}
        className={cx("max-h-[92vh] w-full overflow-y-auto rounded-t-xl bg-white shadow-2xl sm:rounded-xl", wide ? "sm:max-w-3xl" : "sm:max-w-lg")}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-gray-200 bg-white px-5 py-3.5">
          <h2 className="text-base font-semibold text-gray-900">{title}</h2>
          <button onClick={onClose} className="rounded-md p-1.5 text-gray-500 hover:bg-gray-100 hover:text-gray-700" aria-label="Close"><X className="h-4 w-4" /></button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

export function StatCard({ label, value, icon, tone = "green", sub }: { label: string; value: React.ReactNode; icon?: React.ReactNode; tone?: "green" | "yellow" | "red" | "blue"; sub?: string }) {
  const tones = { green: "text-brand-600", yellow: "text-amber-600", red: "text-red-600", blue: "text-sky-600" };
  return (
    <Card>
      <div className="flex items-center justify-between gap-2">
        <p className="text-[13px] font-medium text-gray-500">{label}</p>
        {icon && <div className={cx("[&>svg]:h-4 [&>svg]:w-4", tones[tone])}>{icon}</div>}
      </div>
      <p className="mt-2 truncate text-2xl font-semibold tabular-nums tracking-tight text-gray-900">{value}</p>
      {sub && <p className="mt-0.5 text-xs text-gray-500">{sub}</p>}
    </Card>
  );
}

export function Table({ head, children, empty }: { head: React.ReactNode[]; children: React.ReactNode; empty?: boolean }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-gray-200 bg-gray-50/80 text-xs text-gray-500">
          <tr>{head.map((h, i) => <th key={i} className="whitespace-nowrap px-4 py-2.5 font-medium">{h}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-gray-100 [&>tr:hover]:bg-gray-50/60">{children}</tbody>
      </table>
      {empty && <p className="py-10 text-center text-sm text-gray-500">Nothing here yet.</p>}
    </div>
  );
}
export const Td = ({ children, className }: { children?: React.ReactNode; className?: string }) => <td className={cx("px-4 py-3 align-top", className)}>{children}</td>;

/* ───── Pagination ───── */
function pageList(page: number, pages: number): (number | "…")[] {
  if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1);
  const out: (number | "…")[] = [1];
  const from = Math.max(2, page - 1), to = Math.min(pages - 1, page + 1);
  if (from > 2) out.push("…");
  for (let i = from; i <= to; i++) out.push(i);
  if (to < pages - 1) out.push("…");
  out.push(pages);
  return out;
}

export function Pagination({ page, pages, total, pageSize, onPage, onPageSize, loading, sizes = [10, 25, 50, 100], className }: {
  page: number; pages: number; total: number; pageSize: number; onPage: (p: number) => void; onPageSize?: (n: number) => void; loading?: boolean; sizes?: number[]; className?: string;
}) {
  if (total === 0) return null;
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);
  const btn = "inline-flex h-8 min-w-8 items-center justify-center rounded-md border px-2 text-[13px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40";
  return (
    <nav className={cx("mt-3 flex flex-wrap items-center justify-between gap-3 text-[13px] text-gray-600", className)} aria-label="Pagination">
      <div className="flex items-center gap-3">
        <span className="tabular-nums">
          Showing <b className="font-medium text-gray-900">{from.toLocaleString("en-IN")}–{to.toLocaleString("en-IN")}</b> of <b className="font-medium text-gray-900">{total.toLocaleString("en-IN")}</b>
        </span>
        {loading && <Loader2 className="h-3.5 w-3.5 animate-spin text-gray-400" aria-label="Loading" />}
        {onPageSize && (
          <label className="flex items-center gap-1.5">
            <span className="hidden sm:inline">Rows</span>
            <select value={pageSize} onChange={(e) => onPageSize(Number(e.target.value))} className="h-8 rounded-md border border-gray-300 bg-white px-1.5 text-[13px] outline-none focus:border-brand-500" aria-label="Rows per page">
              {sizes.map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </label>
        )}
      </div>
      {pages > 1 && (
        <div className="flex items-center gap-1">
          <button className={cx(btn, "border-gray-300 bg-white hover:bg-gray-50")} onClick={() => onPage(page - 1)} disabled={page <= 1 || loading} aria-label="Previous page"><ChevronLeft className="h-4 w-4" /></button>
          {pageList(page, pages).map((p, i) => p === "…" ? (
            <span key={`e${i}`} className="px-1 text-gray-400">…</span>
          ) : (
            <button key={p} onClick={() => onPage(p)} disabled={loading} aria-current={p === page ? "page" : undefined}
              className={cx(btn, "tabular-nums", p === page ? "border-brand-800 bg-brand-800 text-white" : "border-gray-300 bg-white hover:bg-gray-50")}>{p}</button>
          ))}
          <button className={cx(btn, "border-gray-300 bg-white hover:bg-gray-50")} onClick={() => onPage(page + 1)} disabled={page >= pages || loading} aria-label="Next page"><ChevronRight className="h-4 w-4" /></button>
        </div>
      )}
    </nav>
  );
}

/** Search input with icon, used above admin tables */
export function SearchBox({ value, onChange, placeholder, className }: { value: string; onChange: (v: string) => void; placeholder?: string; className?: string }) {
  return (
    <div className={cx("relative min-w-56 flex-1", className)}>
      <svg className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
      <input type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder || "Search"} className={cx(inputCls, "pl-9")} />
    </div>
  );
}

/* ───── Toasts ───── */
type Toast = { id: number; msg: string; type: "success" | "error" };
const ToastCtx = createContext<(msg: string, type?: Toast["type"]) => void>(() => {});
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const push = useCallback((msg: string, type: Toast["type"] = "success") => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, msg, type }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4000);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-20 z-[60] flex flex-col items-center gap-2 px-4 sm:bottom-6" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={cx("pointer-events-auto flex max-w-md items-start gap-2.5 rounded-lg px-4 py-3 text-sm text-white shadow-lg", t.type === "success" ? "bg-gray-900" : "bg-red-600")}>
            {t.type === "success" ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-300" /> : <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />}
            <span>{t.msg}</span>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}
export const useToast = () => useContext(ToastCtx);
