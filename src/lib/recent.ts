import type { Device } from "./useDevices";
import type { DirUserLite } from "./useDirectoryUsers";
import { firstValue, groupByPerson, lowerEmail, ownerIndex, type ItRow } from "./itMonitoring";

// A Sophos Central user (Users & Groups) with no device that has Intercept X installed.
export interface NewUserRow {
  key: string;
  name: string;
  email: string | null;
  idNumber: number | null; // from GT - IT Monitoring, when the email matches
  client: string | null; // from GT - IT Monitoring
  groups: string[]; // Sophos groups
  registeredAt: string | null; // when the user was added to Sophos Central
  inIt: boolean; // found in GT - IT Monitoring
  otherAccount: boolean; // the same person has another Sophos account that does have Intercept X
}

// Users & Groups compared with the endpoints: users that no Intercept X device belongs to, newest first.
// People marked Deleted / Resigned (or with a licence removal date) in GT - IT Monitoring are left out.
export function usersWithoutEndpoint(users: DirUserLite[], devices: Device[], employees: ItRow[]): NewUserRow[] {
  const withIx = new Set(devices.filter((d) => d.userId && d.interceptX?.status === "installed").map((d) => d.userId as string));
  const group = groupByPerson(employees);
  const owner = ownerIndex(group);

  // People (GT - IT Monitoring) who already have Intercept X through one of their accounts.
  const coveredPeople = new Set<number>();
  for (const u of users) {
    if (!withIx.has(u.id)) continue;
    const i = owner.get(lowerEmail(u.email) ?? "");
    if (i !== undefined) coveredPeople.add(i);
  }

  const out: NewUserRow[] = [];
  for (const u of users) {
    if (withIx.has(u.id)) continue;
    const i = owner.get(lowerEmail(u.email) ?? "");
    const person = i === undefined ? null : group[i];
    if (person && (firstValue(person, "status") === "Deleted" || firstValue(person, "hcStatus") === "Resigned" || firstValue(person, "dateLicenseRemoval"))) {
      continue;
    }
    out.push({
      key: u.id,
      name: (person ? firstValue(person, "completeName") : null) ?? u.name,
      email: u.email,
      idNumber: person ? firstValue(person, "idNumber") : null,
      client: person ? firstValue(person, "clientName") : null,
      groups: u.groups,
      registeredAt: u.createdAt,
      inIt: !!person,
      otherAccount: i !== undefined && coveredPeople.has(i),
    });
  }
  return out.sort((a, b) => (b.registeredAt ?? "").localeCompare(a.registeredAt ?? ""));
}

export type NoUserReason = "none" | "unknown";

export type NoUserDevice = Device & { reason: NoUserReason };

// Devices with no owner: no user assigned, or the user is not in Users & Groups (checked once that list is loaded).
export function devicesWithoutUser(devices: Device[], directoryIds: Set<string> | null): NoUserDevice[] {
  const out: NoUserDevice[] = [];
  for (const d of devices) {
    if (!d.userId) out.push({ ...d, reason: "none" });
    else if (directoryIds && !directoryIds.has(d.userId)) out.push({ ...d, reason: "unknown" });
  }
  return out.sort((a, b) => (b.registeredAt ?? "").localeCompare(a.registeredAt ?? ""));
}

export const REASON_LABEL: Record<NoUserReason, string> = {
  none: "No user assigned",
  unknown: "User not in Users & Groups",
};
