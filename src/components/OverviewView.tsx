"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import KpiCards, { type Kpi } from "./KpiCards";
import { IconAlert, IconCheckCircle, IconMonitor, IconShield, IconUser, IconXCircle, OsIcon } from "./icons";
import { useDevices } from "@/lib/useDevices";
import { useLicenses } from "@/lib/useLicenses";
import { lookupPerson, usePeople } from "@/lib/usePeople";
import { useItEmployees } from "@/lib/useItEmployees";
import { firstValue, formatLongDate, groupByPerson, lowerEmail, ownerIndex, usersWithoutIx } from "@/lib/itMonitoring";
import { licenseStates, type LicenseState } from "@/lib/licenseStates";

const num = (n: number) => n.toLocaleString();
const PAGE = 10;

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

  // Right panel: two lists, one tab each.
  const [tab, setTab] = useState<"users" | "devices">("users");
  const [shown, setShown] = useState(PAGE);
  const newUsers = useMemo(
    () => usersWithoutIx(it.employees, withIx.map((d) => lookupPerson(d.userId)?.email)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [it.employees, devices, people.version]
  );
  const noUserDevices = useMemo(
    () =>
      devices
        .filter((d) => !d.userId)
        .sort((a, b) => (b.registeredAt ? new Date(b.registeredAt).getTime() : 0) - (a.registeredAt ? new Date(a.registeredAt).getTime() : 0)),
    [devices]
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

        <section className="card panel">
          <div className="tabs" role="tablist">
            <button
              role="tab"
              aria-selected={tab === "users"}
              className={`tab${tab === "users" ? " active" : ""}`}
              onClick={() => {
                setTab("users");
                setShown(PAGE);
              }}
            >
              Recently added users without Sophos ({ready ? num(newUsers.length) : "…"})
            </button>
            <button
              role="tab"
              aria-selected={tab === "devices"}
              className={`tab${tab === "devices" ? " active" : ""}`}
              onClick={() => {
                setTab("devices");
                setShown(PAGE);
              }}
            >
              Recently added devices without user ({devicesState.loading ? "…" : num(noUserDevices.length)})
            </button>
          </div>

          <div className="table-wrap">
            {tab === "users" ? (
              <table>
                <thead>
                  <tr>
                    <th>ID Number</th>
                    <th>Full Name</th>
                    <th>Email (MS 365)</th>
                    <th>Client</th>
                    <th>Registered</th>
                  </tr>
                </thead>
                <tbody>
                  {!ready ? (
                    <tr><td colSpan={5} className="empty">Loading…</td></tr>
                  ) : newUsers.length === 0 ? (
                    <tr><td colSpan={5} className="empty">Every active user has a Sophos device</td></tr>
                  ) : (
                    newUsers.slice(0, shown).map((u) => (
                      <tr key={u.key}>
                        <td>{u.idNumber ?? "—"}</td>
                        <td>{u.fullName ?? "—"}</td>
                        <td>{u.email ?? "—"}</td>
                        <td>{u.clientName ?? "—"}</td>
                        <td>{formatLongDate(u.addedAt)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            ) : (
              <table>
                <thead>
                  <tr>
                    <th>Hostname</th>
                    <th>OS</th>
                    <th>Intercept X</th>
                    <th>Online</th>
                    <th>Registered</th>
                  </tr>
                </thead>
                <tbody>
                  {devicesState.loading ? (
                    <tr><td colSpan={5} className="empty">Loading…</td></tr>
                  ) : noUserDevices.length === 0 ? (
                    <tr><td colSpan={5} className="empty">Every device has a user</td></tr>
                  ) : (
                    noUserDevices.slice(0, shown).map((d) => (
                      <tr key={d.id}>
                        <td>{d.hostname}</td>
                        <td>
                          <span className="os-cell">
                            <OsIcon os={d.os} platform={d.platform} />
                            {d.os}
                          </span>
                        </td>
                        <td>
                          <span className={`badge ${d.interceptX?.status === "installed" ? "good" : d.interceptX?.status === "notInstalled" ? "bad" : ""}`}>
                            {d.interceptX?.status === "installed" ? "Installed" : d.interceptX?.status === "notInstalled" ? "Not installed" : "Unknown"}
                          </span>
                        </td>
                        <td>{d.online === null ? "—" : <span className={`badge ${d.online ? "good" : ""}`}>{d.online ? "Online" : "Offline"}</span>}</td>
                        <td>{d.registeredAt ? new Date(d.registeredAt).toLocaleDateString() : "—"}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            )}
          </div>

          {total > shown && (
            <button className="btn secondary panel-more" onClick={() => setShown((s) => s + PAGE)}>
              Show {Math.min(PAGE, total - shown)} more (showing {shown} of {num(total)})
            </button>
          )}
          <p className="muted" style={{ fontSize: "0.75rem" }}>
            {tab === "users"
              ? "People in GT - IT Monitoring with no Intercept X device, highest ID number (newest hire) first."
              : "Sophos devices with no associated user, newest registration first."}
          </p>
        </section>
      </div>
    </>
  );
}
