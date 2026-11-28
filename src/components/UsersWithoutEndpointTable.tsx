"use client";

import { useMemo } from "react";
import DataTable, { type Column, type ExportConfig, type FilterDef } from "./DataTable";
import type { NewUserRow } from "@/lib/recent";

const dash = (v: string | number | null) => (v === null || v === "" ? "—" : v);
const when = (iso: string | null) => (iso ? new Date(iso).toLocaleString() : "—");

const columns: Column<NewUserRow>[] = [
  { header: "Registered", render: (r) => when(r.registeredAt), sort: (r) => (r.registeredAt ? new Date(r.registeredAt).getTime() : null) },
  { header: "Name", render: (r) => dash(r.name), sort: (r) => r.name },
  { header: "Email", render: (r) => dash(r.email), sort: (r) => r.email },
  { header: "ID Number", render: (r) => dash(r.idNumber), sort: (r) => r.idNumber },
  { header: "Client", render: (r) => dash(r.client), sort: (r) => r.client },
  {
    header: "Groups",
    render: (r) =>
      r.groups.length ? (
        <>
          {r.groups.slice(0, 2).map((g) => (
            <span key={g} className="badge" style={{ marginRight: 4 }}>
              {g}
            </span>
          ))}
          {r.groups.length > 2 && <span className="muted">+{r.groups.length - 2}</span>}
        </>
      ) : (
        "—"
      ),
    sort: (r) => r.groups.join(", "),
  },
  {
    header: "Note",
    render: (r) =>
      r.otherAccount ? (
        <span className="badge warn" style={{ textTransform: "none" }} title="This person has another Sophos account that has Intercept X">
          Has another account
        </span>
      ) : !r.inIt ? (
        <span className="badge" style={{ textTransform: "none" }} title="Not found in GT - IT Monitoring">
          Not in IT Monitoring
        </span>
      ) : (
        "—"
      ),
    sort: (r) => (r.otherAccount ? "Has another account" : r.inIt ? "" : "Not in IT Monitoring"),
  },
];

const exportConfig: ExportConfig<NewUserRow> = {
  fileName: "users-without-sophos-endpoint",
  columns: [
    { header: "Registered", value: (r) => (r.registeredAt ? new Date(r.registeredAt) : null), width: 20 },
    { header: "Name", value: (r) => r.name, width: 32 },
    { header: "Email", value: (r) => r.email, width: 34 },
    { header: "ID Number", value: (r) => r.idNumber, width: 12 },
    { header: "Client", value: (r) => r.client, width: 30 },
    { header: "Groups", value: (r) => r.groups.join("; "), width: 30 },
    { header: "Has another account with Intercept X", value: (r) => (r.otherAccount ? "Yes" : "No"), width: 22 },
    { header: "In GT - IT Monitoring", value: (r) => (r.inIt ? "Yes" : "No"), width: 20 },
  ],
};

const searchText = (r: NewUserRow) => [r.name, r.email, r.idNumber, r.client, r.groups.join(" ")].filter((v) => v !== null && v !== "").join(" ");

// Sophos Central users (Users & Groups) with no Intercept X device, newest first.
export default function UsersWithoutEndpointTable({ rows, loading }: { rows: NewUserRow[]; loading: boolean }) {
  const filters = useMemo<FilterDef<NewUserRow>[]>(
    () => [
      {
        key: "registered",
        label: "Registered",
        options: [
          { value: "7", label: "Within 7 days" },
          { value: "30", label: "Within 30 days" },
          { value: "90", label: "Within 90 days" },
          { value: "older", label: "Older than 90 days" },
        ],
        test: (r, v) => {
          if (!r.registeredAt) return false;
          const days = (Date.now() - new Date(r.registeredAt).getTime()) / 86_400_000;
          return v === "older" ? days > 90 : days <= Number(v);
        },
      },
      {
        key: "group",
        label: "Group",
        multi: true,
        options: [
          { value: "__none", label: "(no group)" },
          ...Array.from(new Set(rows.flatMap((r) => r.groups)))
            .sort((a, b) => a.localeCompare(b))
            .map((v) => ({ value: v, label: v })),
        ],
        test: (r, v) => (v === "__none" ? r.groups.length === 0 : r.groups.includes(v)),
      },
      {
        key: "client",
        label: "Client",
        multi: true,
        options: Array.from(new Set(rows.map((r) => r.client).filter((v): v is string => !!v)))
          .sort((a, b) => a.localeCompare(b))
          .map((v) => ({ value: v, label: v })),
        test: (r, v) => r.client === v,
      },
      {
        key: "it",
        label: "GT - IT Monitoring",
        options: [
          { value: "in", label: "Found in IT Monitoring" },
          { value: "out", label: "Not in IT Monitoring" },
        ],
        test: (r, v) => (v === "in") === r.inIt,
      },
      {
        key: "other",
        label: "Other account",
        options: [
          { value: "yes", label: "Has another account with Intercept X" },
          { value: "no", label: "No other account" },
        ],
        test: (r, v) => (v === "yes") === r.otherAccount,
      },
    ],
    [rows]
  );

  return (
    <DataTable
      columns={columns}
      rows={rows}
      rowKey={(r) => r.key}
      searchText={searchText}
      searchPlaceholder="Search name, email, ID number, client or group…"
      filters={filters}
      exportConfig={exportConfig}
      columnToggle
      pageSize={20}
      loading={loading}
      emptyText="Every Sophos Central user has an Intercept X device"
    />
  );
}
