import Link from "next/link";

/** Basket of rice, dal & oil – the business plan's brand motif */
export function LogoMark({ className = "h-10 w-10" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden>
      <rect width="48" height="48" rx="13" fill="#124d3a" />
      <rect x="13" y="9" width="7" height="17" rx="1.6" fill="#e9c98f" />
      <rect x="21.5" y="13" width="6" height="13" rx="1.4" fill="#d9a441" />
      <rect x="29" y="12" width="6" height="14" rx="1.6" fill="#de8f4a" />
      <rect x="30.5" y="9.5" width="3" height="3" rx=".6" fill="#de8f4a" />
      <rect x="9" y="25" width="30" height="3.2" rx="1.4" fill="#0d3a2b" />
      <path d="M10.5 28h27l-1.8 9.2A2.6 2.6 0 0 1 33.1 39.5H14.9a2.6 2.6 0 0 1-2.6-2.3L10.5 28Z" fill="#f5d99f" />
      <path d="M14 31.5h20M14.6 34.5h18.8" stroke="#c18c2c" strokeWidth="1" strokeLinecap="round" />
    </svg>
  );
}

export function Logo({ light }: { light?: boolean }) {
  return (
    <Link href="/" className="flex shrink-0 items-center gap-2" aria-label="Mana Family Mart home">
      <LogoMark />
      <span className="leading-none">
        <span className={`block text-[11px] font-bold uppercase tracking-[0.18em] ${light ? "text-sun-300" : "text-sun-500"}`}>Mana</span>
        <span className={`block text-lg font-extrabold tracking-tight ${light ? "text-white" : "text-brand-800"}`}>Family Mart</span>
      </span>
    </Link>
  );
}
