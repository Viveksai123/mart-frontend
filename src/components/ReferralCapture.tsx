"use client";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { storeRef } from "@/lib/deeplink";

/** Remembers ?ref=CODE from any deep link, then tidies the address bar */
export function ReferralCapture() {
  const path = usePathname();
  useEffect(() => {
    const url = new URL(window.location.href);
    const ref = url.searchParams.get("ref");
    if (!ref) return;
    storeRef(ref);
    url.searchParams.delete("ref");
    window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
  }, [path]);
  return null;
}
