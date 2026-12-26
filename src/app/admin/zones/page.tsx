"use client";
import { useCallback, useEffect, useState } from "react";
import { Crosshair, Factory, MapPin, Pencil, Plus, Store, Trash2, Undo2 } from "lucide-react";
import { GeoMap, type LL } from "@/components/map";
import { Badge, Button, Card, cx, Field, Input, PageHeader, Select, Spinner, Textarea, useToast } from "@/components/ui";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { Village, Warehouse } from "@/lib/types";

interface Zone { id: string; name: string; nameTe?: string | null; polygon: LL[]; color: string; isActive: boolean; priority: number; doorstep: boolean; villageId?: string | null; warehouseId?: string | null; notes?: string | null; village?: { name: string } | null; warehouse?: { id: string; name: string; code: string } | null; partners?: { id: string; name: string }[]; _count?: { orders: number } }
interface Point { id: string; name: string; nameTe?: string | null; type: "COLLECTION" | "SHOP"; latitude: number; longitude: number; radiusMeters: number; address?: string | null; phone?: string | null; hours?: string | null; isActive: boolean; zoneId?: string | null; zone?: { name: string } | null }
interface Check { status: string; reason?: string; zone: { name: string } | null; methods: string[]; collectionPoints: { name: string; distanceMeters: number }[]; shops: { name: string; distanceMeters: number }[] }

type Mode = { kind: "idle" } | { kind: "zone"; id?: string } | { kind: "point"; id?: string } | { kind: "warehouse"; id?: string };
type Tab = "zones" | "points" | "warehouses";
const COLORS = ["#2e7d57", "#124d3a", "#d9a441", "#de8f4a", "#4f7a9a", "#8a5cb8"];
const emptyZone = { name: "", nameTe: "", color: COLORS[0], priority: 0, doorstep: true, villageId: "", warehouseId: "", isActive: true, notes: "" };
const emptyWh = { name: "", code: "", address: "", phone: "", isActive: true };
const emptyPoint = { name: "", nameTe: "", type: "COLLECTION" as Point["type"], radiusMeters: 5000, address: "", phone: "", hours: "", zoneId: "", isActive: true };

