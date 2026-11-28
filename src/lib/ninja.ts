// NinjaOne (NinjaRMM) public API, server-side only. Credentials come from environment variables:
//   NINJAONE_BASE_URL       region host, e.g. https://app.ninjarmm.com (default), https://eu.ninjarmm.com, https://oc.ninjarmm.com
//   NINJAONE_CLIENT_ID      from NinjaOne -> Administration -> Apps -> API -> Client app IDs
//   NINJAONE_CLIENT_SECRET  (the app must be "API Services (machine-to-machine)" with the Monitoring scope)

export interface NinjaDevice {
  name: string; // lower-case, domain removed, used to match Sophos hostnames
  online: boolean;
  lastContact: string | null; // ISO date
}

interface RawNinjaDevice {
  systemName?: string | null;
  dnsName?: string | null;
  netbiosName?: string | null;
  displayName?: string | null;
  offline?: boolean;
  lastContact?: number | string | null; // epoch seconds (can be fractional) in the API
}

export const ninjaConfigured = () =>
  !!process.env.NINJAONE_CLIENT_ID && !!process.env.NINJAONE_CLIENT_SECRET;

const base = () => (process.env.NINJAONE_BASE_URL || "https://app.ninjarmm.com").replace(/\/+$/, "");

let token: { value: string; expires: number } | null = null;

async function getToken(): Promise<string> {
  if (token && Date.now() < token.expires - 30_000) return token.value;

  const res = await fetch(`${base()}/ws/oauth/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "client_credentials",
      client_id: process.env.NINJAONE_CLIENT_ID ?? "",
      client_secret: process.env.NINJAONE_CLIENT_SECRET ?? "",
      scope: "monitoring",
    }),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`NinjaOne sign-in failed (HTTP ${res.status}). Check the client ID, secret and region URL.`);
  const body = (await res.json()) as { access_token: string; expires_in?: number };
  token = { value: body.access_token, expires: Date.now() + (body.expires_in ?? 3600) * 1000 };
  return token.value;
}

// "LAPTOP-01.corp.local" -> "laptop-01"
const normalise = (s: string | null | undefined) => (s ?? "").trim().toLowerCase().split(".")[0];

function toIso(v: number | string | null | undefined): string | null {
  if (v === null || v === undefined || v === "") return null;
  const n = typeof v === "number" ? v : Number(v);
  const d = Number.isFinite(n) ? new Date(n < 1e11 ? n * 1000 : n) : new Date(v);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

// Every device NinjaOne manages, one entry per distinct name (the most recently seen one wins).
export async function getNinjaDevices(): Promise<NinjaDevice[]> {
  const res = await fetch(`${base()}/v2/devices`, {
    headers: { Authorization: `Bearer ${await getToken()}`, Accept: "application/json" },
    cache: "no-store",
  });
  if (res.status === 401) token = null;
  if (!res.ok) throw new Error(`NinjaOne devices request failed (HTTP ${res.status}).`);
  const raw = (await res.json()) as RawNinjaDevice[];

  const byName = new Map<string, NinjaDevice>();
  for (const d of raw) {
    const entry: NinjaDevice = { name: "", online: d.offline === false, lastContact: toIso(d.lastContact) };
    for (const n of new Set([d.systemName, d.dnsName, d.netbiosName, d.displayName].map(normalise).filter(Boolean))) {
      const prev = byName.get(n);
      const better = !prev || (entry.lastContact ?? "") > (prev.lastContact ?? "");
      if (better) byName.set(n, { ...entry, name: n });
    }
  }
  return Array.from(byName.values());
}
