"use client";
import { useEffect, useState } from "react";
import { fetchBlobUrl } from "@/lib/api";
import { Spinner } from "./ui";

/** Private payment screenshot, loaded with the login token (never a public URL) */
export function ProofImage({ orderId, className }: { orderId: string; className?: string }) {
  const [src, setSrc] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let url: string | null = null;
    let alive = true;
    fetchBlobUrl(`/orders/${orderId}/payment-proof`)
      .then((u) => { url = u; if (alive) setSrc(u); else URL.revokeObjectURL(u); })
      .catch((e) => alive && setError((e as Error).message));
    return () => { alive = false; if (url) URL.revokeObjectURL(url); };
  }, [orderId]);
  if (error) return <p className="text-sm text-red-600">{error}</p>;
  if (!src) return <Spinner />;
  return (
    <a href={src} target="_blank" rel="noopener noreferrer" title="Open full size">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="Payment screenshot" className={className ?? "max-h-[70vh] w-full rounded-lg border border-gray-200 object-contain"} />
    </a>
  );
}