export default function ZonesPage() {
  const { user } = useAuth();
  const toast = useToast();
  const canEdit = user?.role === "SUPER_ADMIN";
  const [zones, setZones] = useState<Zone[] | null>(null);
  const [points, setPoints] = useState<Point[]>([]);
  const [villages, setVillages] = useState<Village[]>([]);
  const [tab, setTab] = useState<Tab>("zones");
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [wf, setWf] = useState(emptyWh);
  const [mode, setMode] = useState<Mode>({ kind: "idle" });
  const [draft, setDraft] = useState<LL[]>([]);
  const [pin, setPin] = useState<LL | null>(null);
  const [zf, setZf] = useState(emptyZone);
  const [pf, setPf] = useState(emptyPoint);
  const [check, setCheck] = useState<Check | null>(null);
  const [coords, setCoords] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const [z, p, w] = await Promise.all([api<Zone[]>("/zones"), api<Point[]>("/zones/points"), api<Warehouse[]>("/warehouses")]);
    setZones(z);
    setPoints(p);
    setWarehouses(w);
  }, []);
  useEffect(() => {
    load().catch((e) => toast((e as Error).message, "error"));
    api<Village[]>("/locations/villages").then(setVillages).catch(() => {});
  }, [load, toast]);

  const reset = () => { setMode({ kind: "idle" }); setDraft([]); setPin(null); setZf(emptyZone); setPf(emptyPoint); setWf(emptyWh); };

  const onMapClick = async (p: LL) => {
    if (mode.kind === "zone") return setDraft((d) => [...d, p]);
    if (mode.kind === "point" || mode.kind === "warehouse") return setPin(p);
    // idle: test serviceability at this spot
    setPin(p);
    try { setCheck(await api<Check>(`/zones/check?lat=${p[0]}&lng=${p[1]}`)); } catch (e) { toast((e as Error).message, "error"); }
  };

  const goToCoords = () => {
    const m = coords.match(/(-?\d+(?:\.\d+)?)\s*[, ]\s*(-?\d+(?:\.\d+)?)/);
    if (!m) return toast("Type coordinates like 17.3850, 78.4867", "error");
    onMapClick([Number(m[1]), Number(m[2])]);
  };

  const editZone = (z: Zone) => {
    setTab("zones"); setCheck(null); setPin(null);
    setMode({ kind: "zone", id: z.id });
    setDraft(z.polygon);
    setZf({ name: z.name, nameTe: z.nameTe ?? "", color: z.color, priority: z.priority, doorstep: z.doorstep, villageId: z.villageId ?? "", warehouseId: z.warehouseId ?? "", isActive: z.isActive, notes: z.notes ?? "" });
  };
  const editWarehouse = (w: Warehouse) => {
    setTab("warehouses"); setCheck(null);
    setMode({ kind: "warehouse", id: w.id });
    setPin([w.latitude, w.longitude]);
    setWf({ name: w.name, code: w.code, address: w.address ?? "", phone: w.phone ?? "", isActive: w.isActive });
  };
  const saveWarehouse = () => {
    if (mode.kind !== "warehouse") return;
    if (!pin) return toast("Click on the map where the warehouse is", "error");
    const body = { ...wf, latitude: pin[0], longitude: pin[1], address: wf.address || undefined, phone: wf.phone || undefined };
    run(() => api(mode.id ? `/warehouses/${mode.id}` : "/warehouses", { method: mode.id ? "PUT" : "POST", body }), mode.id ? "Warehouse updated" : "Warehouse added");
  };
  const editPoint = (p: Point) => {
    setTab("points"); setCheck(null);
    setMode({ kind: "point", id: p.id });
    setPin([p.latitude, p.longitude]);
    setPf({ name: p.name, nameTe: p.nameTe ?? "", type: p.type, radiusMeters: p.radiusMeters, address: p.address ?? "", phone: p.phone ?? "", hours: p.hours ?? "", zoneId: p.zoneId ?? "", isActive: p.isActive });
  };

  const run = async (fn: () => Promise<unknown>, msg: string) => {
    setBusy(true);
    try { await fn(); toast(msg); reset(); await load(); } catch (e) { toast((e as Error).message, "error"); } finally { setBusy(false); }
  };

  const saveZone = () => {
    if (mode.kind !== "zone") return;
    if (draft.length < 3) return toast("Click at least 3 points on the map to draw the zone", "error");
    const body = { ...zf, polygon: draft, nameTe: zf.nameTe || undefined, villageId: zf.villageId || undefined, warehouseId: zf.warehouseId || undefined, notes: zf.notes || undefined, priority: Number(zf.priority) };
    run(() => api(mode.id ? `/zones/${mode.id}` : "/zones", { method: mode.id ? "PUT" : "POST", body }), mode.id ? "Zone updated" : "Zone created");
  };
  const savePoint = () => {
    if (mode.kind !== "point") return;
    if (!pin) return toast("Click on the map to place the pickup point", "error");
    const body = { ...pf, latitude: pin[0], longitude: pin[1], radiusMeters: Number(pf.radiusMeters), nameTe: pf.nameTe || undefined, address: pf.address || undefined, phone: pf.phone || undefined, hours: pf.hours || undefined, zoneId: pf.zoneId || undefined };
    run(() => api(mode.id ? `/zones/points/${mode.id}` : "/zones/points", { method: mode.id ? "PUT" : "POST", body }), mode.id ? "Pickup point updated" : "Pickup point added");
  };

  if (!zones) return <Spinner />;
  const editingZoneId = mode.kind === "zone" ? mode.id : undefined;
  const editingPointId = mode.kind === "point" ? mode.id : undefined;
  const editingWhId = mode.kind === "warehouse" ? mode.id : undefined;

  return (
    <div className="space-y-4">
      <PageHeader title="Delivery zones, warehouses & pickup points"
        sub="Draw the areas you deliver to, link each zone to the warehouse that serves it, and add collection points and partner shops. Link delivery partners to zones in Members." />

      <div className="grid gap-4 xl:grid-cols-[1fr_380px]">
        <div className="space-y-2">
          <div className={cx("rounded-xl px-4 py-2 text-sm font-medium",
            mode.kind === "idle" ? "bg-brand-50 text-brand-900" : "bg-sun-100 text-[#6b4a12]")}>
            {mode.kind === "zone" && <><b>Drawing zone:</b> click on the map to add corners ({draft.length} so far). Drag a white dot to adjust it.</>}
            {mode.kind === "point" && <><b>Placing pickup point:</b> click on the map where it is.</>}
            {mode.kind === "warehouse" && <><b>Placing warehouse:</b> click on the map where it is.</>}
            {mode.kind === "idle" && <>Click anywhere on the map to test whether we deliver there.</>}
          </div>
          <GeoMap height={560}
            zones={zones.filter((z) => z.id !== editingZoneId).map((z) => ({ id: z.id, name: z.name, polygon: z.polygon, color: z.color, active: z.isActive }))}
            points={[
              ...points.filter((p) => p.id !== editingPointId).map((p) => ({ ...p })),
              ...warehouses.filter((w) => w.id !== editingWhId).map((w) => ({ id: `wh-${w.id}`, name: `${w.name} (${w.code})`, type: "WAREHOUSE" as const, latitude: w.latitude, longitude: w.longitude })),
            ]}
            showRadius={tab === "points"}
            draft={mode.kind === "zone" ? draft : null}
            pin={pin}
            pinDraggable={mode.kind === "point" || mode.kind === "warehouse"}
            onPinDrag={setPin}
            onClick={onMapClick}
            onDraftDrag={(i, p) => setDraft((d) => d.map((v, j) => (j === i ? p : v)))}
            onZoneClick={canEdit && mode.kind === "idle" ? (id) => { const z = zones.find((x) => x.id === id); if (z) editZone(z); } : undefined}
            onPointClick={canEdit && mode.kind === "idle" ? (id) => {
              if (id.startsWith("wh-")) { const w = warehouses.find((x) => `wh-${x.id}` === id); if (w) editWarehouse(w); return; }
              const p = points.find((x) => x.id === id); if (p) editPoint(p);
            } : undefined}
          />
          <div className="flex flex-wrap gap-2">
            <Input value={coords} onChange={(e) => setCoords(e.target.value)} placeholder="Go to latitude, longitude – e.g. 17.3850, 78.4867" className="max-w-sm" onKeyDown={(e) => e.key === "Enter" && goToCoords()} />
            <Button variant="outline" onClick={goToCoords}><Crosshair className="h-4 w-4" /> Go</Button>
            {pin && <span className="self-center font-mono text-xs text-gray-600">{pin[0].toFixed(6)}, {pin[1].toFixed(6)}</span>}
          </div>
          {check && mode.kind === "idle" && (
            <Card className="text-sm">
              <p className="font-bold">
                {check.status === "serviceable" ? "Serviceable – we deliver here" : check.status === "not_configured" ? "Zone restriction is off – every location is accepted" : "Not serviceable – outside all active zones"}
                {check.zone && <span className="font-normal"> · zone <b>{check.zone.name}</b></span>}
              </p>
              <p className="mt-1 text-gray-600">Options: {check.methods.length ? check.methods.map((m) => m.replace("_", " ").toLowerCase()).join(", ") : "none"}</p>
              {[...check.collectionPoints, ...check.shops].map((p) => <p key={p.name} className="text-xs text-gray-500">• {p.name} – {(p.distanceMeters / 1000).toFixed(1)} km</p>)}
            </Card>
          )}
        </div>

        <div className="space-y-3">
          <div className="flex gap-2">
            {(["zones", "points", "warehouses"] as const).map((t) => (
              <button key={t} onClick={() => { setTab(t); if (mode.kind !== "idle") reset(); }}
                className={cx("flex-1 rounded-lg border px-2 py-1.5 text-xs font-medium sm:text-sm", tab === t ? "border-brand-800 bg-brand-800 text-white" : "border-gray-200 bg-white text-gray-700 hover:border-gray-300")}>
                {t === "zones" ? `Zones (${zones.length})` : t === "points" ? `Pickup (${points.length})` : `Warehouses (${warehouses.length})`}
              </button>
            ))}
          </div>

          {tab === "zones" && mode.kind === "zone" && (
            <Card className="space-y-3">
              <h2 className="font-semibold">{mode.id ? "Edit zone" : "New zone"}</h2>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" onClick={() => setDraft((d) => d.slice(0, -1))} disabled={!draft.length}><Undo2 className="h-4 w-4" /> Undo point</Button>
                <Button size="sm" variant="ghost" onClick={() => setDraft([])} disabled={!draft.length}>Clear</Button>
              </div>
              <Field label="Zone name"><Input value={zf.name} onChange={(e) => setZf({ ...zf, name: e.target.value })} placeholder="e.g. Ward 3 – Main road" /></Field>
              <Field label="Name in Telugu (optional)"><Input value={zf.nameTe} onChange={(e) => setZf({ ...zf, nameTe: e.target.value })} /></Field>
              <Field label="Village (optional)">
                <Select value={zf.villageId} onChange={(e) => setZf({ ...zf, villageId: e.target.value })}>
                  <option value="">—</option>{villages.map((v) => <option key={v.id} value={v.id}>{v.name} – {v.mandal?.name}</option>)}
                </Select>
              </Field>
              <Field label="Warehouse (packs & dispatches this zone)">
                <Select value={zf.warehouseId} onChange={(e) => setZf({ ...zf, warehouseId: e.target.value })}>
                  <option value="">— not linked —</option>{warehouses.map((w) => <option key={w.id} value={w.id}>{w.name} ({w.code}){w.isActive ? "" : " – inactive"}</option>)}
                </Select>
              </Field>
              <div className="grid grid-cols-2 gap-2">
                <Field label="Priority (overlaps)" hint="Higher wins"><Input type="number" min={0} max={100} value={zf.priority} onChange={(e) => setZf({ ...zf, priority: Number(e.target.value) })} /></Field>
                <Field label="Colour">
                  <div className="flex flex-wrap gap-1.5 pt-1">{COLORS.map((c) => <button key={c} type="button" onClick={() => setZf({ ...zf, color: c })} className={cx("h-7 w-7 rounded-full border-2", zf.color === c ? "border-gray-900" : "border-white")} style={{ background: c }} aria-label={`Colour ${c}`} />)}</div>
                </Field>
              </div>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4 accent-brand-600" checked={zf.doorstep} onChange={(e) => setZf({ ...zf, doorstep: e.target.checked })} /> Doorstep delivery inside this zone</label>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4 accent-brand-600" checked={zf.isActive} onChange={(e) => setZf({ ...zf, isActive: e.target.checked })} /> Active</label>
              <Field label="Notes (internal)"><Textarea rows={2} value={zf.notes} onChange={(e) => setZf({ ...zf, notes: e.target.value })} /></Field>
              <div className="flex gap-2">
                <Button className="flex-1" loading={busy} onClick={saveZone} disabled={!zf.name || draft.length < 3}>Save zone</Button>
                <Button variant="outline" onClick={reset}>Cancel</Button>
              </div>
            </Card>
          )}

          {tab === "points" && mode.kind === "point" && (
            <Card className="space-y-3">
              <h2 className="font-semibold">{mode.id ? "Edit pickup point" : "New pickup point"}</h2>
              <div className="grid grid-cols-2 gap-2">
                {(["COLLECTION", "SHOP"] as const).map((t) => (
                  <button key={t} type="button" onClick={() => setPf({ ...pf, type: t })}
                    className={cx("flex items-center gap-2 rounded-xl border-2 p-2 text-sm font-semibold", pf.type === t ? "border-brand-600 bg-brand-50" : "border-gray-200")}>
                    {t === "SHOP" ? <Store className="h-4 w-4" /> : <MapPin className="h-4 w-4" />} {t === "SHOP" ? "Partner shop" : "Collection point"}
                  </button>
                ))}
              </div>
              <Field label="Name"><Input value={pf.name} onChange={(e) => setPf({ ...pf, name: e.target.value })} placeholder="e.g. Ramalayam street centre" /></Field>
              <Field label="Name in Telugu (optional)"><Input value={pf.nameTe} onChange={(e) => setPf({ ...pf, nameTe: e.target.value })} /></Field>
              <Field label="Serves customers within (metres)" hint="Shown as a dashed circle on the map"><Input type="number" min={100} max={50000} step={100} value={pf.radiusMeters} onChange={(e) => setPf({ ...pf, radiusMeters: Number(e.target.value) })} /></Field>
              <Field label="Address / landmark"><Input value={pf.address} onChange={(e) => setPf({ ...pf, address: e.target.value })} /></Field>
              <div className="grid grid-cols-2 gap-2">
                <Field label="Phone"><Input value={pf.phone} onChange={(e) => setPf({ ...pf, phone: e.target.value })} maxLength={10} inputMode="numeric" /></Field>
                <Field label="Pickup hours"><Input value={pf.hours} onChange={(e) => setPf({ ...pf, hours: e.target.value })} placeholder="Tue 9am–6pm" /></Field>
              </div>
              <Field label="Zone (optional)">
                <Select value={pf.zoneId} onChange={(e) => setPf({ ...pf, zoneId: e.target.value })}><option value="">—</option>{zones.map((z) => <option key={z.id} value={z.id}>{z.name}</option>)}</Select>
              </Field>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4 accent-brand-600" checked={pf.isActive} onChange={(e) => setPf({ ...pf, isActive: e.target.checked })} /> Active</label>
              <p className="font-mono text-xs text-gray-500">{pin ? `${pin[0].toFixed(6)}, ${pin[1].toFixed(6)}` : "Click the map to place it"}</p>
              <div className="flex gap-2">
                <Button className="flex-1" loading={busy} onClick={savePoint} disabled={!pf.name || !pin}>Save point</Button>
                <Button variant="outline" onClick={reset}>Cancel</Button>
              </div>
            </Card>
          )}

          {tab === "warehouses" && mode.kind === "warehouse" && (
            <Card className="space-y-3">
              <h2 className="font-semibold">{mode.id ? "Edit warehouse" : "New warehouse"}</h2>
              <div className="grid grid-cols-[1fr_110px] gap-2">
                <Field label="Name"><Input value={wf.name} onChange={(e) => setWf({ ...wf, name: e.target.value })} placeholder="e.g. Siddipet hub" /></Field>
                <Field label="Code"><Input value={wf.code} onChange={(e) => setWf({ ...wf, code: e.target.value.toUpperCase() })} placeholder="SDP1" maxLength={12} /></Field>
              </div>
              <Field label="Address"><Input value={wf.address} onChange={(e) => setWf({ ...wf, address: e.target.value })} /></Field>
              <Field label="Phone"><Input value={wf.phone} onChange={(e) => setWf({ ...wf, phone: e.target.value })} maxLength={10} inputMode="numeric" /></Field>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4 accent-brand-600" checked={wf.isActive} onChange={(e) => setWf({ ...wf, isActive: e.target.checked })} /> Active</label>
              <p className="font-mono text-xs text-gray-500">{pin ? `${pin[0].toFixed(6)}, ${pin[1].toFixed(6)}` : "Click the map to place it"}</p>
              <p className="text-xs text-gray-500">Link zones to this warehouse in each zone&apos;s form, and warehouse managers in Members.</p>
              <div className="flex gap-2">
                <Button className="flex-1" loading={busy} onClick={saveWarehouse} disabled={!wf.name || wf.code.length < 2 || !pin}>Save warehouse</Button>
                <Button variant="outline" onClick={reset}>Cancel</Button>
              </div>
            </Card>
          )}

          {mode.kind === "idle" && canEdit && (
            <Button className="w-full" onClick={() => { setCheck(null); setPin(null); setMode(tab === "zones" ? { kind: "zone" } : tab === "points" ? { kind: "point" } : { kind: "warehouse" }); }}>
              <Plus className="h-4 w-4" /> {tab === "zones" ? "Draw a new zone" : tab === "points" ? "Add a pickup point" : "Add a warehouse"}
            </Button>
          )}

          {tab === "warehouses" && (
            <ul className="space-y-2">
              {warehouses.length === 0 && <li className="rounded-xl bg-brand-50 p-4 text-sm text-brand-900">No warehouses yet. Add one, then link zones to it.</li>}
              {warehouses.map((w) => (
                <li key={w.id} className={cx("rounded-xl border bg-white p-3", editingWhId === w.id ? "border-sun-400" : "border-gray-200")}>
                  <div className="flex items-center gap-3">
                    <Factory className="h-5 w-5 text-[#de8f4a]" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold">{w.name} <span className="font-mono text-xs text-gray-500">{w.code}</span></p>
                      <p className="text-xs text-gray-500">{w.zones?.length ?? 0} zones · {w.staff?.length ?? 0} managers · {w._count?.orders ?? 0} orders</p>
                    </div>
                    {!w.isActive && <Badge>Inactive</Badge>}
                    {canEdit && (
                      <>
                        <button onClick={() => editWarehouse(w)} className="rounded-lg p-1.5 hover:bg-gray-100" aria-label={`Edit ${w.name}`}><Pencil className="h-4 w-4" /></button>
                        <button onClick={() => confirm(`Delete warehouse "${w.name}"? Its zones and managers will be unlinked. Warehouses with orders are deactivated instead.`) && run(() => api(`/warehouses/${w.id}`, { method: "DELETE" }), "Warehouse removed")} className="rounded-lg p-1.5 text-red-600 hover:bg-red-50" aria-label={`Delete ${w.name}`}><Trash2 className="h-4 w-4" /></button>
                      </>
                    )}
                  </div>
                  {!!w.zones?.length && (
                    <div className="mt-2 flex flex-wrap gap-1">{w.zones.map((z) => <span key={z.id} className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-2 py-0.5 text-xs"><span className="h-2 w-2 rounded-full" style={{ background: z.color }} />{z.name}</span>)}</div>
                  )}
                </li>
              ))}
            </ul>
          )}
          {!canEdit && <p className="rounded-xl bg-gray-50 p-3 text-xs text-gray-600">Only the super admin can change zones. You can view them and test locations.</p>}

          {tab === "zones" && (
            <ul className="space-y-2">
              {zones.length === 0 && <li className="rounded-xl bg-brand-50 p-4 text-sm text-brand-900">No zones yet – customers cannot place orders until you draw at least one zone (Settings → “Deliver only inside drawn zones”).</li>}
              {zones.map((z) => (
                <li key={z.id} className={cx("flex items-center gap-3 rounded-xl border bg-white p-3", editingZoneId === z.id ? "border-sun-400" : "border-gray-200")}>
                  <span className="h-4 w-4 shrink-0 rounded" style={{ background: z.color }} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{z.name}</p>
                    <p className="text-xs text-gray-500">{z.polygon.length} corners{z.village ? ` · ${z.village.name}` : ""} · {z._count?.orders ?? 0} orders</p>
                    <p className="text-xs text-gray-600">
                      Warehouse: {z.warehouse ? z.warehouse.code : <span className="text-red-600">none</span>} · Partners: {z.partners?.length ? z.partners.map((p) => p.name).join(", ") : <span className="text-red-600">none</span>}
                    </p>
                  </div>
                  {!z.isActive && <Badge>Inactive</Badge>}
                  {!z.doorstep && <Badge color="yellow">Pickup only</Badge>}
                  {canEdit && (
                    <>
                      <button onClick={() => editZone(z)} className="rounded-lg p-1.5 hover:bg-gray-100" aria-label={`Edit ${z.name}`}><Pencil className="h-4 w-4" /></button>
                      <button onClick={() => confirm(`Delete zone "${z.name}"? Zones used by orders are deactivated instead.`) && run(() => api(`/zones/${z.id}`, { method: "DELETE" }), "Zone removed")} className="rounded-lg p-1.5 text-red-600 hover:bg-red-50" aria-label={`Delete ${z.name}`}><Trash2 className="h-4 w-4" /></button>
                    </>
                  )}
                </li>
              ))}
            </ul>
          )}

          {tab === "points" && (
            <ul className="space-y-2">
              {points.length === 0 && <li className="rounded-xl bg-brand-50 p-4 text-sm text-brand-900">No pickup points yet.</li>}
              {points.map((p) => (
                <li key={p.id} className={cx("flex items-center gap-3 rounded-xl border bg-white p-3", editingPointId === p.id ? "border-sun-400" : "border-gray-200")}>
                  {p.type === "SHOP" ? <Store className="h-5 w-5 text-sun-500" /> : <MapPin className="h-5 w-5 text-brand-700" />}
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{p.name}</p>
                    <p className="text-xs text-gray-500">{p.type === "SHOP" ? "Partner shop" : "Collection point"} · {(p.radiusMeters / 1000).toFixed(1)} km{p.hours ? ` · ${p.hours}` : ""}</p>
                  </div>
                  {!p.isActive && <Badge>Inactive</Badge>}
                  {canEdit && (
                    <>
                      <button onClick={() => editPoint(p)} className="rounded-lg p-1.5 hover:bg-gray-100" aria-label={`Edit ${p.name}`}><Pencil className="h-4 w-4" /></button>
                      <button onClick={() => confirm(`Delete "${p.name}"?`) && run(() => api(`/zones/points/${p.id}`, { method: "DELETE" }), "Pickup point removed")} className="rounded-lg p-1.5 text-red-600 hover:bg-red-50" aria-label={`Delete ${p.name}`}><Trash2 className="h-4 w-4" /></button>
                    </>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
