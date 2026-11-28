"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { NinjaDevice } from "./ninja";

export type NinjaStatus = { state: "online" | "offline"; lastContact: string | null } | { state: "missing" } | null;

// Loads the NinjaOne device list and looks devices up by hostname.
// lookup() returns null while loading, when NinjaOne isn't set up, or when it failed (so nothing is wrongly "missing").
export function useNinja() {
  const [devices, setDevices] = useState<NinjaDevice[]>([]);
  const [configured, setConfigured] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const run = useRef(0);

  const load = useCallback(async (force = false) => {
    const mine = ++run.current;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/ninja${force ? "?refresh=1" : ""}`, { cache: "no-store" });
      const body = await res.json().catch(() => ({ error: `Server error (HTTP ${res.status})` }));
      if (mine !== run.current) return;
      setConfigured(body.configured !== false);
      if (!res.ok) throw new Error(body.error ?? "Failed to load NinjaOne devices");
      setDevices(body.devices ?? []);
    } catch (err) {
      if (mine === run.current) setError(err instanceof Error ? err.message : "Failed to load NinjaOne devices");
    } finally {
      if (mine === run.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const index = useMemo(() => new Map(devices.map((d) => [d.name, d])), [devices]);
  const ready = configured && !loading && !error;

  const lookup = useCallback(
    (hostname: string): NinjaStatus => {
      if (!ready) return null;
      const d = index.get(hostname.trim().toLowerCase().split(".")[0]);
      return d ? { state: d.online ? "online" : "offline", lastContact: d.lastContact } : { state: "missing" };
    },
    [index, ready]
  );

  return { lookup, configured, loading, error, ready, reload: () => load(true) };
}
