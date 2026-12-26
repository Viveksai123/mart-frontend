"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3, Boxes, ClipboardList, FileClock, IndianRupee, LifeBuoy, MapPinned, Package, Settings, Ticket, Truck, Users, UsersRound,
} from "lucide-react";
import { RequireAuth } from "@/components/RequireAuth";
import { cx } from "@/components/ui";
import { STAFF, useAuth } from "@/lib/auth";
import { pretty } from "@/lib/format";
import type { Role } from "@/lib/types";

const A = "SUPER_ADMIN", W = "WAREHOUSE_MANAGER", AC = "ACCOUNTS_MANAGER", D = "DISTRICT_MANAGER", M = "MANDAL_COORDINATOR", V = "VILLAGE_COORDINATOR";
export const NAV: { href: string; label: string; icon: typeof BarChart3; roles: Role[] }[] = [
  { href: "/admin", label: "Dashboard", icon: BarChart3, roles: [A, W, AC, D, M, V] },
  { href: "/admin/orders", label: "Orders & Payments", icon: ClipboardList, roles: [A, W, AC, D, M, V] },
  { href: "/admin/products", label: "Products", icon: Package, roles: [A, W] },
  { href: "/admin/inventory", label: "Warehouse", icon: Boxes, roles: [A, W] },
  { href: "/admin/deliveries", label: "Deliveries", icon: Truck, roles: [A, W] },
  { href: "/groups", label: "Group Orders", icon: UsersRound, roles: [A, D, M, V] },
  { href: "/admin/users", label: "Members", icon: Users, roles: [A, AC, D, M, V] },
  { href: "/admin/commissions", label: "Service fees & Payouts", icon: IndianRupee, roles: [A, AC] },
  { href: "/admin/support", label: "Returns & Complaints", icon: LifeBuoy, roles: [A, W, AC, D] },
  { href: "/admin/coupons", label: "Coupons", icon: Ticket, roles: [A, AC] },
  { href: "/admin/locations", label: "Districts & Villages", icon: MapPinned, roles: [A] },
  { href: "/admin/settings", label: "Settings", icon: Settings, roles: [A] },
  { href: "/admin/audit", label: "Audit Logs", icon: FileClock, roles: [A] },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const { user } = useAuth();
  const items = NAV.filter((n) => user && n.roles.includes(user.role));
  return (
    <RequireAuth roles={STAFF}>
      <div className="mx-auto flex max-w-[1400px] gap-6 px-4 py-6">
        <aside className="no-print hidden w-60 shrink-0 lg:block">
          <div className="sticky top-32 rounded-2xl border border-gray-200 bg-white p-3">
            <p className="px-3 pb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">{user && pretty(user.role)}</p>
            <nav className="space-y-0.5" aria-label="Admin">
              {items.map(({ href, label, icon: Icon }) => {
                const active = href === "/admin" ? path === "/admin" : path.startsWith(href);
                return (
                  <Link key={href} href={href} className={cx("flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium", active ? "bg-brand-600 text-white" : "text-gray-700 hover:bg-brand-50")}>
                    <Icon className="h-4 w-4" /> {label}
                  </Link>
                );
              })}
            </nav>
          </div>
        </aside>
        <div className="min-w-0 flex-1">
          <nav className="no-print -mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:hidden" aria-label="Admin">
            {items.map(({ href, label }) => {
              const active = href === "/admin" ? path === "/admin" : path.startsWith(href);
              return <Link key={href} href={href} className={cx("whitespace-nowrap rounded-full border px-3 py-1.5 text-sm font-medium", active ? "border-brand-600 bg-brand-600 text-white" : "border-gray-300 bg-white")}>{label}</Link>;
            })}
          </nav>
          {children}
        </div>
      </div>
    </RequireAuth>
  );
}
