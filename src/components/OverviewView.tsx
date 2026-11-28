"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import KpiCards, { type Kpi } from "./KpiCards";
import UsersWithoutEndpointTable from "./UsersWithoutEndpointTable";
import NoUserDevicesTable from "./NoUserDevicesTable";
import { IconAlert, IconCheckCircle, IconMonitor, IconShield, IconUser, IconXCircle } from "./icons";
import { useDevices } from "@/lib/useDevices";
import { useLicenses } from "@/lib/useLicenses";
import { lookupPerson, usePeople } from "@/lib/usePeople";
import { useItEmployees } from "@/lib/useItEmployees";
import { firstValue, groupByPerson, lowerEmail, ownerIndex } from "@/lib/itMonitoring";
import { useDirectoryUsers } from "@/lib/useDirectoryUsers";
import { devicesWithoutUser, usersWithoutEndpoint } from "@/lib/recent";
import { licenseStates, type LicenseState } from "@/lib/licenseStates";

const num = (n: number) => n.toLocaleString();

const HEALTH: Record<string, { tone: Kpi["tone"]; icon: Kpi["icon"]; label: string }> = {
  good: { tone: "green", icon: <IconCheckCircle size={84} />, label: "Good" },
  suspicious: { tone: "orange", icon: <IconAlert size={84} />, label: "Suspicious" },
  bad: { tone: "red", icon: <IconXCircle size={84} />, label: "Bad" },
  unknown: { tone: "slate", icon: <IconMonitor size={84} />, label: "Unknown" },
};

