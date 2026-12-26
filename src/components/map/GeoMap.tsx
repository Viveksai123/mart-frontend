"use client";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect, useMemo, useRef } from "react";
import { Circle, CircleMarker, MapContainer, Marker, Polygon, Polyline, TileLayer, Tooltip, useMap, useMapEvents } from "react-leaflet";

export type LL = [number, number];
export interface MapZone { id: string; name: string; polygon: LL[]; color?: string; active?: boolean; selected?: boolean }
export interface MapPoint { id: string; name: string; type: "COLLECTION" | "SHOP" | "WAREHOUSE"; latitude: number; longitude: number; radiusMeters?: number; selected?: boolean }

export interface GeoMapProps {
  zones?: MapZone[];
  points?: MapPoint[];
  /** Polygon being drawn / edited (admin) – vertices are draggable */
  draft?: LL[] | null;
  /** A single pin: customer location, or a pickup point being placed */
  pin?: LL | null;
  pinDraggable?: boolean;
  showRadius?: boolean;
  onClick?: (p: LL) => void;
  onDraftDrag?: (index: number, p: LL) => void;
  onPinDrag?: (p: LL) => void;
  onZoneClick?: (id: string) => void;
  onPointClick?: (id: string) => void;
  /** Re-centre on the pin when it changes (e.g. after "use my location") */
  followPin?: boolean;
  height?: number | string;
}

// Telangana / Hyderabad as the default view
const DEFAULT_CENTER: LL = [17.385, 78.4867];

const vertexIcon = L.divIcon({ className: "", html: '<div style="width:14px;height:14px;border-radius:50%;background:#fff;border:3px solid #124d3a;box-shadow:0 1px 3px rgba(0,0,0,.4)"></div>', iconSize: [14, 14], iconAnchor: [7, 7] });
const pinIcon = L.divIcon({
  className: "",
  html: '<svg width="34" height="44" viewBox="0 0 34 44"><path d="M17 0C7.6 0 0 7.6 0 17c0 12.7 17 27 17 27s17-14.3 17-27C34 7.6 26.4 0 17 0z" fill="#de8f4a" stroke="#fff" stroke-width="2"/><circle cx="17" cy="17" r="6.5" fill="#fff"/></svg>',
  iconSize: [34, 44],
  iconAnchor: [17, 44],
});

function ClickHandler({ onClick }: { onClick?: (p: LL) => void }) {
  useMapEvents({ click: (e) => onClick?.([e.latlng.lat, e.latlng.lng]) });
  return null;
}

function FitOnce({ zones, points, pin }: { zones: MapZone[]; points: MapPoint[]; pin?: LL | null }) {
  const map = useMap();
  const done = useRef(false);
  useEffect(() => {
    if (done.current) return;
    const all: LL[] = [...zones.flatMap((z) => z.polygon), ...points.map((p) => [p.latitude, p.longitude] as LL), ...(pin ? [pin] : [])];
    if (all.length === 0) return;
    done.current = true;
    if (all.length === 1) map.setView(all[0], 15);
    else map.fitBounds(L.latLngBounds(all.map(([a, b]) => L.latLng(a, b))), { padding: [24, 24], maxZoom: 15 });
  }, [zones, points, pin, map]);
  return null;
}

function Follow({ pin }: { pin?: LL | null }) {
  const map = useMap();
  useEffect(() => {
    if (pin) map.flyTo(pin, Math.max(map.getZoom(), 15), { duration: 0.6 });
  }, [pin, map]);
  return null;
}

export default function GeoMap({
  zones = [], points = [], draft, pin, pinDraggable, showRadius, onClick, onDraftDrag, onPinDrag, onZoneClick, onPointClick, followPin, height = 360,
}: GeoMapProps) {
  const draftHandlers = useMemo(() => (draft ?? []).map((_, i) => ({
    dragend: (e: L.LeafletEvent) => {
      const ll = (e.target as L.Marker).getLatLng();
      onDraftDrag?.(i, [ll.lat, ll.lng]);
    },
  })), [draft, onDraftDrag]);

  return (
    <div style={{ height }} className="overflow-hidden rounded-xl border border-brand-100">
      <MapContainer center={DEFAULT_CENTER} zoom={9} scrollWheelZoom style={{ height: "100%", width: "100%" }}>
        <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        <ClickHandler onClick={onClick} />
        <FitOnce zones={zones} points={points} pin={pin} />
        {followPin && <Follow pin={pin} />}

        {zones.map((z) => (
          <Polygon key={z.id} positions={z.polygon}
            pathOptions={{ color: z.color || "#2e7d57", weight: z.selected ? 4 : 2, fillOpacity: z.active === false ? 0.05 : z.selected ? 0.3 : 0.15, dashArray: z.active === false ? "6 6" : undefined }}
            eventHandlers={onZoneClick ? { click: (e) => { L.DomEvent.stopPropagation(e); onZoneClick(z.id); } } : undefined}>
            <Tooltip sticky>{z.name}{z.active === false ? " (inactive)" : ""}</Tooltip>
          </Polygon>
        ))}

        {points.map((p) => (
          <CircleMarker key={p.id} center={[p.latitude, p.longitude]} radius={p.type === "WAREHOUSE" ? 11 : p.selected ? 10 : 8}
            pathOptions={{ color: p.type === "WAREHOUSE" ? "#124d3a" : "#fff", weight: p.type === "WAREHOUSE" ? 4 : 2, fillColor: p.type === "WAREHOUSE" ? "#de8f4a" : p.type === "SHOP" ? "#d9a441" : "#124d3a", fillOpacity: 1 }}
            eventHandlers={onPointClick ? { click: (e) => { L.DomEvent.stopPropagation(e); onPointClick(p.id); } } : undefined}>
            <Tooltip>{p.type === "WAREHOUSE" ? "Warehouse · " : p.type === "SHOP" ? "Shop · " : "Collection · "}{p.name}</Tooltip>
          </CircleMarker>
        ))}
        {showRadius && points.map((p) => p.radiusMeters ? (
          <Circle key={`r-${p.id}`} center={[p.latitude, p.longitude]} radius={p.radiusMeters} pathOptions={{ color: p.type === "SHOP" ? "#d9a441" : "#124d3a", weight: 1, fillOpacity: 0.04, dashArray: "4 6" }} />
        ) : null)}

        {draft && draft.length > 0 && (
          <>
            {draft.length >= 3 ? <Polygon positions={draft} pathOptions={{ color: "#de8f4a", weight: 3, fillOpacity: 0.2 }} /> : <Polyline positions={draft} pathOptions={{ color: "#de8f4a", weight: 3 }} />}
            {draft.map((v, i) => (
              <Marker key={i} position={v} icon={vertexIcon} draggable={!!onDraftDrag} eventHandlers={draftHandlers[i]} />
            ))}
          </>
        )}

        {pin && (
          <Marker position={pin} icon={pinIcon} draggable={pinDraggable}
            eventHandlers={pinDraggable ? { dragend: (e) => { const ll = (e.target as L.Marker).getLatLng(); onPinDrag?.([ll.lat, ll.lng]); } } : undefined} />
        )}
      </MapContainer>
    </div>
  );
}
