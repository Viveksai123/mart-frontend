/**
 * Weekly order window (business plan: Fri–Sun for the first months, admin-configurable).
 * Days are getDay() numbers (0 = Sun … 6 = Sat), evaluated in India Standard Time.
 * Orders are accepted all day on window days; the last day of a run closes at the cutoff time.
 * Keep in sync with mart-backend/src/common/order-window.ts.
 */
import type { Settings } from "./types";

const IST_OFFSET_MIN = 330;
export const DAY_EN = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export const DAY_TE = ["ఆది", "సోమ", "మంగళ", "బుధ", "గురు", "శుక్ర", "శని"];

export function parseDays(s?: string) {
  return [...new Set((s ?? "").split(",").map((d) => Number(d.trim())).filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))];
}

function ist(now: Date) {
  const d = new Date(now.getTime() + IST_OFFSET_MIN * 60_000);
  return { day: d.getUTCDay(), minutes: d.getUTCHours() * 60 + d.getUTCMinutes() };
}

const toMin = (t?: string) => {
  const [h, m] = (t || "23:59").split(":").map(Number);
  return h * 60 + m;
};

export interface WindowState {
  enforced: boolean;
  open: boolean;
  days: number[];
  cutoff: string;
  /** Day number when ordering opens next (when closed) */
  nextOpenDay: number | null;
  /** Day number the current window closes on (when open) */
  closesDay: number | null;
}

export function orderWindow(s: Settings | null, now = new Date()): WindowState {
  const days = parseDays(s?.order_days);
  const cutoff = s?.order_cutoff_time || "21:00";
  const enforced = s?.order_window_enforced === "true" && days.length > 0 && days.length < 7;
  const { day, minutes } = ist(now);
  const isLast = (d: number) => !days.includes((d + 1) % 7);

  let open = true;
  if (enforced) open = days.includes(day) && (!isLast(day) || minutes < toMin(cutoff));

  let closesDay: number | null = null;
  let nextOpenDay: number | null = null;
  if (open && enforced) {
    let d = day;
    for (let i = 0; i < 7 && !isLast(d); i++) d = (d + 1) % 7;
    closesDay = d;
  }
  if (!open) {
    for (let i = 1; i <= 7; i++) {
      const d = (day + i) % 7;
      // the start of a run: a window day whose previous day isn't a window day (or any window day if all runs are contiguous)
      if (days.includes(d) && !days.includes((d + 6) % 7)) { nextOpenDay = d; break; }
    }
    if (nextOpenDay === null) nextOpenDay = days.find((d) => d !== day) ?? days[0] ?? null;
  }
  return { enforced, open, days, cutoff, nextOpenDay, closesDay };
}

/** "Fri, Sat, Sun" style label in the window order (starting at the first day of a run) */
export function daysLabel(days: number[], te = false) {
  if (days.length === 0) return "";
  const start = days.find((d) => !days.includes((d + 6) % 7)) ?? days[0];
  const ordered: number[] = [];
  for (let i = 0; i < 7; i++) if (days.includes((start + i) % 7)) ordered.push((start + i) % 7);
  return ordered.map((d) => (te ? DAY_TE : DAY_EN)[d]).join(", ");
}

export function fmtTime(t: string) {
  const [h, m] = t.split(":").map(Number);
  const ampm = h >= 12 ? "PM" : "AM";
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${ampm}`;
}
