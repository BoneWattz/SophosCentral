// Shared by the GT - IT Monitoring API route and page.

export interface ItRow {
  id: number;
  idNumber: number | null;
  ms365Email: string | null;
  sophosEmail: string | null;
  familyName: string | null;
  firstName: string | null;
  middleName: string | null;
  completeName: string | null;
  clientName: string | null;
  division: string | null;
  costCenter: string | null;
  position: string | null;
  status: string | null;
  remarks: string | null;
  hcStatus: string | null;
  dateLicenseRemoval: string | null; // YYYY-MM-DD
  createdAt: string | null; // when the record was added (ISO timestamp)
}

// The drop-down lists the Excel sheet uses.
export const STATUS_OPTIONS = ["Active", "Deleted", "Pending", "No Record"];
export const HC_STATUS_OPTIONS = ["Active", "Resigned"];

// What the form sends: every field as text.
export type ItInput = {
  [K in keyof Omit<ItRow, "id" | "createdAt">]: string;
};

// "2026-10-10" -> "October 10, 2026". Parsed as UTC so the day never shifts with the viewer's timezone.
export function formatLongDate(date: string | null | undefined): string {
  if (!date) return "—";
  const d = new Date(`${date.slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });
}

export function composeCompleteName(p: {
  firstName?: string | null;
  middleName?: string | null;
  familyName?: string | null;
  nameExtension?: string | null;
}): string {
  const middleInitial = p.middleName?.trim() ? `${p.middleName.trim()[0].toUpperCase()}.` : "";
  return [p.firstName, middleInitial, p.familyName, p.nameExtension]
    .map((s) => (s ?? "").trim())
    .filter(Boolean)
    .join(" ");
}

export const lowerEmail =(v: string | null | undefined) => v?.trim().toLowerCase() || null;

// The sheet can hold the same person more than once (same MS 365 email, sometimes a different Sophos email).
// Groups such records together, keeping the sheet order (newest first) of each person's first record.
export function groupByPerson(employees: ItRow[]): ItRow[][] {
  const groups = new Map<string, ItRow[]>();
  for (const e of employees) {
    const key = lowerEmail(e.ms365Email) ?? lowerEmail(e.sophosEmail) ?? `id:${e.id}`;
    const list = groups.get(key);
    if (list) list.push(e);
    else groups.set(key, [e]);
  }
  return Array.from(groups.values());
}

// First non-empty value of a field across one person's records.
export function firstValue<K extends keyof ItRow>(group: ItRow[], key: K): ItRow[K] | null {
  return group.map((e) => e[key]).find((v) => v !== null && v !== "") ?? null;
}

// A person from GT - IT Monitoring who has no Sophos device with Intercept X installed.
export interface NewUserRow {
  key: string;
  idNumber: number | null;
  fullName: string | null;
  email: string | null; // MS 365 email
  clientName: string | null;
  position: string | null;
  status: string | null;
  addedAt: string | null; // when the record was added here (ISO). Rows imported from the sheet all share the import date.
}

// People without Intercept X on any device, newest first. The sheet has no "date added" column, so the ID Number
// (assigned in order of hiring) is what says who is recent. `ixEmails` are the owners' emails of every device with
// Intercept X installed. Records marked Deleted, HC status Resigned, or with a licence removal date are left out.
export function usersWithoutIx(employees: ItRow[], ixEmails: (string | null | undefined)[]): NewUserRow[] {
  const group = groupByPerson(employees);
  const owner = ownerIndex(group);
  const covered = new Set<number>();
  for (const e of ixEmails) {
    const i = owner.get(lowerEmail(e) ?? "");
    if (i !== undefined) covered.add(i);
  }
  const out: NewUserRow[] = [];
  group.forEach((g, i) => {
    if (covered.has(i)) return;
    const status = firstValue(g, "status");
    if (status === "Deleted" || firstValue(g, "hcStatus") === "Resigned" || firstValue(g, "dateLicenseRemoval")) return;
    out.push({
      key: String(g[0].id),
      idNumber: firstValue(g, "idNumber"),
      fullName: firstValue(g, "completeName"),
      email: firstValue(g, "ms365Email"),
      clientName: firstValue(g, "clientName"),
      position: firstValue(g, "position"),
      status,
      addedAt: g.map((e) => e.createdAt).filter((v): v is string => !!v).sort().at(-1) ?? null,
    });
  });
  return out.sort((a, b) => (b.idNumber ?? -1) - (a.idNumber ?? -1));
}

// email (MS 365 or Sophos, any record of the person) -> index of the person owning it. MS 365 emails take priority.
export function ownerIndex(people: ItRow[][]): Map<string, number> {
  const owner = new Map<string, number>();
  for (const field of ["ms365Email", "sophosEmail"] as const) {
    people.forEach((g, i) => {
      for (const e of g) {
        const m = lowerEmail(e[field]);
        if (m && !owner.has(m)) owner.set(m, i);
      }
    });
  }
  return owner;
}
