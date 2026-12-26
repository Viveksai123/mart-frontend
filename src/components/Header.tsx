"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { ChevronDown, HeartHandshake, Home, LayoutDashboard, LogOut, Mail, Package, Phone, Search, ShoppingCart, Truck, User, Users, Wallet } from "lucide-react";
import { homeFor, STAFF, useAuth } from "@/lib/auth";
import { useCart } from "@/lib/cart";
import { useLang } from "@/lib/i18n";
import { useSettings } from "@/lib/settings";
import { pretty } from "@/lib/format";
import { Logo } from "./Logo";
import { cx } from "./ui";

export function LangToggle() {
  const { lang, setLang } = useLang();
  return (
    <div className="flex rounded-lg border border-gray-200 bg-gray-50 p-0.5 text-xs font-medium" role="group" aria-label="Language">
      {(["en", "te"] as const).map((l) => (
        <button key={l} onClick={() => setLang(l)} aria-pressed={lang === l}
          className={cx("rounded-md px-2.5 py-1 transition-colors", lang === l ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-700")}>
          {l === "en" ? "EN" : "తె"}
        </button>
      ))}
    </div>
  );
}

export function Header() {
  const { user, logout } = useAuth();
  const { count } = useCart();
  const { t } = useLang();
  const router = useRouter();
  const [q, setQ] = useState("");
  const [menu, setMenu] = useState(false);
  const isStaff = user && STAFF.includes(user.role);

  const search = (e: React.FormEvent) => {
    e.preventDefault();
    router.push(`/products?q=${encodeURIComponent(q)}`);
  };

  return (
    <header className="no-print sticky top-0 z-40 border-b border-gray-200 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4">
        <Logo />
        <form onSubmit={search} className="relative mx-2 hidden flex-1 md:block" role="search">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("search")} aria-label="Search products"
            className="h-10 w-full max-w-xl rounded-lg border border-gray-200 bg-gray-50 pl-9 pr-4 text-sm outline-none transition placeholder:text-gray-400 focus:border-brand-500 focus:bg-white focus:ring-4 focus:ring-brand-500/10" />
        </form>
        <nav className="ml-auto flex items-center gap-1">
          <div className="hidden sm:block"><LangToggle /></div>
          <NavLink href={user ? "/community" : "/login?next=/community"} className="hidden md:flex">{t("community")}</NavLink>
          <NavLink href="/groups" className="hidden lg:flex">{t("groups")}</NavLink>
          {user && <NavLink href="/orders" className="hidden lg:flex">{t("myOrders")}</NavLink>}
          <Link href="/cart" className="relative ml-1 rounded-lg p-2 text-gray-700 hover:bg-gray-100" aria-label={`${t("cart")}, ${count} items`}>
            <ShoppingCart className="h-5 w-5" />
            {count > 0 && <span className="absolute -right-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-brand-800 px-1 text-[10px] font-semibold text-white">{count}</span>}
          </Link>
          {user ? (
            <div className="relative">
              <button onClick={() => setMenu((m) => !m)} className="flex items-center gap-2 rounded-lg p-1 pr-2 hover:bg-gray-100" aria-expanded={menu} aria-haspopup="menu">
                {user.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={user.avatarUrl} alt="" className="h-8 w-8 rounded-full" referrerPolicy="no-referrer" />
                ) : (
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-100 text-sm font-semibold text-brand-800">{user.name[0]}</span>
                )}
                <span className="hidden max-w-24 truncate text-sm font-medium text-gray-700 sm:block">{user.name.split(" ")[0]}</span>
                <ChevronDown className="hidden h-4 w-4 text-gray-400 sm:block" />
              </button>
              {menu && (
                <div className="absolute right-0 mt-2 w-60 rounded-xl border border-gray-200 bg-white p-1.5 shadow-lg" role="menu" onClick={() => setMenu(false)}>
                  <div className="mb-1 border-b border-gray-100 px-3 pb-2.5 pt-1.5">
                    <p className="truncate text-sm font-medium text-gray-900">{user.name}</p>
                    <p className="truncate text-xs text-gray-500">{user.email} · {pretty(user.role)}</p>
                  </div>
                  {homeFor(user.role) !== "/" && (
                    <MenuLink href={homeFor(user.role)} icon={<LayoutDashboard className="h-4 w-4" />}>{t("dashboard")}</MenuLink>
                  )}
                  {(isStaff || user.role === "SALES_ASSOCIATE") && user.role !== "SALES_ASSOCIATE" && (
                    <MenuLink href="/associate" icon={<Wallet className="h-4 w-4" />}>Sales & Earnings</MenuLink>
                  )}
                  <MenuLink href="/community" icon={<HeartHandshake className="h-4 w-4" />}>{t("community")}</MenuLink>
                  <MenuLink href="/account" icon={<User className="h-4 w-4" />}>{t("account")}</MenuLink>
                  <MenuLink href="/orders" icon={<Package className="h-4 w-4" />}>{t("myOrders")}</MenuLink>
                  <MenuLink href="/groups" icon={<Users className="h-4 w-4" />}>{t("groups")}</MenuLink>
                  <button onClick={logout} className="mt-1 flex w-full items-center gap-2 rounded-md border-t border-gray-100 px-3 py-2 text-sm text-red-600 hover:bg-red-50" role="menuitem">
                    <LogOut className="h-4 w-4" /> {t("logout")}
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link href="/login" className="ml-1 inline-flex h-9 items-center rounded-lg bg-brand-800 px-4 text-sm font-medium text-white hover:bg-brand-700">{t("login")}</Link>
          )}
        </nav>
      </div>
      <form onSubmit={search} className="px-4 pb-3 md:hidden" role="search">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("search")} aria-label="Search products"
            className="h-10 w-full rounded-lg border border-gray-200 bg-gray-50 pl-9 pr-4 text-sm outline-none focus:border-brand-500 focus:bg-white" />
        </div>
      </form>
    </header>
  );
}

function MenuLink({ href, icon, children }: { href: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <Link href={href} className="flex items-center gap-2.5 rounded-md px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 [&>svg]:text-gray-400" role="menuitem">
      {icon} {children}
    </Link>
  );
}

function NavLink({ href, className, children }: { href: string; className?: string; children: React.ReactNode }) {
  const path = usePathname();
  const active = path.startsWith(href.split("?")[0]) && href !== "/" && !href.startsWith("/login");
  return (
    <Link href={href} className={cx("h-9 items-center rounded-lg px-3 text-sm font-medium transition-colors", active ? "bg-gray-100 text-gray-900" : "text-gray-600 hover:bg-gray-50 hover:text-gray-900", className)}>
      {children}
    </Link>
  );
}

/** Mobile bottom navigation */
export function BottomNav() {
  const path = usePathname();
  const { user } = useAuth();
  const { count } = useCart();
  const { t } = useLang();
  if (path.startsWith("/admin")) return null;
  const items = [
    { href: "/", label: t("home"), icon: Home },
    { href: "/products", label: t("shop"), icon: Search },
    { href: user ? "/community" : "/login?next=/community", label: t("community"), icon: HeartHandshake },
    { href: "/cart", label: t("cart"), icon: ShoppingCart, badge: count },
    user?.role === "DELIVERY_PARTNER"
      ? { href: "/delivery", label: "Deliveries", icon: Truck }
      : { href: user ? "/orders" : "/login", label: user ? t("myOrders") : t("login"), icon: user ? Package : User },
  ];
  return (
    <nav className="no-print fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-gray-200 bg-white md:hidden" aria-label="Main">
      {items.map(({ href, label, icon: Icon, badge }) => {
        const active = href === "/" ? path === "/" : path.startsWith(href.split("?")[0]) && !href.startsWith("/login");
        return (
          <Link key={href} href={href} className={cx("relative flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium", active ? "text-brand-700" : "text-gray-500")}>
            <Icon className="h-5 w-5" />
            <span className="max-w-full truncate px-1">{label}</span>
            {!!badge && <span className="absolute right-1/4 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand-800 px-1 text-[10px] font-semibold text-white">{badge}</span>}
          </Link>
        );
      })}
    </nav>
  );
}

export function Footer() {
  const { t, L } = useLang();
  const s = useSettings();
  return (
    <footer className="no-print mt-20 border-t border-gray-200 bg-white pb-24 pt-12 text-gray-600 md:pb-10">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <Logo />
          <p className="mt-4 text-sm font-medium text-gray-900">{t("tagline")}</p>
          <p className="mt-1 text-sm text-gray-500">{L("Community grocery buying for villages and towns.", "గ్రామాలు, పట్టణాల కోసం సమూహ కిరాణా కొనుగోలు.")}</p>
        </div>
        <div className="text-sm">
          <p className="mb-3 text-[13px] font-semibold text-gray-900">{t("shop")}</p>
          <ul className="space-y-2">
            <li><Link href="/products" className="hover:text-gray-900">{t("allProducts")}</Link></li>
            <li><Link href="/community" className="hover:text-gray-900">{t("community")}</Link></li>
            <li><Link href="/groups" className="hover:text-gray-900">{t("groups")}</Link></li>
            <li><Link href="/orders" className="hover:text-gray-900">{t("myOrders")}</Link></li>
          </ul>
        </div>
        <div className="text-sm">
          <p className="mb-3 text-[13px] font-semibold text-gray-900">{L("Help", "సహాయం")}</p>
          <ul className="space-y-2">
            <li><Link href="/account#support" className="hover:text-gray-900">{L("Complaints, returns & refunds", "ఫిర్యాదులు, రిటర్న్‌లు, రీఫండ్‌లు")}</Link></li>
            <li>{L("Payment: UPI (verified by our team)", "చెల్లింపు: UPI (మా బృందం ధృవీకరిస్తుంది)")}{s?.cod_enabled === "true" ? L(" or cash on delivery", " లేదా డెలివరీ సమయంలో నగదు") : ""}</li>
            <li>{L("Delivery: doorstep, collection point or shop pickup", "డెలివరీ: ఇంటికి, కలెక్షన్ సెంటర్ లేదా షాప్ పికప్")}</li>
          </ul>
        </div>
        <div className="text-sm">
          <p className="mb-3 text-[13px] font-semibold text-gray-900">{L("Seller details", "విక్రేత వివరాలు")}</p>
          <ul className="space-y-2 text-gray-500">
            <li>{s?.seller_name || "Mana Family Mart"}</li>
            {s?.store_address && <li>{s.store_address}</li>}
            {s?.support_phone && <li className="flex items-center gap-2"><Phone className="h-3.5 w-3.5" /><a href={`tel:${s.support_phone}`} className="hover:text-gray-900">{s.support_phone}</a></li>}
            {s?.support_email && <li className="flex items-center gap-2"><Mail className="h-3.5 w-3.5" /><a href={`mailto:${s.support_email}`} className="hover:text-gray-900">{s.support_email}</a></li>}
            {s?.fssai_number && <li>FSSAI: {s.fssai_number}</li>}
          </ul>
        </div>
      </div>
      <div className="mx-auto mt-10 flex max-w-7xl flex-wrap justify-between gap-2 border-t border-gray-100 px-4 pt-6 text-xs text-gray-400">
        <p>© {new Date().getFullYear()} Mana Family Mart. All rights reserved.</p>
        <p>UPI payments verified by our team · Prices include applicable taxes</p>
      </div>
    </footer>
  );
}
