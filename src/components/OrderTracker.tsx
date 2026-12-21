import { Check } from "lucide-react";
import type { OrderStatus } from "@/lib/types";
import { cx } from "./ui";

const steps: { key: OrderStatus; label: string }[] = [
  { key: "PENDING", label: "Placed" },
  { key: "CONFIRMED", label: "Confirmed" },
  { key: "PACKED", label: "Packed" },
  { key: "OUT_FOR_DELIVERY", label: "On the way" },
  { key: "DELIVERED", label: "Delivered" },
];

export function OrderTracker({ status }: { status: OrderStatus }) {
  if (status === "CANCELLED" || status === "RETURNED")
    return <p className="rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">This order was {status.toLowerCase()}.</p>;
  const idx = steps.findIndex((s) => s.key === status);
  return (
    <ol className="flex items-start" aria-label="Order progress">
      {steps.map((s, i) => (
        <li key={s.key} className="flex flex-1 flex-col items-center text-center" aria-current={i === idx ? "step" : undefined}>
          <div className="flex w-full items-center">
            <div className={cx("h-1 flex-1", i === 0 ? "invisible" : i <= idx ? "bg-brand-600" : "bg-gray-200")} />
            <div className={cx("flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 text-xs font-bold",
              i <= idx ? "border-brand-600 bg-brand-600 text-white" : "border-gray-300 bg-white text-gray-400")}>
              {i < idx || status === "DELIVERED" ? <Check className="h-4 w-4" /> : i + 1}
            </div>
            <div className={cx("h-1 flex-1", i === steps.length - 1 ? "invisible" : i < idx ? "bg-brand-600" : "bg-gray-200")} />
          </div>
          <span className={cx("mt-1.5 text-[11px] font-medium sm:text-xs", i <= idx ? "text-brand-800" : "text-gray-400")}>{s.label}</span>
        </li>
      ))}
    </ol>
  );
}
