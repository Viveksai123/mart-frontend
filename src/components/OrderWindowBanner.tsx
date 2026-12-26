"use client";
import { CalendarCheck, CalendarX } from "lucide-react";
import { useLang } from "@/lib/i18n";
import { DAY_EN, DAY_TE, daysLabel, fmtTime, orderWindow } from "@/lib/orderWindow";
import { useSettings } from "@/lib/settings";
import { cx } from "./ui";

/** Tells customers, in plain words, whether they can order today and when delivery happens */
export function OrderWindowBanner({ compact, className }: { compact?: boolean; className?: string }) {
  const s = useSettings();
  const { lang, L } = useLang();
  if (!s) return null;
  const w = orderWindow(s);
  if (!w.enforced) return null;
  const te = lang === "te";
  const dayName = (d: number | null) => (d === null ? "" : (te ? DAY_TE : DAY_EN)[d]);
  const daysTxt = daysLabel(w.days, te);
  const note = s.next_delivery_note;

  return (
    <div role="status" className={cx("flex items-start gap-3 rounded-xl border px-4 py-3 text-sm",
      w.open ? "border-brand-200 bg-brand-50/70 text-brand-900" : "border-amber-200 bg-amber-50 text-amber-900", className)}>
      {w.open ? <CalendarCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" /> : <CalendarX className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />}
      <div>
        <p className="font-medium">
          {w.open
            ? L(`Orders are open! Last time to order: ${dayName(w.closesDay)} ${fmtTime(w.cutoff)}`, `ఆర్డర్లు తెరిచి ఉన్నాయి! చివరి సమయం: ${dayName(w.closesDay)} ${fmtTime(w.cutoff)}`)
            : L(`Orders are closed now. They open again on ${dayName(w.nextOpenDay)}.`, `ప్రస్తుతం ఆర్డర్లు మూసి ఉన్నాయి. మళ్లీ ${dayName(w.nextOpenDay)} రోజు తెరుస్తాము.`)}
        </p>
        {!compact && (
          <p className="mt-0.5 opacity-80">
            {L(`We take orders every ${daysTxt}, then buy in bulk and deliver together.`, `ప్రతి వారం ${daysTxt} ఆర్డర్లు తీసుకుని, కలిపి కొని, డెలివరీ చేస్తాము.`)}
            {note ? ` ${note}` : ""}
          </p>
        )}
      </div>
    </div>
  );
}
