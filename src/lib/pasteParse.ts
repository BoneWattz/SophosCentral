import { HC_STATUS_OPTIONS, STATUS_OPTIONS, composeCompleteName, type ItInput } from "./itMonitoring";

// Columns of GT - IT Monitoring in table order, with the header names a pasted sheet may use.
export const PASTE_FIELDS: { key: keyof ItInput; header: string; aliases: string[] }[] = [
  { key: "idNumber", header: "ID Number", aliases: ["idnumber", "id", "employeeid", "idno"] },
  { key: "ms365Email", header: "MS 365 Email", aliases: ["ms365email", "microsoft365email", "m365email", "office365email", "email"] },
  { key: "sophosEmail", header: "Sophos Email", aliases: ["sophosemail"] },
  { key: "familyName", header: "Family Name", aliases: ["familyname", "lastname", "surname"] },
  { key: "firstName", header: "First Name", aliases: ["firstname", "givenname"] },
  { key: "middleName", header: "Middle Name", aliases: ["middlename"] },
  { key: "completeName", header: "Complete Name", aliases: ["completename", "fullname", "name"] },
  { key: "clientName", header: "Department / Client name", aliases: ["departmentclientname", "clientname", "client", "department"] },
  { key: "division", header: "Division", aliases: ["division"] },
  { key: "costCenter", header: "Cost Center", aliases: ["costcenter", "costcentre"] },
  { key: "position", header: "Position", aliases: ["position", "jobtitle", "title"] },
  { key: "status", header: "Status", aliases: ["status"] },
  { key: "remarks", header: "Remarks", aliases: ["remarks", "remark", "notes"] },
  { key: "hcStatus", header: "Heartcount Status", aliases: ["heartcountstatus", "hcstatus", "headcountstatus"] },
  { key: "dateLicenseRemoval", header: "Date License Removal", aliases: ["datelicenseremoval", "licenseremoval", "dateremoved"] },
];

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const clean = (s: string | undefined) => (s ?? "").replace(/ /g, " ").trim();

// Tab-separated text as copied from Excel / Google Sheets. Cells in quotes may hold tabs, line breaks and "" quotes.
export function parseTsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i++;
        } else quoted = false;
      } else cell += c;
    } else if (c === '"' && cell === "") quoted = true;
    else if (c === "\t") {
      row.push(cell);
      cell = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cell);
      cell = "";
      rows.push(row);
      row = [];
    } else cell += c;
  }
  if (cell !== "" || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => clean(c) !== ""));
}

const pad = (n: number) => String(n).padStart(2, "0");

// 2026-10-10, 10/10/2026, "October 10, 2026" or an Excel serial number -> 2026-10-10. Anything else is returned as is.
function toIsoDate(v: string): string {
  const t = clean(v);
  if (!t) return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(t)) return t;
  const us = t.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (us) return `${us[3]}-${pad(Number(us[1]))}-${pad(Number(us[2]))}`;
  if (/^\d{5}$/.test(t)) {
    const d = new Date(Date.UTC(1899, 11, 30) + Number(t) * 86_400_000);
    return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
  }
  const d = new Date(t);
  return Number.isNaN(d.getTime()) ? t : `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

const canonical = (v: string, options: string[]) => options.find((o) => o.toLowerCase() === v.toLowerCase()) ?? v;

export interface PasteResult {
  rows: ItInput[];
  hasHeader: boolean;
  recognised: string[]; // table columns found in the header
  ignored: string[]; // header names that match no column (e.g. "No")
}

// Turns pasted cells into records. If the first row holds column names they decide which cell goes where
// (unknown columns such as "No" are ignored); otherwise cells are read in table order.
export function mapPaste(grid: string[][]): PasteResult {
  const empty = (): ItInput => Object.fromEntries(PASTE_FIELDS.map((f) => [f.key, ""])) as unknown as ItInput;
  if (grid.length === 0) return { rows: [], hasHeader: false, recognised: [], ignored: [] };

  const first = grid[0].map((c) => norm(c));
  const hits = first.filter((c) => PASTE_FIELDS.some((f) => f.aliases.includes(c))).length;
  const hasHeader = hits >= 3;

  const index = new Map<keyof ItInput, number>();
  const ignored: string[] = [];
  if (hasHeader) {
    grid[0].forEach((h, i) => {
      const f = PASTE_FIELDS.find((x) => x.aliases.includes(norm(h)) && !index.has(x.key));
      if (f) index.set(f.key, i);
      else if (clean(h)) ignored.push(clean(h));
    });
  } else {
    PASTE_FIELDS.forEach((f, i) => index.set(f.key, i));
  }

  const rows = (hasHeader ? grid.slice(1) : grid).map((cells) => {
    const r = empty();
    for (const [key, i] of index) r[key] = clean(cells[i]);
    r.ms365Email = r.ms365Email.toLowerCase();
    r.sophosEmail = r.sophosEmail.toLowerCase();
    r.idNumber = r.idNumber.replace(/[,\s]/g, "");
    r.status = canonical(r.status, STATUS_OPTIONS);
    r.hcStatus = canonical(r.hcStatus, HC_STATUS_OPTIONS);
    r.dateLicenseRemoval = toIsoDate(r.dateLicenseRemoval);
    return r;
  });

  return {
    rows,
    hasHeader,
    recognised: PASTE_FIELDS.filter((f) => index.has(f.key)).map((f) => f.header),
    ignored,
  };
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Same rules as the server, so mistakes show up before saving. Returns a message or null.
export function validatePasted(f: ItInput): string | null {
  if ((f.ms365Email && !EMAIL.test(f.ms365Email)) || (f.sophosEmail && !EMAIL.test(f.sophosEmail))) return "Invalid email";
  if (f.idNumber && !/^\d{1,9}$/.test(f.idNumber)) return "ID Number must be a whole number";
  if (f.status && !STATUS_OPTIONS.includes(f.status)) return `Status must be ${STATUS_OPTIONS.join(" / ")}`;
  if (f.hcStatus && !HC_STATUS_OPTIONS.includes(f.hcStatus)) return `Heartcount Status must be ${HC_STATUS_OPTIONS.join(" / ")}`;
  if (f.dateLicenseRemoval && (!/^\d{4}-\d{2}-\d{2}$/.test(f.dateLicenseRemoval) || Number.isNaN(new Date(`${f.dateLicenseRemoval}T00:00:00Z`).getTime()))) {
    return "Invalid Date License Removal";
  }
  if (!f.completeName && !composeCompleteName({ firstName: f.firstName, middleName: f.middleName, familyName: f.familyName })) {
    return "No name";
  }
  return null;
}
