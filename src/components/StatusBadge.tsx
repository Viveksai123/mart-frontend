import { pretty } from "@/lib/format";
import { Badge, type BadgeColor } from "./ui";

const map: Record<string, BadgeColor> = {
  PENDING: "yellow", CONFIRMED: "blue", PACKED: "purple", OUT_FOR_DELIVERY: "blue", DELIVERED: "green",
  CANCELLED: "red", RETURNED: "gray", SUBMITTED: "yellow", PAID: "green", FAILED: "red", REFUNDED: "gray",
  REQUESTED: "yellow", APPROVED: "blue", REJECTED: "red", REVERSED: "gray", OPEN: "green", CLOSED: "gray",
  ORDERED: "blue", IN_PROGRESS: "blue", RESOLVED: "green", ASSIGNED: "yellow", PICKED: "blue", RECEIVED: "green",
};
const labels: Record<string, string> = { SUBMITTED: "Verifying payment", PENDING: "Pending" };

export function StatusBadge({ status, payment }: { status: string; payment?: boolean }) {
  const label = payment && status === "PENDING" ? "Not paid" : labels[status] ?? pretty(status);
  return <Badge color={map[status] ?? "gray"}>{label}</Badge>;
}