export default function OverviewView() {
  const devicesState = useDevices();
  const licensesState = useLicenses();
  const it = useItEmployees();
  const { data, loading, error, reload } = devicesState;
  const devices = useMemo(() => data?.devices ?? [], [data]);

  const userIds = useMemo(
    () => Array.from(new Set(devices.map((d) => d.userId).filter((id): id is string => !!id))),
    [devices]
  );
  const people = usePeople(userIds);
  const ready = !devicesState.loading && !people.loading && !it.loading;

  const sophosUsers = licensesState.licenses.find((l) => l.code === "CIXA-MSP");

  // Same estimate as the Finance - Endpoint report: one person (MS 365 email) = one licence.
  const calc = useMemo(() => {
    const list = groupByPerson(it.employees);
    const owner = ownerIndex(list);
    const ms365 = new Map<string, string | null>();
    for (const d of devices) {
      const sophosEmail = lookupPerson(d.userId)?.email ?? null;
      const i = owner.get(lowerEmail(sophosEmail) ?? "");
      ms365.set(d.id, i === undefined ? sophosEmail : firstValue(list[i], "ms365Email"));
    }
    const states = licenseStates(devices, (d) => (d.userId ? lowerEmail(ms365.get(d.id)) ?? `user:${d.userId}` : null));
    const count = (s: LicenseState) => devices.filter((d) => states.get(d.id) === s).length;

    // Candidates for the difference to Sophos' number.
    // 1. People with two or more Sophos accounts: counted once here (one MS 365 email), probably once per account by Sophos.
    const accounts = new Map<string, { email: string; users: Set<string>; hosts: string[] }>();
    for (const d of devices) {
      if (d.isServer || !d.userId || d.interceptX?.status !== "installed") continue;
      const email = lowerEmail(ms365.get(d.id));
      if (!email) continue;
      const a = accounts.get(email) ?? { email, users: new Set<string>(), hosts: [] };
      a.users.add(lowerEmail(lookupPerson(d.userId)?.email) ?? d.userId);
      a.hosts.push(d.hostname);
      accounts.set(email, a);
    }
    const merged = Array.from(accounts.values())
      .filter((a) => a.users.size > 1)
      .sort((a, b) => a.email.localeCompare(b.email))
      .map((a) => ({ email: a.email, accounts: Array.from(a.users).sort(), hosts: a.hosts.sort() }));
    // 2. Devices that are in Sophos but never counted.
    const names = (s: LicenseState) =>
      devices
        .filter((d) => states.get(d.id) === s)
        .map((d) => ({ host: d.hostname, who: lookupPerson(d.userId)?.email ?? null }))
        .sort((a, b) => a.host.localeCompare(b.host, undefined, { numeric: true }));
    return {
      counted: count("counted"),
      shared: count("shared"),
      noUser: count("noUser"),
      noIx: count("noIx"),
      server: count("server"),
      merged,
      noUserDevices: names("noUser"),
      noIxDevices: names("noIx"),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [devices, it.employees, people.version]);

  const withIx = devices.filter((d) => d.interceptX?.status === "installed");
  const notInstalled = devices.length - withIx.length;
  const distinctUsers = new Set(withIx.filter((d) => d.userId).map((d) => d.userId)).size;
  const diff = sophosUsers ? calc.counted - sophosUsers.count : null;

  // Right side: Users & Groups compared with the endpoints (one tab each).
  const [tab, setTab] = useState<"users" | "devices">("users");
  const dir = useDirectoryUsers();
  const newUsers = useMemo(() => usersWithoutEndpoint(dir.users, devices, it.employees), [dir.users, devices, it.employees]);
  const usersReady = !dir.loading && !it.loading && !devicesState.loading;
  const noUserDevices = useMemo(
    () => devicesWithoutUser(devices, dir.loading || dir.error ? null : new Set(dir.users.map((u) => u.id))),
    [devices, dir.users, dir.loading, dir.error]
  );

  const health = data?.summary.byHealth ?? {};
  const onlineOf = (list: typeof devices) => list.filter((d) => d.online === true).length;
  const pct = (n: number) => (devices.length ? `${((n / devices.length) * 100).toFixed(1)}%` : "—");

  const kpis: Kpi[] = [
    {
      label: "Enrolled devices",
      value: data ? data.summary.total : "—",
      tone: "blue",
      icon: <IconMonitor size={84} />,
      sub: <>in Sophos Central</>,
      footer: (
        <>
          Online <b>{num(onlineOf(devices))}</b>
          <span className="dot">·</span>
          Offline <b>{num(devices.filter((d) => d.online === false).length)}</b>
        </>
      ),
    },
    ...Object.entries(health).map(([key, count]) => {
      const h = HEALTH[key] ?? { tone: "slate" as const, icon: <IconMonitor size={84} />, label: key };
      return {
        label: `${h.label} health`,
        value: count,
        tone: h.tone,
        icon: h.icon,
        sub: <>{pct(count)} of the fleet</>,
        footer: (
          <>
            Online <b>{num(onlineOf(devices.filter((d) => d.health === key)))}</b>
            <span className="dot">·</span>
            Offline <b>{num(devices.filter((d) => d.health === key && d.online === false).length)}</b>
          </>
        ),
      } satisfies Kpi;
    }),
  ];

  const list = tab === "users" ? newUsers : noUserDevices;
  const total = list.length;

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Dashboard</h1>
          {data && <p className="muted">Last updated {new Date(data.fetchedAt).toLocaleString()}</p>}
        </div>
        <div className="actions">
          <button
            className="btn secondary"
            onClick={() => {
              reload();
              licensesState.reload();
              it.reload();
            }}
            disabled={loading}
          >
            {loading ? "Refreshing…" : "Refresh"}
          </button>
          <Link href="/dashboard/devices" className="btn" style={{ textDecoration: "none" }}>
            View all devices
          </Link>
        </div>
      </div>

      {error && <p className="error">{error}</p>}

      <KpiCards items={kpis} />

      <div className="dash-grid">
        <section className="card panel">
          <h2>
            <IconShield size={18} /> Sophos Endpoint
            <span className="nav-badge active" style={{ marginLeft: 0 }}>Active</span>
          </h2>

          <div className="sum-rows">
            <div className="sum-row">
              <span>Licences in use (Sophos)</span>
              <b>{sophosUsers ? num(sophosUsers.count) : licensesState.loading ? "…" : "—"}</b>
            </div>
            <div className="sum-row">
              <span>Devices with Intercept X</span>
              <b>{num(withIx.length)}</b>
            </div>
            <div className="sum-row">
              <span>Not installed / unknown</span>
              <b>{num(notInstalled)}</b>
            </div>
            <div className="sum-row">
              <span>Distinct users with Intercept X</span>
              <b>{num(distinctUsers)}</b>
            </div>
          </div>

          <div className="sum-sub">Discrepancy · active licence vs Finance - Endpoint</div>
          <div className="diff-box">
            {sophosUsers && ready ? (
              <>
                <span className="big" style={{ color: diff === 0 ? "var(--ok-text)" : "var(--warn-text)" }}>
                  {diff! > 0 ? "+" : ""}
                  {num(diff!)}
                </span>
                <span>
                  Sophos reports <b>{num(sophosUsers.count)}</b>, Finance - Endpoint estimates <b>{num(calc.counted)}</b>.
                </span>
              </>
            ) : (
              <span className="muted">Calculating…</span>
            )}
          </div>
          <div className="sum-rows">
            {(
              [
                ["Counted", calc.counted],
                ["Sharing a user's licence", calc.shared],
                ["Not counted: no user", calc.noUser],
                ["Not counted: no Intercept X", calc.noIx],
                ["Server licence (separate)", calc.server],
              ] as const
            ).map(([label, n]) => (
              <div className="sum-row" key={label}>
                <span>{label}</span>
                <b>{ready ? num(n) : "…"}</b>
              </div>
            ))}
          </div>
          {sophosUsers && ready && diff !== 0 && (
            <details className="why">
              <summary>Possible causes of the {diff! > 0 ? "+" : ""}{num(diff!)}</summary>
              <p className="muted">
                Sophos publishes no per-user detail, so the exact devices can&apos;t be named. These are the candidates:
              </p>

              <div className="sum-sub">
                {num(calc.merged.length)} people with two Sophos accounts ({diff! < 0 ? "Sophos probably counts both" : "counted once here"})
              </div>
              <ul className="why-list">
                {calc.merged.map((m) => (
                  <li key={m.email}>
                    <b>{m.email}</b>
                    <span className="muted"> accounts: {m.accounts.join(", ")}</span>
                    <br />
                    <span className="muted">devices: {m.hosts.join(", ")}</span>
                  </li>
                ))}
                {calc.merged.length === 0 && <li className="muted">None</li>}
              </ul>

              <div className="sum-sub">{num(calc.noUserDevices.length)} devices without a user (never counted)</div>
              <ul className="why-list">
                {calc.noUserDevices.map((d) => (
                  <li key={d.host}>{d.host}</li>
                ))}
                {calc.noUserDevices.length === 0 && <li className="muted">None</li>}
              </ul>

              <div className="sum-sub">{num(calc.noIxDevices.length)} devices with a user but no Intercept X (never counted)</div>
              <ul className="why-list">
                {calc.noIxDevices.map((d) => (
                  <li key={d.host}>
                    {d.host} <span className="muted">{d.who ?? ""}</span>
                  </li>
                ))}
                {calc.noIxDevices.length === 0 && <li className="muted">None</li>}
              </ul>

              <p className="muted">
                Sophos also appears to leave out users whose devices have been idle for months, which lowers its number. The two effects partly cancel out,
                so the net difference is small.
              </p>
            </details>
          )}
          <Link href="/dashboard/finance/endpoint" className="link-btn">
            Open Finance - Endpoint
          </Link>
        </section>

        <div className="dash-right">
          <div className="tabs" role="tablist">
            <button role="tab" aria-selected={tab === "users"} className={`tab${tab === "users" ? " active" : ""}`} onClick={() => setTab("users")}>
              Recently added users without Sophos ({usersReady ? num(newUsers.length) : "…"})
            </button>
            <button role="tab" aria-selected={tab === "devices"} className={`tab${tab === "devices" ? " active" : ""}`} onClick={() => setTab("devices")}>
              Recently added devices without user ({devicesState.loading ? "…" : num(noUserDevices.length)})
            </button>
          </div>
          {(dir.error || it.error) && <p className="error" style={{ marginBottom: 12 }}>{dir.error ?? it.error}</p>}
          {tab === "users" ? (
            <UsersWithoutEndpointTable rows={newUsers} loading={!usersReady} />
          ) : (
            <NoUserDevicesTable rows={noUserDevices} loading={devicesState.loading || dir.loading} />
          )}
          <p className="muted" style={{ fontSize: "0.75rem", marginTop: 8 }}>
            {tab === "users"
              ? "Users & Groups compared with the endpoints: Sophos Central users with no Intercept X device. Registered is when the user was added to Sophos Central."
              : "Devices with no user assigned, or whose user is not in Users & Groups, newest registration first."}
          </p>
        </div>
      </div>
    </>
  );
}
