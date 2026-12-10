import Link from "next/link";
import type { ReactNode } from "react";

const SECTIONS = [
  ["start", "Getting started"],
  ["sidebar", "Sidebar and badges"],
  ["tables", "Working with tables"],
  ["pages", "What each page contains"],
  ["source", "GT - IT Monitoring and the Sophos Tracker"],
  ["howto", "How to… (common tasks)"],
  ["licence", "Understanding the licence numbers"],
  ["admin", "Administrator setup"],
  ["faq", "Troubleshooting"],
] as const;

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section className="card about-card doc-section" id={id}>
      <h3>{title}</h3>
      {children}
    </section>
  );
}

// In-app user guide: what each page contains and how to use the system.
export default function DocsView({ trackerUrl }: { trackerUrl: string | null }) {
  return (
    <>
      <div className="page-head">
        <div>
          <h1>Documentation</h1>
          <p className="muted">What each page contains and how to use the system · GoTeam internal</p>
        </div>
      </div>

      <nav className="card about-card" style={{ marginBottom: 14 }} aria-label="On this page">
        <h3>On this page</h3>
        <ul className="doc-toc">
          {SECTIONS.map(([id, title]) => (
            <li key={id}>
              <a href={`#${id}`} className="link-btn">{title}</a>
            </li>
          ))}
        </ul>
      </nav>

      <div className="doc-stack">
        <Section id="start" title="Getting started">
          <ul>
            <li><b>Sign in</b> with the email and password an administrator created for you. A green &ldquo;Login successful&rdquo; message appears at the top right.</li>
            <li><b>Change your password</b>: click your initial (top right) → <b>Settings</b>. You need your current password. Minimum 8 characters.</li>
            <li><b>Sign out</b>: click your initial → <b>Sign out</b>, then confirm.</li>
            <li><b>Dark mode</b>: the moon/sun button next to your initial.</li>
            <li><b>Quick search</b>: the search box at the top searches devices (hostname, user, OS, IP) and opens the Devices page.</li>
            <li><b>Refresh</b>: most pages have a Refresh button. Sophos data is also cached for about two minutes.</li>
          </ul>
        </Section>

        <Section id="sidebar" title="Sidebar and badges">
          <p>The sidebar is grouped as General, Report, Products, Info and (for administrators) Admin. Click the round arrow to collapse it to icons.</p>
          <ul>
            <li><span className="nav-badge api">API</span> data is read live from an API (Sophos Central).</li>
            <li><span className="nav-badge database">Database</span> data is stored in this system&rsquo;s own database (GT - IT Monitoring).</li>
            <li><span className="nav-badge active">Active</span> the product is in use (Sophos Endpoint).</li>
            <li><span className="nav-badge disabled">Disabled</span> the product is no longer licensed (Device Encryption). The page can still be opened.</li>
          </ul>
        </Section>

        <Section id="tables" title="Working with tables">
          <p>Every table works the same way:</p>
          <ul>
            <li><b>Search</b> box: matches any text in the row.</li>
            <li><b>Filters</b>: pick values to narrow the rows. Filters marked as multi-select (for example the licence state or NinjaOne status) let you tick several values; a row matches if it has any of them. <b>Clear all</b> resets everything.</li>
            <li><b>Columns</b>: hide or show columns.</li>
            <li><b>Sort</b>: click a column heading.</li>
            <li><b>Rows per page</b>: 10, 20, 25, 50 or 100, with page buttons at the bottom right.</li>
            <li><b>Export Excel</b>: downloads exactly the rows that match your search and filters (not just the current page).</li>
          </ul>
        </Section>

        <Section id="pages" title="What each page contains">
          <dl className="doc-list">
            <dt>Dashboard</dt>
            <dd>
              Fleet cards (enrolled devices and health). A <b>Sophos Endpoint</b> panel with the licences Sophos reports, device counts, and the
              <b> discrepancy</b> between Sophos&rsquo;s number and the Finance - Endpoint estimate, with a &ldquo;Possible causes&rdquo; list. On the right, two tabs:
              <b> Recently added users without Sophos</b> and <b>Recently added devices without user</b>.
            </dd>

            <dt>Devices</dt>
            <dd>
              Every device enrolled in Sophos Central: hostname, serial, type, OS (with icon), user, email, group, IP, MAC, online state, tamper protection,
              registered and last-seen dates, and health. Cards show totals by Windows, macOS, Linux/other and devices needing attention.
            </dd>

            <dt>GT - IT Monitoring</dt>
            <dd>
              The employee list (ID number, MS 365 and Sophos emails, names, client, division, cost center, position, status, remarks, heartcount status, licence
              removal date). Add, edit, delete, <b>paste from a spreadsheet</b>, and export. See the next section for where this data comes from.
            </dd>

            <dt>Users &amp; Groups</dt>
            <dd>The Sophos Central directory, in two tabs: Users (name, email, groups, created) and Groups. Newest first, with search and export.</dd>

            <dt>Finance</dt>
            <dd>One row per employee: ID number, full name, MS 365 email, department/client, and all of their Sophos devices in one cell. Use it to see who has no device or several.</dd>

            <dt>Finance - Endpoint</dt>
            <dd>
              One row per Sophos device, matched to GT - IT Monitoring: Sophos email, MS 365 email (marked <i>Temporary</i> when copied from the Sophos email because the
              person isn&rsquo;t in GT - IT Monitoring), group, ID number, name, Intercept X details, and the <b>Sophos Endpoint - User licence</b> state. A summary card compares
              Sophos&rsquo;s count with the estimate. <b>Export by person</b> gives one row per person with all devices in one cell.
            </dd>

            <dt>Sophos Endpoint</dt>
            <dd>
              Intercept X status per device with summary cards and four tabs: <b>All devices</b>, <b>Devices without email</b>, <b>Recently added users without Sophos Endpoint</b>
              (Users &amp; Groups users with no Intercept X device; <i>Registered</i> is when the user was added to Sophos Central) and <b>Recently added devices without user</b>.
              A <b>NinjaOne</b> column shows Online, Offline or Not existing.
            </dd>

            <dt>Device Encryption</dt>
            <dd>Encryption status per device. The product is currently disabled (licence cancelled), but the page remains available for reference.</dd>

            <dt>About and Documentation</dt>
            <dd>This guide and a short description of the project, its data sources and security.</dd>

            <dt>Users (administrators only)</dt>
            <dd>Create accounts, set roles, <b>reset a user&rsquo;s password</b> (key button) and delete accounts.</dd>
          </dl>
        </Section>

        <Section id="source" title="GT - IT Monitoring and the Sophos Tracker">
          <p>
            The records on the GT - IT Monitoring page come from the <b>&ldquo;GT - IT Monitoring&rdquo; sheet of the Sophos Tracker</b> workbook on SharePoint (ITOperations site).{" "}
            {trackerUrl ? (
              <a href={trackerUrl} target="_blank" rel="noopener noreferrer" className="link-btn">Open the Sophos Tracker</a>
            ) : (
              <span className="muted">(The link is not configured here. An administrator can set it with the SOPHOS_TRACKER_URL setting.)</span>
            )}
          </p>
          <ul>
            <li>The sheet was imported once. Its first column (&ldquo;No&rdquo;, a counter) and the duplicate ID column after Sophos Email were left out.</li>
            <li>After that import, <b>this system&rsquo;s database is a separate copy</b>. Changing the SharePoint file does not change the dashboard, and the reverse is also true.</li>
            <li>To bring new people over, copy the new rows (with the header row) from the Sophos Tracker and use <b>Paste from spreadsheet</b>. Rows whose MS 365 email already exists are skipped.</li>
            <li>The <i>Registered</i> date shown for records from the first import is the import day (the sheet has no date column). Records added afterwards get their real date.</li>
            <li>Why it matters: Finance and the licence estimate match Sophos emails to this table to get ID numbers, names and clients, so keep it up to date.</li>
          </ul>
        </Section>

        <Section id="howto" title="How to… (common tasks)">
          <h4>Add new employees from the Sophos Tracker</h4>
          <ul>
            <li>In the Sophos Tracker sheet, select the header row plus the new rows and copy (Ctrl+C).</li>
            <li>GT - IT Monitoring → <b>Paste from spreadsheet</b> → paste (Ctrl+V).</li>
            <li>Check the preview: <i>Add</i> rows will be saved, <i>skipped</i> rows already exist, and red rows have errors (fix them in the sheet and paste again).</li>
            <li>Click <b>Add N records</b>. Up to 500 rows at a time. Without a header row, columns are read in table order.</li>
          </ul>

          <h4>Add, edit or delete one record</h4>
          <ul>
            <li><b>+ Add record</b> opens the form. Leave Complete Name empty to build it from first, middle and family names.</li>
            <li>Use the pencil to edit and the bin to delete (deleting is permanent).</li>
          </ul>

          <h4>Find new hires who don&rsquo;t have Sophos yet</h4>
          <ul>
            <li>Dashboard or Sophos Endpoint → <b>Recently added users without Sophos</b>. Newest registration first.</li>
            <li>The Note column says if the person already has Intercept X on another account or isn&rsquo;t in GT - IT Monitoring.</li>
          </ul>

          <h4>Find devices that have no owner</h4>
          <ul>
            <li><b>Recently added devices without user</b> lists them with the reason (no user assigned, or user not in Users &amp; Groups).</li>
          </ul>

          <h4>Reconcile the Sophos licence count with Finance</h4>
          <ul>
            <li>Dashboard → Sophos Endpoint panel shows <i>Sophos reports</i> versus <i>Finance - Endpoint estimates</i> and the difference.</li>
            <li>Open <b>Possible causes</b> to see people with two Sophos accounts and devices that are never counted.</li>
            <li>For the full list, open Finance - Endpoint and filter <b>Sophos Endpoint - User license</b> (you can tick several states).</li>
          </ul>

          <h4>Send Finance the list of people and their devices</h4>
          <ul>
            <li>Finance - Endpoint → set your filters (for example <i>Counted</i>) → <b>Export by person</b>. The file has ID Number, Name, Client, Email and Devices (comma-separated).</li>
          </ul>

          <h4>Give someone access, or reset a password (administrators)</h4>
          <ul>
            <li>Users → <b>+ Add User</b> (company email, password of at least 8 characters, role).</li>
            <li>Users → key button on their row → type or <b>Generate</b> a password → <b>Reset password</b>. Share it with them privately and ask them to change it in Settings.</li>
          </ul>
        </Section>

        <Section id="licence" title="Understanding the licence numbers">
          <p>Sophos does not publish exactly how it counts &ldquo;Sophos Endpoint - User&rdquo; licences, so Finance - Endpoint gives an estimate. Each device gets one state:</p>
          <ul>
            <li><b>Counted</b>: the person&rsquo;s (one MS 365 email) most recently seen device that has Intercept X. One per person.</li>
            <li><b>Shares the user&rsquo;s licence</b>: another device of a person who is already counted.</li>
            <li><b>Not counted: no user</b> and <b>no Intercept X</b>.</li>
            <li><b>Server licence (separate)</b>: servers are licensed separately.</li>
          </ul>
          <p>
            A small gap to Sophos&rsquo;s figure is normal. Common causes are people with two Sophos accounts (Sophos probably counts both, the estimate counts the person once) and users
            who have been idle for months (Sophos seems to leave them out).
          </p>
        </Section>

        <Section id="admin" title="Administrator setup">
          <ul>
            <li>Settings are environment variables in <b>Netlify</b> (Site configuration → Environment variables). Redeploy after changing them. For local runs use <code>.env.local</code>.</li>
            <li><b>Supabase</b>: <code>NEXT_PUBLIC_SUPABASE_URL</code>, <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code>, <code>SUPABASE_SERVICE_ROLE_KEY</code>, <code>ALLOWED_EMAIL_DOMAIN</code>.</li>
            <li><b>Sophos Central</b>: <code>SOPHOS_CLIENT_ID</code>, <code>SOPHOS_CLIENT_SECRET</code>.</li>
            <li><b>NinjaOne</b> (optional): <code>NINJAONE_BASE_URL</code>, <code>NINJAONE_CLIENT_ID</code>, <code>NINJAONE_CLIENT_SECRET</code>. Without them the NinjaOne column stays empty.</li>
            <li><b>Sophos Tracker link</b> (optional): <code>SOPHOS_TRACKER_URL</code> makes the link in this guide clickable.</li>
            <li>The GT - IT Monitoring table is created with <code>supabase/it_monitoring.sql</code> in the Supabase SQL Editor.</li>
            <li>Never share the service-role key or the Sophos and NinjaOne secrets in chat or commit them to the code.</li>
          </ul>
        </Section>

        <Section id="faq" title="Troubleshooting">
          <ul>
            <li><b>Emails or groups show &ldquo;…&rdquo;</b>: they load in batches after the table. Wait a few seconds, or use Retry if an error banner appears.</li>
            <li><b>Export is greyed out</b>: it waits until emails, groups and NinjaOne status have loaded.</li>
            <li><b>NinjaOne column shows a dash</b>: NinjaOne isn&rsquo;t connected (see Administrator setup) or failed to load; use Retry.</li>
            <li><b>The GT - IT Monitoring table says it doesn&rsquo;t exist</b>: run <code>supabase/it_monitoring.sql</code> in Supabase.</li>
            <li><b>Somebody is missing from Finance - Endpoint&rsquo;s ID/Name columns</b>: their Sophos email isn&rsquo;t in GT - IT Monitoring. They show as <i>Temporary</i>; add them to the table.</li>
            <li><b>Forgot your password</b>: ask an administrator to reset it from the Users page.</li>
          </ul>
          <p className="muted">
            More about the project: <Link href="/dashboard/about" className="link-btn">About</Link>
          </p>
        </Section>
      </div>
    </>
  );
}
