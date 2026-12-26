import Link from "next/link";

/** Monogram: a simple basket outline inside the brand square */
export function LogoMark({ className = "h-9 w-9" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden>
      <rect width="40" height="40" rx="9" fill="#124d3a" />
      <path d="M11 17h18l-2 11.2a2 2 0 0 1-2 1.8H15a2 2 0 0 1-2-1.8L11 17Z" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M15.5 17l3-6.5M24.5 17l-3-6.5" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M17 21.5v4M23 21.5v4" stroke="#d9a441" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

export function Logo({ light }: { light?: boolean }) {
  return (
    <Link href="/" className="flex shrink-0 items-center gap-2.5" aria-label="Mana Family Mart home">
      <LogoMark />
      <span className="leading-tight">
        <span className={`block text-[15px] font-semibold tracking-tight ${light ? "text-white" : "text-gray-900"}`}>Mana Family Mart</span>
        <span className={`block text-[11px] font-medium ${light ? "text-brand-200" : "text-gray-500"}`}>Community grocery</span>
      </span>
    </Link>
  );
}
