"use client";
import { Bean, Leaf, Minus, Nut, Package, Plus, Wheat, Flame } from "lucide-react";
import { useCart } from "@/lib/cart";
import { discountPct, inr } from "@/lib/format";
import { useLang, useLocalName } from "@/lib/i18n";
import type { Product } from "@/lib/types";

const icons: Record<string, typeof Package> = { "rice-grains": Wheat, "dals-pulses": Bean, "flours-rava": Wheat, spices: Flame, essentials: Leaf, "nuts-seeds": Nut };

export function ProductCard({ p }: { p: Product }) {
  const { add, setQty, qtyOf, context } = useCart();
  const { t, lang } = useLang();
  const ln = useLocalName();
  const qty = qtyOf(p.id);
  const price = context.groupOrderId && p.groupPrice ? p.groupPrice : p.price;
  const off = discountPct(p.mrp, price);
  const out = p.stock <= 0;
  const Icon = icons[p.category?.slug ?? ""] ?? Package;

  return (
    <div className="group flex flex-col rounded-xl border border-gray-200 bg-white p-3 transition hover:border-gray-300 hover:shadow-[0_4px_12px_rgba(16,24,40,0.06)]">
      <div className="relative flex aspect-[4/3] items-center justify-center overflow-hidden rounded-lg bg-gray-50">
        {p.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={p.imageUrl} alt={p.name} className="h-full w-full object-cover transition group-hover:scale-[1.02]" />
        ) : (
          <Icon className="h-10 w-10 text-gray-300" strokeWidth={1.5} aria-hidden />
        )}
        {off > 0 && <span className="absolute left-2 top-2 rounded bg-brand-800 px-1.5 py-0.5 text-[11px] font-semibold text-white">{off}% off</span>}
      </div>
      <div className="mt-3 flex-1">
        <p className="line-clamp-2 text-sm font-medium leading-snug text-gray-900">{ln(p)}</p>
        <p className="mt-0.5 text-xs text-gray-500">{p.unit}{(lang === "te" ? p.name : p.nameTe) ? ` · ${lang === "te" ? p.name : p.nameTe}` : ""}</p>
      </div>
      <div className="mt-2 flex items-end justify-between gap-2">
        <div>
          <p className="text-base font-semibold tabular-nums text-gray-900">{inr(price)}</p>
          {off > 0 && <p className="text-xs text-gray-400 line-through">MRP {inr(p.mrp)}</p>}
        </div>
        {out ? (
          <span className="text-xs font-medium text-red-600">{t("outOfStock")}</span>
        ) : qty === 0 ? (
          <button onClick={() => add(p)} className="h-8 rounded-lg border border-brand-800 px-4 text-sm font-medium text-brand-800 transition-colors hover:bg-brand-800 hover:text-white">
            {t("add")}
          </button>
        ) : (
          <div className="flex h-8 items-center rounded-lg bg-brand-800 text-white">
            <button onClick={() => setQty(p.id, qty - 1)} className="px-2" aria-label={`Remove one ${p.name}`}><Minus className="h-4 w-4" /></button>
            <span className="min-w-6 text-center text-sm font-semibold tabular-nums" aria-live="polite">{qty}</span>
            <button onClick={() => setQty(p.id, qty + 1)} className="px-2" aria-label={`Add one more ${p.name}`} disabled={qty >= p.stock}><Plus className="h-4 w-4" /></button>
          </div>
        )}
      </div>
    </div>
  );
}
