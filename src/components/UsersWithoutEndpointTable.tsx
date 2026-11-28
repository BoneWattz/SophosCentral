"use client";

import { useMemo } from "react";
import DataTable, { type Column, type ExportConfig, type FilterDef } from "./DataTable";
import { formatLongDate } from "@/lib/itMonitoring";

// A person from GT - IT Monitoring who has no Sophos device with Intercept X installed.
export interface NewUserRow {
  key: string;
  idNumber: number | null;
  fullName: string | null;
  email: string | null; // MS 365 email
  clientName: string | null;
  position: string | null;
  status: string | null;
  addedAt: string | null; // ISO timestamp the record was added
}

const dash = (v: string | number | null) => (v === null || v === "" ? "—" : v);
const day = (iso: string | null) => (iso ? iso.slice(0, 10) : null);

const columns: Column<NewUserRow>[] = [
  { header: "ID Number", render: (r) => dash(r.idNumber), sort: (r) => r.idNumber },
  { header: "Full Name", render: (r) => dash(r.fullName), sort: (r) => r.fullName },
  { header: "Email (MS 365)", render: (r) => dash(r.email), sort: (r) => r.email },
  { header: "Client", render: (r) => dash(r.clientName), sort: (r) => r.clientName },
  { header: "Position", render: (r) => dash(r.position), sort: (r) => r.position },
  { header: "Status", render: (r) => dash(r.status), sort: (r) => r.status },
  { header: "Added", render: (r) => formatLongDate(day(r.addedAt)), sort: (r) => r.addedAt },
];

const exportConfig: ExportConfig<NewUserRow> = {
  fileName: "users-without-sophos-endpoint",
  columns: [
    { header: "ID Number", value: (r) => r.idNumber, width: 12 },
    { header: "Name", value: (r) => r.fullName, width: 32 },
    { header: "Email", value: (r) => r.email, width: 34 },
    { header: "Client", value: (r) => r.clientName, width: 30 },
    { header: "Position", value: (r) => r.position, width: 28 },
    { header: "Status", value: (r) => r.status, width: 12 },
    { header: "Added", value: (r) => (r.addedAt ? new Date(r.addedAt) : null), width: 18 },
  ],
};

const searchText = (r: NewUserRow) => [r.idNumber, r.fullName, r.email, r.clientName, r.position].filter((v) => v !== null).join(" ");

export default function UsersWithoutEndpointTable({ rows, loading }: { rows: NewUserRow[]; loading: boolean }) {
  const filters = useMemo<FilterDef<NewUserRow>[]>(
    () => [
      {
        key: "added",
        label: "Added",
        options: [
          { value: "7", label: "Within 7 days" },
          { value: "30", label: "Within 30 days" },
          { value: "90", label: "Within 90 days" },
        ],
        test: (r, v) => !!r.addedAt && (Date.now() - new Date(r.addedAt).getTime()) / 86_400_000 <= Number(v),
      },
      {
        key: "client",
        label: "Client",
        multi: true,
        options: Array.from(new Set(rows.map((r) => r.clientName).filter((v): v is string => !!v)))
          .sort((a, b) => a.localeCompare(b))
          .map((v) => ({ value: v, label: v })),
        test: (r, v) => r.clientName === v,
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
      searchPlaceholder="Search ID, name, email, client or position…"
      filters={filters}
      exportConfig={exportConfig}
      columnToggle
      loading={loading}
      emptyText="Every active user has a Sophos device"
    />
  );
}
