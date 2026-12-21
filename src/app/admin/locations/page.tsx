"use client";
import { useEffect, useState } from "react";
import { ChevronRight, Plus, Trash2 } from "lucide-react";
import { Button, Card, cx, Input, PageHeader, useToast } from "@/components/ui";
import { api } from "@/lib/api";
import type { District } from "@/lib/types";

function Col({ title, items, sel, onSel, kind, onDelete, children }: { title: string; items: { id: string; name: string; pincode?: string | null }[]; sel?: string | null; onSel?: (id: string) => void; kind: string; onDelete: (kind: string, id: string) => void; children: React.ReactNode }) {
return (
  <Card className="p-0">
    <p className="border-b px-4 py-3 font-bold">{title} <span className="text-sm font-normal text-gray-500">({items.length})</span></p>
    <ul className="max-h-96 overflow-y-auto">
      {items.map((i) => (
        <li key={i.id} className={cx("flex items-center gap-2 border-b border-gray-50 px-4 py-2 text-sm", sel === i.id && "bg-brand-50")}>
          <button className="flex flex-1 items-center gap-1 text-left font-medium" onClick={() => onSel?.(i.id)}>
            {i.name}{i.pincode ? <span className="text-xs text-gray-500"> · {i.pincode}</span> : null}{onSel && <ChevronRight className="ml-auto h-4 w-4 text-gray-400" />}
          </button>
          <button onClick={() => onDelete(kind, i.id)} className="rounded p-1 text-gray-400 hover:text-red-600" aria-label={`Delete ${i.name}`}><Trash2 className="h-4 w-4" /></button>
        </li>
      ))}
    </ul>
    <div className="p-3">{children}</div>
  </Card>
);
}

export default function Locations() {
  const toast = useToast();
  const [tree, setTree] = useState<District[]>([]);
  const [d, setD] = useState<string | null>(null);
  const [m, setM] = useState<string | null>(null);
  const [names, setNames] = useState({ district: "", mandal: "", village: "", pincode: "" });
  const load = () => api<District[]>("/locations").then(setTree);
  useEffect(() => { load(); }, []);

  const add = async (kind: "districts" | "mandals" | "villages", name: string, parentId?: string, pincode?: string) => {
    try {
      await api(`/locations/${kind}`, { body: { name, parentId, pincode: pincode || undefined } });
      setNames({ district: "", mandal: "", village: "", pincode: "" });
      load();
    } catch (e) {
      toast((e as Error).message, "error");
    }
  };
  const del = async (kind: string, id: string) => {
    if (!confirm("Delete? Everything under it will also be deleted.")) return;
    await api(`/locations/${kind}/${id}`, { method: "DELETE" }).catch((e) => toast(e.message, "error"));
    load();
  };

  const mandals = tree.find((x) => x.id === d)?.mandals ?? [];
  const villages = mandals.find((x) => x.id === m)?.villages ?? [];

  return (
    <div>
      <PageHeader title="Districts, Mandals & Villages" sub="Used for regional reports, coordinators and group orders" />
      <div className="grid gap-4 md:grid-cols-3">
        <Col title="Districts" items={tree} sel={d} onSel={(id) => { setD(id); setM(null); }} kind="districts" onDelete={del}>
          <form onSubmit={(e) => { e.preventDefault(); add("districts", names.district); }} className="flex gap-2">
            <Input value={names.district} onChange={(e) => setNames({ ...names, district: e.target.value })} placeholder="New district" />
            <Button size="sm" disabled={names.district.length < 2} aria-label="Add district"><Plus className="h-4 w-4" /></Button>
          </form>
        </Col>
        <Col title="Mandals" items={mandals} sel={m} onSel={setM} kind="mandals" onDelete={del}>
          {d ? (
            <form onSubmit={(e) => { e.preventDefault(); add("mandals", names.mandal, d); }} className="flex gap-2">
              <Input value={names.mandal} onChange={(e) => setNames({ ...names, mandal: e.target.value })} placeholder="New mandal" />
              <Button size="sm" disabled={names.mandal.length < 2} aria-label="Add mandal"><Plus className="h-4 w-4" /></Button>
            </form>
          ) : <p className="text-sm text-gray-500">Select a district</p>}
        </Col>
        <Col title="Villages" items={villages} kind="villages" onDelete={del}>
          {m ? (
            <form onSubmit={(e) => { e.preventDefault(); add("villages", names.village, m, names.pincode); }} className="flex gap-2">
              <Input value={names.village} onChange={(e) => setNames({ ...names, village: e.target.value })} placeholder="New village" />
              <Input value={names.pincode} onChange={(e) => setNames({ ...names, pincode: e.target.value })} placeholder="PIN" className="w-24" maxLength={6} pattern="[0-9]{6}" />
              <Button size="sm" disabled={names.village.length < 2} aria-label="Add village"><Plus className="h-4 w-4" /></Button>
            </form>
          ) : <p className="text-sm text-gray-500">Select a mandal</p>}
        </Col>
      </div>
    </div>
  );
}
