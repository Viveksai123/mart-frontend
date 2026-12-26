"use client";
import dynamic from "next/dynamic";

export type { GeoMapProps, LL, MapPoint, MapZone } from "./GeoMap";

/** Leaflet reads `window` on import, so the map renders only in the browser */
export const GeoMap = dynamic(() => import("./GeoMap"), {
  ssr: false,
  loading: () => <div className="flex h-[360px] items-center justify-center rounded-xl border border-brand-100 bg-brand-50 text-sm text-brand-800">Loading map…</div>,
});
