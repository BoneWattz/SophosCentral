import type { Device } from "./useDevices";

// Estimated state of a device against "Sophos Endpoint - User" licence usage.
export type LicenseState = "counted" | "shared" | "noUser" | "noIx" | "server";

// Works out each device's licence state. A person is identified by MS 365 email (so two Sophos users with the
// same MS 365 email are one person); `keyOf` returns that key. Per person: the Intercept X device seen most
// recently is the one that counts, and their other devices share that licence. There is no inactivity cut-off.
export function licenseStates(devices: Device[], keyOf: (d: Device) => string | null): Map<string, LicenseState> {
  const installed = (d: Device) => d.interceptX?.status === "installed";
  const seen = (d: Device) => (d.lastSeenAt ? new Date(d.lastSeenAt).getTime() : 0);

  const best = new Map<string, Device>(); // person -> most recently seen Intercept X device
  for (const d of devices) {
    const key = keyOf(d);
    if (d.isServer || !key || !installed(d)) continue;
    const cur = best.get(key);
    if (!cur || seen(d) > seen(cur)) best.set(key, d);
  }

  const out = new Map<string, LicenseState>();
  for (const d of devices) {
    const key = keyOf(d);
    let state: LicenseState;
    if (d.isServer) state = "server";
    else if (!key) state = "noUser";
    else if (!installed(d)) state = "noIx";
    else state = best.get(key)!.id === d.id ? "counted" : "shared";
    out.set(d.id, state);
  }
  return out;
}
