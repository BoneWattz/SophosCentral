"use client";

import { useMemo, useState } from "react";
import DataTable, { type Column, type ExportConfig, type FilterDef } from "./DataTable";
import KpiCards from "./KpiCards";
import UsersWithoutEndpointTable, { type NewUserRow } from "./UsersWithoutEndpointTable";
import { IconCheckCircle, IconMonitor, IconShield, IconUser, IconXCircle, OsIcon } from "./icons";
import { useDevices, type Device } from "@/lib/useDevices";
import { useLicenses } from "@/lib/useLicenses";
import { lookupPerson, usePeople } from "@/lib/usePeople";
import { useNinja, type NinjaStatus } from "@/lib/useNinja";
import { useItEmployees } from "@/lib/useItEmployees";
import { firstValue, groupByPerson, lowerEmail, ownerIndex } from "@/lib/itMonitoring";

// A device plus its owner's email and group from the Sophos directory (loaded after the table appears).
type EndpointRow = Device & {
  email: string | null;
  groups: string[];
  personPending: boolean; // owner known but email/group not loaded yet
  ninja: NinjaStatus; // null = not known (NinjaOne not connected or still loading)
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
// "2026, Nov 2"
const shortDate = (iso: string | null) => {
  if (!iso) return null;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : `${d.getFullYear()}, ${MONTHS[d.getMonth()]} ${d.getDate()}`;
};
const ninjaLabel = (n: NinjaStatus) =>
  n === null ? "" : n.state === "online" ? "Online" : n.state === "offline" ? "Offline" : "Not existing";

const installLabel = (status: string | undefined) =>
  status === "installed" ? "Installed" : status === "notInstalled" ? "Not installed" : "Unknown";
const installClass = (status: string | undefined) =>
  status === "installed" ? "good" : status === "notInstalled" ? "bad" : "";

const fmtDate = (iso: string | null) => (iso ? new Date(iso).toLocaleString() : "—");
const timestamp = (iso: string | null) => (iso ? new Date(iso).getTime() : null);
const toDate = (iso: string | null) => (iso ? new Date(iso) : null);

const columns: Column<EndpointRow>[] = [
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
  { header: "User", render: (d) => d.user ?? "—", sort: (d) => d.user },
  {
    header: "Email",
    render: (d) => d.email ?? (d.personPending ? <span className="muted">…</span> : "—"),
    sort: (d) => d.email,
  },
  {
    header: "Group",
    render: (d) =>
      d.groups.length ? (
        d.groups.map((g) => (
          <span key={g} className="badge" style={{ marginRight: 4 }}>
            {g}
          </span>
        ))
      ) : d.personPending ? (
        <span className="muted">…</span>
      ) : (
        "—"
      ),
    sort: (d) => d.groups.join(", "),
  },
  { header: "Intercept X version", render: (d) => d.interceptX?.version ?? "—", sort: (d) => d.interceptX?.version },
  {
    header: "Intercept X",
    render: (d) => (
      <span className={`badge ${installClass(d.interceptX?.status)}`}>{installLabel(d.interceptX?.status)}</span>
    ),
    sort: (d) => installLabel(d.interceptX?.status),
  },
  { header: "Health", render: (d) => <span className={`badge ${d.health}`}>{d.health}</span>, sort: (d) => d.health },
  {
    header: "Online",
    render: (d) =>
      d.online === null ? "—" : <span className={`badge ${d.online ? "good" : ""}`}>{d.online ? "Online" : "Offline"}</span>,
    sort: (d) => d.online,
  },
  {
    header: "NinjaOne",
    render: (d) => {
      const n = d.ninja;
      if (n === null) return <span className="muted">—</span>;
      if (n.state === "missing")
        return (
          <span className="tone-badge missing">
            <span className="l">Not existing</span>
          </span>
        );
      const date = shortDate(n.lastContact);
      return (
        <span className={`tone-badge ${n.state}`} title={n.lastContact ? `Last contact ${new Date(n.lastContact).toLocaleString()}` : undefined}>
          <span className="l">{ninjaLabel(n)}</span>
          {date && <span className="r">{date}</span>}
        </span>
      );
    },
    sort: (d) => ninjaLabel(d.ninja),
  },
  { header: "Registered", render: (d) => fmtDate(d.registeredAt), sort: (d) => timestamp(d.registeredAt) },
  { header: "Last seen", render: (d) => fmtDate(d.lastSeenAt), sort: (d) => timestamp(d.lastSeenAt) },
];

const searchText = (d: EndpointRow) =>
  [d.hostname, d.user, d.email, d.groups.join(" "), d.os, d.interceptX?.version, d.serialNumber]
    .filter(Boolean)
    .join(" ");

// What the Excel file contains: the table's columns plus serial number, with real dates.
const exportColumns: ExportConfig<EndpointRow>["columns"] = [
  { header: "Hostname", value: (d) => d.hostname, width: 24 },
  { header: "Serial number", value: (d) => d.serialNumber, width: 22 },
  { header: "OS", value: (d) => d.os, width: 22 },
  { header: "User", value: (d) => d.user, width: 28 },
  { header: "Email", value: (d) => d.email, width: 32 },
  { header: "Group", value: (d) => d.groups.join("; "), width: 26 },
  { header: "Intercept X version", value: (d) => d.interceptX?.version, width: 20 },
  { header: "Intercept X", value: (d) => installLabel(d.interceptX?.status), width: 14 },
  { header: "Health", value: (d) => d.health, width: 12 },
  { header: "Online", value: (d) => (d.online === null ? null : d.online ? "Online" : "Offline"), width: 10 },
  { header: "NinjaOne", value: (d) => ninjaLabel(d.ninja) || null, width: 14 },
  { header: "NinjaOne last contact", value: (d) => (d.ninja && d.ninja.state !== "missing" ? toDate(d.ninja.lastContact) : null), width: 20 },
  { header: "Registered", value: (d) => toDate(d.registeredAt), width: 18 },
  { header: "Last seen", value: (d) => toDate(d.lastSeenAt), width: 18 },
];

const distinct = (values: string[]) => Array.from(new Set(values)).sort((a, b) => a.localeCompare(b));
const toOptions = (values: string[]) => values.map((v) => ({ value: v, label: v }));

export default function EndpointView() {
  const devicesState = useDevices();
  const licensesState = useLicenses();
  const devices = useMemo(() => devicesState.data?.devices ?? [], [devicesState.data]);
  const license = licensesState.licenses.find((l) => l.code === "CIXA-MSP");

  const userIds = useMemo(
    () => Array.from(new Set(devices.map((d) => d.userId).filter((id): id is string => !!id))),
    [devices]
  );
  const people = usePeople(userIds);
  const ninja = useNinja();
  const it = useItEmployees();

  // Re-built each time a batch of emails/groups arrives (people.version changes).
  const rows = useMemo<EndpointRow[]>(
    () =>
      devices.map((d) => {
        const p = lookupPerson(d.userId);
        return {
          ...d,
          email: p?.email ?? null,
          groups: p?.groups ?? [],
          personPending: !!d.userId && p === undefined,
          ninja: ninja.lookup(d.hostname),
        };
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [devices, people.version, ninja.lookup]
  );

  const installed = devices.filter((d) => d.interceptX?.status === "installed").length;
  const notInstalled = devices.filter((d) => d.interceptX?.status !== "installed").length;
  const distinctUsers = new Set(
    devices.filter((d) => d.interceptX?.status === "installed" && d.userId).map((d) => d.userId)
  ).size;

  // Breakdowns shown in the footer of each summary card.
  const withIx = devices.filter((d) => d.interceptX?.status === "installed");
  const num = (n: number) => n.toLocaleString();
  const onlineCount = (list: Device[]) => list.filter((d) => d.online === true).length;
  const offlineCount = (list: Device[]) => list.filter((d) => d.online === false).length;
  const servers = (list: Device[]) => list.filter((d) => d.isServer).length;
  const notInstalledOnly = devices.filter((d) => d.interceptX?.status === "notInstalled").length;
  const unknownIx = notInstalled - notInstalledOnly;

  const filters =useMemo<FilterDef<EndpointRow>[]>(
    () => [
      {
        key: "install",
        label: "Intercept X status",
        options: [
          { value: "installed", label: "Installed" },
          { value: "notInstalled", label: "Not installed / unknown" },
        ],
        test: (d, v) => (v === "installed") === (d.interceptX?.status === "installed"),
      },
      {
        key: "group",
        label: "Group",
        options: [{ value: "__none", label: "(no group)" }, ...toOptions(distinct(rows.flatMap((d) => d.groups)))],
        test: (d, v) => (v === "__none" ? d.groups.length === 0 && !d.personPending : d.groups.includes(v)),
      },
      {
        key: "version",
        label: "Version",
        options: toOptions(distinct(rows.map((d) => d.interceptX?.version ?? "")).filter(Boolean)),
        test: (d, v) => d.interceptX?.version === v,
      },
      {
        key: "platform",
        label: "Platform",
        options: toOptions(distinct(rows.map((d) => d.platform))),
        test: (d, v) => d.platform === v,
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
        key: "ninja",
        label: "NinjaOne",
        multi: true,
        options: [
          { value: "online", label: "Online" },
          { value: "offline", label: "Offline" },
          { value: "missing", label: "Not existing" },
        ],
        test: (d, v) => d.ninja?.state === v,
      },
      {
        key: "registered",
        label: "Registered",
        options: [
          { value: "7d", label: "Within 7 days" },
          { value: "30d", label: "Within 30 days" },
          { value: "90d", label: "Within 90 days" },
          { value: "older", label: "Older than 90 days" },
        ],
        test: (d, v) => {
          if (!d.registeredAt) return false;
          const days = (Date.now() - new Date(d.registeredAt).getTime()) / 86_400_000;
          return v === "older" ? days > 90 : days <= Number.parseInt(v, 10);
        },
      },
    ],
    [rows]
  );

  // "Without email": no owner on the device, or the owner has no email in the Sophos directory.
  // Only counted once emails have finished loading, otherwise devices still waiting would be included.
  const [tab, setTab] = useState<"all" | "noEmail" | "newUsers">("all");
  const noEmailRows = useMemo(() => rows.filter((d) => !d.email && !d.personPending), [rows]);
  const emailsReady = !people.loading;

  // People from GT - IT Monitoring (newest record first) who have no Sophos device with Intercept X installed.
  // Left out: records marked Deleted, HC status Resigned, or with a licence removal date.
  const newUserRows = useMemo<NewUserRow[]>(() => {
    const group = groupByPerson(it.employees);
    const owner = ownerIndex(group);
    const covered = new Set<number>();
    for (const d of rows) {
      if (d.interceptX?.status !== "installed") continue;
      const i = d.email ? owner.get(lowerEmail(d.email) ?? "") : undefined;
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
    return out;
  }, [it.employees, rows]);
  const newUsersReady = emailsReady && !it.loading && !devicesState.loading;
  const tableRows = tab === "noEmail" ? noEmailRows : rows;

  const exportConfig = useMemo<ExportConfig<EndpointRow>>(
    () => ({
      fileName: tab === "noEmail" ? "sophos-endpoint-no-email" : "sophos-endpoint",
      columns: exportColumns,
      // Emails and groups arrive after the table; wait so the file isn't missing them.
      disabledReason:
        people.loading || ninja.loading ? "Still loading emails, groups and NinjaOne status. Export will be ready in a moment." : undefined,
    }),
    [people.loading, ninja.loading, tab]
  );

  const loading = devicesState.loading || licensesState.loading;
  const error = devicesState.error ?? licensesState.error;

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Sophos Endpoint</h1>
          <p className="muted">Intercept X Advanced licences and protected devices</p>
        </div>
        <div className="actions">
          <button
            className="btn"
            disabled={loading}
            onClick={() => {
              devicesState.reload();
              licensesState.reload();
              ninja.reload();
              it.reload();
            }}
          >
            {loading ? "Refreshing…" : "Refresh"}
          </button>
        </div>
      </div>

      {error && <p className="error" style={{ marginBottom: 12 }}>{error}</p>}
      {people.failed > 0 && !people.loading && (
        <p className="error" style={{ marginBottom: 12 }}>
          Couldn&apos;t load the email and group for {people.failed.toLocaleString()} users.{" "}
          <button className="link-btn" onClick={people.retry}>
            Retry
          </button>
        </p>
      )}

      {ninja.error && ninja.configured && (
        <p className="error" style={{ marginBottom: 12 }}>
          NinjaOne: {ninja.error}{" "}
          <button className="link-btn" onClick={ninja.reload}>
            Retry
          </button>
        </p>
      )}
      {!ninja.configured && !ninja.loading && (
        <p className="muted" style={{ marginBottom: 12 }}>
          NinjaOne isn&apos;t connected, so the NinjaOne column is empty. Add NINJAONE_CLIENT_ID, NINJAONE_CLIENT_SECRET and NINJAONE_BASE_URL to the
          environment variables.
        </p>
      )}

      <KpiCards
        items={[
          {
            label: "Sophos Endpoint (Intercept X Advanced)",
            value: license ? license.count : licensesState.loading ? "…" : "—",
            tone: "blue",
            icon: <IconShield size={84} />,
          },
          {
            label: "Devices with Intercept X",
            value: installed,
            tone: "teal",
            icon: <IconCheckCircle size={84} />,
            sub: (
              <>
                <b>{num(onlineCount(withIx))}</b> online
              </>
            ),
            footer: (
              <>
                Computers <b>{num(withIx.length - servers(withIx))}</b>
                <span className="dot">·</span>
                Servers <b>{num(servers(withIx))}</b>
              </>
            ),
          },
          {
            label: "Not installed / unknown",
            value: notInstalled,
            tone: "orange",
            icon: <IconXCircle size={84} />,
            sub: <>need attention</>,
            footer: (
              <>
                Not installed <b>{num(notInstalledOnly)}</b>
                <span className="dot">·</span>
                Unknown <b>{num(unknownIx)}</b>
              </>
            ),
          },
          {
            label: "Distinct users",
            value: distinctUsers,
            tone: "purple",
            icon: <IconUser size={84} />,
            sub: <>with Intercept X</>,
            footer: (
              <>
                With email <b>{emailsReady ? num(rows.filter((d) => d.interceptX?.status === "installed" && d.email).reduce((s, d) => s.add(d.userId), new Set<string | null>()).size) : "…"}</b>
              </>
            ),
          },
          {
            label: "Total devices",
            value: devices.length,
            tone: "slate",
            icon: <IconMonitor size={84} />,
            sub: <>enrolled in Sophos Central</>,
            footer: (
              <>
                Online <b>{num(onlineCount(devices))}</b>
                <span className="dot">·</span>
                Offline <b>{num(offlineCount(devices))}</b>
              </>
            ),
          },
        ]}
      />

      <div className="tabs" role="tablist">
        <button role="tab" aria-selected={tab === "all"} className={`tab${tab === "all" ? " active" : ""}`} onClick={() => setTab("all")}>
          All devices ({rows.length.toLocaleString()})
        </button>
        <button
          role="tab"
          aria-selected={tab === "noEmail"}
          className={`tab${tab === "noEmail" ? " active" : ""}`}
          onClick={() => setTab("noEmail")}
        >
          Devices without email ({emailsReady ? noEmailRows.length.toLocaleString() : "…"})
        </button>
        <button
          role="tab"
          aria-selected={tab === "newUsers"}
          className={`tab${tab === "newUsers" ? " active" : ""}`}
          onClick={() => setTab("newUsers")}
          title="People in GT - IT Monitoring with no Sophos device that has Intercept X installed, newest first"
        >
          Recently added users without Sophos Endpoint ({newUsersReady ? newUserRows.length.toLocaleString() : "…"})
        </button>
      </div>

      {tab === "newUsers" ? (
        <>
          {it.error && <p className="error" style={{ marginBottom: 12 }}>{it.error}</p>}
          <UsersWithoutEndpointTable rows={newUserRows} loading={!newUsersReady} />
        </>
      ) : (
        <DataTable
          columns={columns}
          rows={tableRows}
          rowKey={(d) => d.id}
          searchText={searchText}
          searchPlaceholder="Search hostname, user, email, group, OS or version…"
          filters={filters}
          exportConfig={exportConfig}
          columnToggle
          loading={devicesState.loading || (tab === "noEmail" && !emailsReady)}
          emptyText={tab === "noEmail" ? "Every device has an email" : "No devices found"}
        />
      )}
    </>
  );
}
