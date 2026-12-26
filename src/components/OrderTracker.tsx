"use client";
import { Check } from "lucide-react";
import { useLang } from "@/lib/i18n";
import type { OrderStatus } from "@/lib/types";
import { cx } from "./ui";

/** Plain-language order progress, following the plan's order-to-delivery workflow */
export function OrderTracker({ status }: { status: OrderStatus }) {
  const { L } = useLang();
  const steps: { key: OrderStatus; label: string; hint: string }[] = [
    { key: "PAYMENT_REVIEW", label: L("Payment sent", "చెల్లింపు పంపారు"), hint: L("Accounts is checking your UTR & screenshot", "మీ UTR, స్క్రీన్‌షాట్ తనిఖీ అవుతోంది") },
    { key: "CONFIRMED", label: L("Order confirmed", "ఆర్డర్ కన్ఫర్మ్"), hint: L("Payment approved · added to this week's bulk purchase", "చెల్లింపు ఆమోదం · ఈ వారం బల్క్ కొనుగోలులో") },
    { key: "PACKED", label: L("Quality-checked & packed", "నాణ్యత తనిఖీ, ప్యాకింగ్"), hint: L("Your items are packed", "మీ సరుకులు ప్యాక్ అయ్యాయి") },
    { key: "OUT_FOR_DELIVERY", label: L("On the way", "దారిలో ఉంది"), hint: L("Out for delivery / ready for pickup", "డెలివరీకి బయలుదేరింది / పికప్‌కు సిద్ధం") },
    { key: "DELIVERED", label: L("Delivered", "అందింది"), hint: L("Credits added", "క్రెడిట్లు జమ") },
  ];
  if (status === "CANCELLED" || status === "RETURNED")
    return <p className="rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">{status === "CANCELLED" ? L("This order was cancelled.", "ఈ ఆర్డర్ రద్దు అయింది.") : L("This order was returned.", "ఈ ఆర్డర్ రిటర్న్ అయింది.")}</p>;
  // old Cash-on-Delivery orders start at PENDING → show them on the first step
  const idx = status === "PENDING" ? 0 : steps.findIndex((s) => s.key === status);
  return (
    <div>
      <ol className="flex items-start" aria-label="Order progress">
        {steps.map((s, i) => (
          <li key={s.key} className="flex flex-1 flex-col items-center text-center" aria-current={i === idx ? "step" : undefined}>
            <div className="flex w-full items-center">
              <div className={cx("h-1 flex-1", i === 0 ? "invisible" : i <= idx ? "bg-brand-600" : "bg-gray-200")} />
              <div className={cx("flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 text-xs font-bold",
                i <= idx ? "border-brand-800 bg-brand-800 text-white" : "border-gray-300 bg-white text-gray-400")}>
                {i < idx || status === "DELIVERED" ? <Check className="h-4 w-4" /> : i + 1}
              </div>
              <div className={cx("h-1 flex-1", i === steps.length - 1 ? "invisible" : i < idx ? "bg-brand-600" : "bg-gray-200")} />
            </div>
            <span className={cx("mt-1.5 text-[11px] font-medium leading-tight sm:text-xs", i <= idx ? "text-brand-800" : "text-gray-400")}>{s.label}</span>
          </li>
        ))}
      </ol>
      {idx >= 0 && <p className="mt-3 rounded-xl bg-brand-50 px-3 py-2 text-center text-sm text-brand-900"><b>{L("Now:", "ప్రస్తుతం:")}</b> {steps[idx].hint}</p>}
    </div>
  );
}
