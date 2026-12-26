"use client";
import { useEffect, useState } from "react";
import { CheckCircle2, LocateFixed, MapPinOff, TriangleAlert } from "lucide-react";
import { GeoMap, type LL, type MapPoint, type MapZone } from "@/components/map";
import { api } from "@/lib/api";
import { useLang } from "@/lib/i18n";
import { Button, cx } from "./ui";

export interface PickupOption { id: string; name: string; nameTe?: string | null; type: "COLLECTION" | "SHOP"; address?: string | null; hours?: string | null; phone?: string | null; distanceMeters: number }
export interface ServiceCheck {
  status: "serviceable" | "not_serviceable" | "not_configured";
  reason?: "no_zones" | "outside_zones";
  zone: { id: string; name: string; nameTe?: string | null } | null;
  methods: ("DOORSTEP" | "COLLECTION" | "SHOP_PICKUP")[];
  collectionPoints: PickupOption[];
  shops: PickupOption[];
}

/** Mandatory delivery location: GPS or tap on the map, then a live serviceability check */
export function DeliveryLocation({ value, onChange, onCheck }: { value: LL | null; onChange: (p: LL) => void; onCheck: (c: ServiceCheck | null) => void }) {
  const { L, lang } = useLang();
  const [map, setMap] = useState<{ zones: MapZone[]; points: MapPoint[] }>({ zones: [], points: [] });
  const [check, setCheck] = useState<ServiceCheck | null>(null);
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState("");

  useEffect(() => {
    api<{ zones: { id: string; name: string; nameTe?: string | null; polygon: LL[]; color: string }[]; points: MapPoint[] }>("/zones/map")
      .then((m) => setMap({ zones: m.zones.map((z) => ({ id: z.id, name: lang === "te" && z.nameTe ? z.nameTe : z.name, polygon: z.polygon, color: z.color })), points: m.points }))
      .catch(() => {});
  }, [lang]);

  useEffect(() => {
    if (!value) return;
    let cancelled = false;
    api<ServiceCheck>(`/zones/check?lat=${value[0]}&lng=${value[1]}`)
      .then((c) => { if (!cancelled) { setCheck(c); onCheck(c); } })
      .catch(() => { if (!cancelled) { setCheck(null); onCheck(null); } });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value?.[0], value?.[1]]);

  const locate = () => {
    if (!navigator.geolocation) return setGeoError(L("Your phone/browser cannot share location. Tap your home on the map instead.", "మీ ఫోన్ లొకేషన్ ఇవ్వలేదు. మ్యాప్‌లో మీ ఇంటిని ట్యాప్ చేయండి."));
    setLocating(true);
    setGeoError("");
    navigator.geolocation.getCurrentPosition(
      (pos) => { setLocating(false); onChange([Math.round(pos.coords.latitude * 1e6) / 1e6, Math.round(pos.coords.longitude * 1e6) / 1e6]); },
      () => { setLocating(false); setGeoError(L("Location permission was denied. Tap your home on the map instead.", "లొకేషన్ అనుమతి ఇవ్వలేదు. మ్యాప్‌లో మీ ఇంటిని ట్యాప్ చేయండి.")); },
      { enableHighAccuracy: true, timeout: 15000 },
    );
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" variant="sun" onClick={locate} loading={locating}><LocateFixed className="h-4 w-4" /> {L("Use my current location", "నా ప్రస్తుత లొకేషన్")}</Button>
        <span className="text-xs text-gray-600">{L("or tap your home on the map. Drag the pin to adjust.", "లేదా మ్యాప్‌లో మీ ఇంటిని ట్యాప్ చేయండి. పిన్‌ను లాగి సరిచేయండి.")}</span>
      </div>
      {geoError && <p className="text-xs text-red-600">{geoError}</p>}
      <GeoMap height={300} zones={map.zones} points={map.points} pin={value} pinDraggable followPin onClick={onChange} onPinDrag={onChange} />
      {!value ? (
        <p className="flex items-center gap-2 rounded-xl bg-sun-100 px-3 py-2 text-sm text-[#6b4a12]"><TriangleAlert className="h-4 w-4" /> {L("Please set your delivery location – it is required to place the order.", "దయచేసి డెలివరీ లొకేషన్ సెట్ చేయండి – ఆర్డర్‌కు తప్పనిసరి.")}</p>
      ) : check && (
        <p className={cx("flex items-start gap-2 rounded-xl px-3 py-2 text-sm",
          check.status === "not_serviceable" ? "bg-red-50 text-red-700" : "bg-brand-50 text-brand-900")}>
          {check.status === "not_serviceable" ? <MapPinOff className="mt-0.5 h-4 w-4 shrink-0" /> : <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />}
          <span>
            {check.status === "not_serviceable"
              ? check.reason === "no_zones"
                ? L("Delivery areas are being set up. Please try again soon.", "డెలివరీ ప్రాంతాలు సిద్ధమవుతున్నాయి. త్వరలో మళ్లీ ప్రయత్నించండి.")
                : L("Sorry, we deliver only inside the coloured zones on the map. Move the pin if it's not exact, or ask us to add your area.", "క్షమించండి, మ్యాప్‌లోని రంగు జోన్లలో మాత్రమే డెలివరీ చేస్తాం. పిన్ సరిగా లేకపోతే కదపండి.")
              : check.zone
                ? L(`Great – you are in our ${check.zone.name} delivery zone.`, `బాగుంది – మీరు ${check.zone.nameTe || check.zone.name} డెలివరీ జోన్‌లో ఉన్నారు.`)
                : L("Location saved.", "లొకేషన్ సేవ్ అయింది.")}
            <span className="block font-mono text-[11px] opacity-70">{value[0].toFixed(5)}, {value[1].toFixed(5)}</span>
          </span>
        </p>
      )}
    </div>
  );
}
