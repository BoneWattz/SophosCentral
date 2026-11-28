"use client";

import { useMemo } from "react";
import DataTable, { type Column, type ExportConfig, type FilterDef } from "./DataTable";
import { OsIcon } from "./icons";
import { REASON_LABEL, type NoUserDevice } from "@/lib/recent";

const when = (iso: string | null) => (iso ? new Date(iso).toLocaleString() : "—");
const time = (iso: string | null) => (iso ? new Date(iso).getTime() : null);
const ixLabel = (s: string | undefined) => (s === "installed" ? "Installed" : s === "notInstalled" ? "Not installed" : "Unknown");

const columns: Column<NoUserDevice>[] = [
  { header: "Registered", render: (d) => when(d.registeredAt), sort: (d) => time(d.registeredAt) },
  { header: "Hostname", render: (d) => d.hostname, sort: (d) => d.hostname },
  {
    header: "OS",
    render: (d) => (
      <span className="os-cell">
        <OsIcon os={d.os} platform={d.platform} />
        {d.os}
      </span>
    ),
    sort: (d) => d.os,
  },
  {
    header: "Intercept X",
    render: (d) => (
      <span className={`badge ${d.interceptX?.status === "installed" ? "good" : d.interceptX?.status === "notInstalled" ? "bad" : ""}`}>
        {ixLabel(d.interceptX?.status)}
      </span>
    ),
    sort: (d) => ixLabel(d.interceptX?.status),
  },
  { header: "Health", render: (d) => <span className={`badge ${d.health}`}>{d.health}</span>, sort: (d) => d.health },
  {
    header: "Online",
    render: (d) => (d.online === null ? "—" : <span className={`badge ${d.online ? "good" : ""}`}>{d.online ? "Online" : "Offline"}</span>),
    sort: (d) => d.online,
  },
  { header: "Last seen", render: (d) => when(d.lastSeenAt), sort: (d) => time(d.lastSeenAt) },
  {
    header: "Reason",
    render: (d) => <span className={`badge ${d.reason === "none" ? "warn" : ""}`} style={{ textTransform: "none" }}>{REASON_LABEL[d.reason]}</span>,
    sort: (d) => REASON_LABEL[d.reason],
  },
];

const exportConfig: ExportConfig<NoUserDevice> = {
  fileName: "devices-without-user",
  columns: [
    { header: "Registered", value: (d) => (d.registeredAt ? new Date(d.registeredAt) : null), width: 20 },
    { header: "Hostname", value: (d) => d.hostname, width: 26 },
    { header: "OS", value: (d) => d.os, width: 22 },
    { header: "Serial number", value: (d) => d.serialNumber, width: 22 },
    { header: "Intercept X", value: (d) => ixLabel(d.interceptX?.status), width: 14 },
    { header: "Health", value: (d) => d.health, width: 12 },
    { header: "Online", value: (d) => (d.online === null ? null : d.online ? "Online" : "Offline"), width: 10 },
    { header: "Last seen", value: (d) => (d.lastSeenAt ? new Date(d.lastSeenAt) : null), width: 20 },
    { header: "Reason", value: (d) => REASON_LABEL[d.reason], width: 28 },
  ],
};

const searchText = (d: NoUserDevice) => [d.hostname, d.os, d.serialNumber, d.ip, d.health].filter(Boolean).join(" ");

// Devices that have no owner, newest registration first.
export default function NoUserDevicesTable({ rows, loading }: { rows: NoUserDevice[]; loading: boolean }) {
  const filters = useMemo<FilterDef<NoUserDevice>[]>(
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
        test: (d, v) => {
          if (!d.registeredAt) return false;
          const days = (Date.now() - new Date(d.registeredAt).getTime()) / 86_400_000;
          return v === "older" ? days > 90 : days <= Number(v);
        },
      },
      {
        key: "reason",
        label: "Reason",
        options: Object.entries(REASON_LABEL).map(([value, label]) => ({ value, label })),
        test: (d, v) => d.reason === v,
      },
      {
        key: "ix",
        label: "Intercept X",
        options: [
          { value: "installed", label: "Installed" },
          { value: "other", label: "Not installed / unknown" },
        ],
        test: (d, v) => (v === "installed") === (d.interceptX?.status === "installed"),
      },
      {
        key: "online",
        label: "Connection",
        options: [
          { value: "online", label: "Online" },
          { value: "offline", label: "Offline" },
        ],
        test: (d, v) => (v === "online" ? d.online === true : d.online === false),
      },
      {
        key: "os",
        label: "Operating system",
        multi: true,
        options: Array.from(new Set(rows.map((d) => d.os)))
          .sort((a, b) => a.localeCompare(b))
          .map((v) => ({ value: v, label: v })),
        test: (d, v) => d.os === v,
      },
    ],
    [rows]
  );

  return (
    <DataTable
      columns={columns}
      rows={rows}
      rowKey={(d) => d.id}
      searchText={searchText}
      searchPlaceholder="Search hostname, OS, serial or IP…"
      filters={filters}
      exportConfig={exportConfig}
      columnToggle
      pageSize={20}
      loading={loading}
      emptyText="Every device has a user"
    />
  );
}
