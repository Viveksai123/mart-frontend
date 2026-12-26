"use client";
import { useEffect, useState } from "react";
import { api } from "./api";
import type { Settings } from "./types";

/** Public settings are shared by many components – fetch once per page load */
let cache: Promise<Settings> | null = null;
export const loadSettings = (fresh = false) => {
  if (!cache || fresh) cache = api<Settings>("/settings/public").catch((e) => { cache = null; throw e; });
  return cache;
};

export function useSettings() {
  const [s, setS] = useState<Settings | null>(null);
  useEffect(() => { loadSettings().then(setS).catch(() => {}); }, []);
  return s;
}

export const on = (s: Settings | null, key: string) => s?.[key] === "true";
