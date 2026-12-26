"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { api } from "./api";

export interface Page<T> { items: T[]; total: number; page: number; pageSize: number; pages: number }
export const PAGE_SIZES = [10, 25, 50, 100];

/**
 * Server-side pagination. Filters/search are sent with every request and applied in the
 * database before paging, so search always covers ALL records (not just the visible page).
 * Changing a filter goes back to page 1. Pass `enabled=false` to skip loading (e.g. hidden tab).
 */
export function usePaged<T>(path: string, filters: Record<string, string | number | undefined | null> = {}, opts: { pageSize?: number; enabled?: boolean } = {}) {
  const filterKey = JSON.stringify(filters);
  // the page is remembered per filter set → changing search/filters goes back to page 1
  const [pos, setPos] = useState({ key: filterKey, page: 1 });
  const page = pos.key === filterKey ? pos.page : 1;
  const setPage = useCallback((p: number) => setPos({ key: filterKey, page: Math.max(1, p) }), [filterKey]);
  const [pageSize, setPageSizeState] = useState(opts.pageSize ?? 25);
  const [data, setData] = useState<Page<T> | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const enabled = opts.enabled ?? true;
  const reqId = useRef(0);

  const load = useCallback(async () => {
    if (!enabled) return;
    const id = ++reqId.current;
    const q = new URLSearchParams();
    Object.entries(JSON.parse(filterKey) as Record<string, unknown>).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== "") q.set(k, String(v));
    });
    q.set("page", String(page));
    q.set("pageSize", String(pageSize));
    setLoading(true);
    try {
      const r = await api<Page<T>>(`${path}${path.includes("?") ? "&" : "?"}${q}`);
      if (id !== reqId.current) return; // a newer request finished first
      // if rows were removed and this page is now past the end, step back
      if (r.items.length === 0 && r.page > 1 && r.total > 0) return setPage(r.pages);
      setData(r);
      setError(null);
    } catch (e) {
      if (id === reqId.current) setError((e as Error).message);
    } finally {
      if (id === reqId.current) setLoading(false);
    }
  }, [path, filterKey, page, pageSize, enabled, setPage]);

  useEffect(() => { load(); }, [load]);

  const setPageSize = (n: number) => { setPageSizeState(n); setPage(1); };
  return { items: data?.items ?? null, total: data?.total ?? 0, pages: data?.pages ?? 1, page, pageSize, setPage, setPageSize, loading, error, reload: load };
}

/** Client-side pagination for short lists that are already fully loaded */
export function useClientPage<T>(list: T[] | null | undefined, initialSize = 25) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSizeState] = useState(initialSize);
  const total = list?.length ?? 0;
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const current = Math.min(page, pages);
  const items = useMemo(() => (list ?? []).slice((current - 1) * pageSize, current * pageSize), [list, current, pageSize]);
  const setPageSize = (n: number) => { setPageSizeState(n); setPage(1); };
  return { items, total, pages, page: current, pageSize, setPage, setPageSize };
}

/** Debounce a search box so we don't hit the server on every key press */
export function useDebounced<T>(value: T, ms = 350) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}
