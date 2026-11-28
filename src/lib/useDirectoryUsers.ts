"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

// A user of the Sophos Central directory (the "Users & Groups" page).
export interface DirUserLite {
  id: string;
  name: string;
  email: string | null;
  groups: string[];
  source: string;
  createdAt: string | null; // when the user was added to Sophos Central
}

const PAGE_SIZE = 100; // the API's maximum
const PARALLEL = 4;
const KEEP_MS = 2 * 60_000;

// Module-level so the Dashboard and the Sophos Endpoint page share one load.
let cached: { at: number; users: DirUserLite[] } | null = null;

// Loads every directory user, newest first: page 1 tells how many pages there are, the rest load in parallel.
export function useDirectoryUsers() {
  const router = useRouter();
  const [users, setUsers] = useState<DirUserLite[]>(cached?.users ?? []);
  const [loading, setLoading] = useState(!cached);
  const [error, setError] = useState<string | null>(null);
  const run = useRef(0);

  const load = useCallback(
    async (force = false) => {
      if (!force && cached && Date.now() - cached.at < KEEP_MS) {
        setUsers(cached.users);
        setLoading(false);
        return;
      }
      const mine = ++run.current;
      setLoading(true);
      setError(null);

      const fetchPage = async (page: number) => {
        const qs = new URLSearchParams({ type: "users", page: String(page), pageSize: String(PAGE_SIZE), sort: "createdAt:desc" });
        if (force) qs.set("refresh", "1");
        const res = await fetch(`/api/sophos/directory?${qs}`, { cache: "no-store" });
        if (res.status === 401) {
          router.replace("/login");
          throw new Error("Signed out");
        }
        const body = await res.json().catch(() => ({ error: `Server error (HTTP ${res.status})` }));
        if (!res.ok) throw new Error(body.error ?? "Failed to load Users & Groups");
        return body as { items: DirUserLite[]; pages: number };
      };

      try {
        const first = await fetchPage(1);
        const pages: DirUserLite[][] = [first.items];
        let next = 2;
        const worker = async () => {
          while (next <= first.pages) {
            const page = next++;
            pages[page - 1] = (await fetchPage(page)).items;
          }
        };
        await Promise.all(Array.from({ length: Math.min(PARALLEL, Math.max(1, first.pages - 1)) }, worker));
        if (mine !== run.current) return;
        const all = pages.flat().map((u) => ({
          id: u.id,
          name: u.name,
          email: u.email,
          groups: u.groups,
          source: u.source,
          createdAt: u.createdAt,
        }));
        cached = { at: Date.now(), users: all };
        setUsers(all);
      } catch (err) {
        if (mine === run.current) setError(err instanceof Error ? err.message : "Failed to load Users & Groups");
      } finally {
        if (mine === run.current) setLoading(false);
      }
    },
    [router]
  );

  useEffect(() => {
    load();
  }, [load]);

  return { users, loading, error, reload: () => load(true) };
}
