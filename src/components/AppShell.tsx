"use client";

import SettingsModal from "./SettingsModal";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import {
  IconChevronLeft,
  IconChevronRight,
  IconGrid,
  IconInfo,
  IconLock,
  IconMonitor,
  IconMoon,
  IconReport,
  IconSearch,
  IconServer,
  IconSettings,
  IconShield,
  IconSun,
  IconUsers,
} from "./icons";

const THEME_KEY = "theme";

export default function AppShell({
  email,
  isAdmin,
  children,
}: {
  email: string;
  isAdmin: boolean;
  children: ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [dark, setDark] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [confirmOut, setConfirmOut] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [toast, setToast] = useState<{ title: string; text: string } | null>(null);

  // The login page leaves a flag so a "signed in" toast shows here once, after the redirect.
  useEffect(() => {
    try {
      if (sessionStorage.getItem("login-toast")) {
        sessionStorage.removeItem("login-toast");
        setToast({ title: "Login successful", text: `Signed in as ${email}` });
      }
    } catch {}
  }, [email]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4500);
    return () => clearTimeout(t);
  }, [toast]);

  // Restore the saved theme (storage can be unavailable, so never let it throw).
  useEffect(() => {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      if (saved === "dark") setDark(true);
    } catch {}
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    try {
      localStorage.setItem(THEME_KEY, dark ? "dark" : "light");
    } catch {}
  }, [dark]);

  function submitSearch(e: FormEvent) {
    e.preventDefault();
    const q = search.trim();
    router.push(q ? `/dashboard/devices?q=${encodeURIComponent(q)}` : "/dashboard/devices");
  }

  async function logout() {
    setSigningOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.replace("/login");
      router.refresh();
    }
  }

  const link = (href: string, label: string, icon: ReactNode, exact = false, badge?: { text: string; kind: "active" | "disabled" | "api" | "database" }) => {
    const active = exact ? pathname === href : pathname.startsWith(href);
    return (
      <Link href={href} className={`nav-link${active ? " active" : ""}`} title={badge ? `${label} (${badge.text})` : label}>
        {icon}
        <span className="nav-label">{label}</span>
        {badge && <span className={`nav-badge ${badge.kind}`}>{badge.text}</span>}
      </Link>
    );
  };

  return (
    <div className={`shell${collapsed ? " collapsed" : ""}`}>
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark">
            <IconShield size={18} />
          </span>
          <span className="brand-text">
            <div className="brand-name">Sophos</div>
            <div className="brand-sub">Device Monitoring</div>
          </span>
        </div>

        <button
          className="sidebar-toggle"
          onClick={() => setCollapsed((c) => !c)}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? <IconChevronRight size={14} /> : <IconChevronLeft size={14} />}
        </button>

        {link("/dashboard", "Dashboard", <IconGrid />, true)}

        <div className="nav-section">GENERAL</div>
        {link("/dashboard/devices", "Devices", <IconMonitor />, false, { text: "API", kind: "api" })}
        {link("/dashboard/it-monitoring", "GT - IT Monitoring", <IconServer />, false, { text: "Database", kind: "database" })}
        {link("/dashboard/sophos", "Users & Groups", <IconUsers />, false, { text: "API", kind: "api" })}

        <div className="nav-section">REPORT</div>
        {link("/dashboard/finance", "Finance", <IconReport />, true)}
        {link("/dashboard/finance/endpoint", "Finance - Endpoint", <IconReport />)}

        <div className="nav-section">PRODUCTS</div>
        {link("/dashboard/endpoint", "Sophos Endpoint", <IconShield />, false, { text: "Active", kind: "active" })}
        {link("/dashboard/encryption", "Device Encryption", <IconLock />, false, { text: "Disabled", kind: "disabled" })}

        <div className="nav-section">INFO</div>
        {link("/dashboard/about", "About", <IconInfo />)}
        {link("/dashboard/docs", "Documentation", <IconReport />)}

        {isAdmin && (
          <>
            <div className="nav-section">ADMIN</div>
            {link("/dashboard/users", "Users", <IconUsers />)}
          </>
        )}

        <div className="brand-card">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/goteam-logo.png" alt="GoTeam – AI-Powered People" />
          <small>Data Analysis · Internal use only</small>
        </div>
      </aside>

      <div className="main">
        <header className="topbar">
          <form onSubmit={submitSearch}>
            <IconSearch size={16} />
            <input
              placeholder="Search devices — hostname, user, OS, IP…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </form>

          <div className="topbar-right">
            <button
              className="icon-btn round"
              onClick={() => setDark((d) => !d)}
              aria-label="Toggle dark mode"
            >
              {dark ? <IconSun /> : <IconMoon />}
            </button>
            <button className="avatar" onClick={() => setMenuOpen((o) => !o)} aria-label="Account menu">
              {(email[0] ?? "?").toUpperCase()}
            </button>
            {menuOpen && (
              <div className="menu">
                <div className="menu-email">{email}</div>
                <button
                  className="menu-item"
                  onClick={() => {
                    setMenuOpen(false);
                    setSettingsOpen(true);
                  }}
                >
                  <IconSettings size={16} /> Settings
                </button>
                <button
                  className="menu-item"
                  onClick={() => {
                    setMenuOpen(false);
                    setConfirmOut(true);
                  }}
                >
                  Sign out
                </button>
              </div>
            )}
          </div>
        </header>

        <main className="content">{children}</main>
      </div>

      {toast && (
        <div className="toast" role="status" aria-live="polite">
          <span className="toast-icon">✓</span>
          <div>
            <strong>{toast.title}</strong>
            <div className="muted">{toast.text}</div>
          </div>
          <button className="icon-btn" onClick={() => setToast(null)} aria-label="Dismiss">
            ×
          </button>
        </div>
      )}

      {settingsOpen && (
        <SettingsModal
          email={email}
          onClose={() => setSettingsOpen(false)}
          onDone={() => {
            setSettingsOpen(false);
            setToast({ title: "Password changed", text: "Use your new password the next time you sign in." });
          }}
        />
      )}

      {confirmOut && (
        <div className="overlay" onClick={() => !signingOut && setConfirmOut(false)}>
          <div className="card modal" role="alertdialog" aria-modal="true" aria-labelledby="signout-title" onClick={(e) => e.stopPropagation()}>
            <h2 id="signout-title">Sign out?</h2>
            <p className="muted">You&apos;ll need to sign in again to use the dashboard.</p>
            <div className="row">
              <button className="btn secondary" onClick={() => setConfirmOut(false)} disabled={signingOut} autoFocus>
                Stay signed in
              </button>
              <button className="btn" onClick={logout} disabled={signingOut}>
                {signingOut ? "Signing out…" : "Sign out"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
