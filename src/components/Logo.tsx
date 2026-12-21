import Link from "next/link";

export function LogoMark({ className = "h-9 w-9" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden>
      <rect width="48" height="48" rx="14" fill="#16803c" />
      <path d="M11 19h26l-2.6 15.2A3 3 0 0 1 31.4 37H16.6a3 3 0 0 1-3-2.8L11 19Z" fill="#fff" />
      <path d="M17 19c0-4.4 3.1-8 7-8s7 3.6 7 8" fill="none" stroke="#facc15" strokeWidth="3" strokeLinecap="round" />
      <circle cx="19" cy="27" r="2.3" fill="#16803c" />
      <circle cx="29" cy="27" r="2.3" fill="#16803c" />
      <path d="M19 31.5c1.4 1.4 3 2 5 2s3.6-.6 5-2" fill="none" stroke="#facc15" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

export function Logo({ light }: { light?: boolean }) {
  return (
    <Link href="/" className="flex items-center gap-2" aria-label="FAMILY MART home">
      <LogoMark />
      <span className="leading-none">
        <span className={`block text-lg font-extrabold tracking-tight ${light ? "text-white" : "text-brand-800"}`}>
          FAMILY <span className="text-sun-500">MART</span>
        </span>
        <span className={`hidden text-[10px] font-medium sm:block ${light ? "text-brand-100" : "text-gray-500"}`}>One Market for every village</span>
      </span>
    </Link>
  );
}
