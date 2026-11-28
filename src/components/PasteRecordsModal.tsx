"use client";

import { useMemo, useState } from "react";
import type { ItRow } from "@/lib/itMonitoring";
import { PASTE_FIELDS, mapPaste, parseTsv, validatePasted } from "@/lib/pasteParse";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function readJson(res: Response): Promise<any> {
  try {
    return await res.json();
  } catch {
    return { error: `Server error (HTTP ${res.status}). Check the Netlify function logs.` };
  }
}

type RowState = { kind: "ok" } | { kind: "skip"; why: string } | { kind: "error"; why: string };

// Paste rows copied from Excel / Google Sheets, check them, and save them all at once.
export default function PasteRecordsModal({
  existing,
  onClose,
  onSaved,
}: {
  existing: ItRow[];
  onClose: () => void;
  onSaved: (rows: ItRow[]) => void;
}) {
  const [text, setText] = useState("");
  const [skipExisting, setSkipExisting] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const parsed = useMemo(() => mapPaste(parseTsv(text)), [text]);

  const states = useMemo<RowState[]>(() => {
    const known = new Set(existing.map((r) => r.ms365Email?.toLowerCase()).filter((v): v is string => !!v));
    const seen = new Set<string>();
    return parsed.rows.map((r) => {
      const bad = validatePasted(r);
      if (bad) return { kind: "error", why: bad };
      const email = r.ms365Email;
      if (email && seen.has(email)) return { kind: "skip", why: "Repeated in the paste" };
      if (email) seen.add(email);
      if (skipExisting && email && known.has(email)) return { kind: "skip", why: "Already in the table" };
      return { kind: "ok" };
    });
  }, [parsed.rows, existing, skipExisting]);

  const ok = states.filter((s) => s.kind === "ok").length;
  const errors = states.filter((s) => s.kind === "error").length;
  const skipped = states.filter((s) => s.kind === "skip").length;

  async function copyHeaders() {
    try {
      await navigator.clipboard.writeText(PASTE_FIELDS.map((f) => f.header).join("\t"));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Couldn't copy to the clipboard.");
    }
  }

  async function save() {
    setSaving(true);
    setError(null);
    try {
      const rows = parsed.rows.filter((_, i) => states[i].kind === "ok");
      const res = await fetch("/api/it-monitoring", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rows }),
      });
      const body = await readJson(res);
      if (!res.ok) {
        setError(body.error ?? "Failed to save the records");
        return;
      }
      onSaved(body.rows);
    } catch {
      setError("Could not reach the server. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="overlay" onClick={onClose}>
      <div className="card modal wide" style={{ maxWidth: 1100, width: "min(1100px, 96vw)" }} onClick={(e) => e.stopPropagation()}>
        <h2>Paste from spreadsheet</h2>
        <p className="muted">
          Copy rows in Excel or Google Sheets, then paste them below. Include the header row (copied from the sheet) and the columns can be in any order;
          without it, the columns are read in this order: {PASTE_FIELDS.map((f) => f.header).join(", ")}.{" "}
          <button type="button" className="link-btn" onClick={copyHeaders}>
            {copied ? "Copied" : "Copy the header row"}
          </button>
        </p>

        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste here (Ctrl+V)…"
          rows={6}
          style={{ width: "100%", fontFamily: "ui-monospace, Consolas, monospace", fontSize: "0.8rem", whiteSpace: "pre" }}
          autoFocus
        />

        {parsed.rows.length > 0 && (
          <>
            <p className="muted">
              {parsed.hasHeader ? `Header found: ${parsed.recognised.length} columns recognised` : "No header row found: reading columns in table order"}
              {parsed.ignored.length > 0 && ` · ignored: ${parsed.ignored.join(", ")}`}
            </p>
            <p>
              <strong>{ok}</strong> ready to add
              {skipped > 0 && <> · {skipped} skipped</>}
              {errors > 0 && (
                <>
                  {" "}
                  · <span style={{ color: "var(--bad-text)" }}>{errors} with errors (fix them in the sheet and paste again)</span>
                </>
              )}
            </p>
            <label className="per-page" style={{ alignSelf: "flex-start" }}>
              <input type="checkbox" checked={skipExisting} onChange={(e) => setSkipExisting(e.target.checked)} style={{ width: "auto" }} />
              Skip rows whose MS 365 email is already in the table
            </label>

            <div className="table-wrap" style={{ maxHeight: 300, overflow: "auto" }}>
              <table>
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Result</th>
                    <th>ID Number</th>
                    <th>Complete Name</th>
                    <th>MS 365 Email</th>
                    <th>Sophos Email</th>
                    <th>Client</th>
                    <th>Position</th>
                    <th>Status</th>
                    <th>HC Status</th>
                  </tr>
                </thead>
                <tbody>
                  {parsed.rows.slice(0, 200).map((r, i) => {
                    const s = states[i];
                    return (
                      <tr key={i}>
                        <td>{i + 1}</td>
                        <td>
                          {s.kind === "ok" ? (
                            <span className="badge good">Add</span>
                          ) : s.kind === "skip" ? (
                            <span className="badge warn">{s.why}</span>
                          ) : (
                            <span className="badge bad" style={{ textTransform: "none" }}>{s.why}</span>
                          )}
                        </td>
                        <td>{r.idNumber || "—"}</td>
                        <td>{r.completeName || [r.firstName, r.middleName, r.familyName].filter(Boolean).join(" ") || "—"}</td>
                        <td>{r.ms365Email || "—"}</td>
                        <td>{r.sophosEmail || "—"}</td>
                        <td>{r.clientName || "—"}</td>
                        <td>{r.position || "—"}</td>
                        <td>{r.status || "—"}</td>
                        <td>{r.hcStatus || "—"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {parsed.rows.length > 200 && <p className="muted">Showing the first 200 of {parsed.rows.length} rows. All of them are saved.</p>}
          </>
        )}

        {error && <p className="error">{error}</p>}
        <div className="row">
          <button type="button" className="btn secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="btn" disabled={saving || ok === 0 || errors > 0} onClick={save}>
            {saving ? "Saving…" : `Add ${ok} record${ok === 1 ? "" : "s"}`}
          </button>
        </div>
      </div>
    </div>
  );
}
