"use client";

import { useMemo } from "react";
import DataTable, { type Column, type ExportConfig, type FilterDef } from "./DataTable";
import { formatLongDate, type NewUserRow } from "@/lib/itMonitoring";

const dash = (v: string | number | null) => (v === null || v === "" ? "—" : v);

const columns: Column<NewUserRow>[] = [
  { header: "ID Number", render: (r) => dash(r.idNumber), sort: (r) => r.idNumber },
  { header: "Full Name", render: (r) => dash(r.fullName), sort: (r) => r.fullName },
  { header: "Email (MS 365)", render: (r) => dash(r.email), sort: (r) => r.email },
  { header: "Client", render: (r) => dash(r.clientName), sort: (r) => r.clientName },
  { header: "Position", render: (r) => dash(r.position), sort: (r) => r.position },
  { header: "Status", render: (r) => dash(r.status), sort: (r) => r.status },
  { header: "Registered", render: (r) => formatLongDate(r.addedAt), sort: (r) => r.addedAt },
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
    { header: "Registered", value: (r) => (r.addedAt ? new Date(r.addedAt) : null), width: 18 },
  ],
};

const searchText = (r: NewUserRow) => [r.idNumber, r.fullName, r.email, r.clientName, r.position].filter((v) => v !== null).join(" ");

export default function UsersWithoutEndpointTable({ rows, loading }: { rows: NewUserRow[]; loading: boolean }) {
  const filters = useMemo<FilterDef<NewUserRow>[]>(
    () => [
      {
        key: "client",
        label: "Client",
        multi: true,
        options: Array.from(new Set(rows.map((r) => r.clientName).filter((v): v is string => !!v)))
          .sort((a, b) => a.localeCompare(b))
          .map((v) => ({ value: v, label: v })),
        test: (r, v) => r.clientName === v,
      },
      {
        key: "status",
        label: "Status",
        multi: true,
        options: Array.from(new Set(rows.map((r) => r.status ?? "(none)")))
          .sort((a, b) => a.localeCompare(b))
          .map((v) => ({ value: v, label: v })),
        test: (r, v) => (r.status ?? "(none)") === v,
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
