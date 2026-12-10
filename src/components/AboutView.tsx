import Link from "next/link";

// Static information page about this web project.
export default function AboutView() {
  return (
    <>
      <div className="page-head">
        <div>
          <h1>About</h1>
          <p className="muted">GoTeam Device Monitoring · built for GoTeam data analysis</p>
        </div>
      </div>

      <section className="card about-hero">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/goteam-logo.png" alt="GoTeam – AI-Powered People" />
        <div>
          <h2>One place to see devices, endpoint protection and licences</h2>
          <p className="muted">
            This dashboard brings together Sophos Central, NinjaOne and the GT - IT Monitoring records so the data analysis team can check the device fleet,
            reconcile licence usage with Finance, and spot gaps in protection.
          </p>
        </div>
      </section>

      <section className="card about-notice" style={{ marginBottom: 14 }}>
        <strong>Internal use only.</strong> This web project is exclusively for GoTeam data analysis. Accounts are created by an administrator and limited to
        GoTeam email addresses. The data shown here (employee names, emails and device details) is confidential and should not be shared outside the team.
      </section>

      <div className="about-grid">
        <section className="card about-card">
          <h3>Data sources</h3>
          <ul>
            <li>
              <b>Sophos Central</b>: devices and Intercept X status (Endpoint API), licence usage (Licenses API) and users and groups (Directory). Read-only.
            </li>
            <li>
              <b>NinjaOne</b>: whether a device exists in NinjaOne and is online or offline. Optional; the column stays empty until it is connected.
            </li>
            <li>
              <b>GT - IT Monitoring</b>: the employee list kept in this dashboard (stored in Supabase), first imported from the &ldquo;GT - IT Monitoring&rdquo; sheet of the
              Sophos Tracker workbook. It adds ID number, full name, MS 365 email and client to the Sophos data. See the{" "}
              <Link href="/dashboard/docs#source" className="link-btn">Documentation</Link>.
            </li>
          </ul>
        </section>

        <section className="card about-card">
          <h3>What each page does</h3>
          <ul>
            <li>
              <Link href="/dashboard" className="link-btn">Dashboard</Link>: fleet health, a Sophos Endpoint summary with the licence difference, and recent users
              and devices without Sophos.
            </li>
            <li><b>Devices</b>: every device enrolled in Sophos Central, with search, filters and Excel export.</li>
            <li><b>GT - IT Monitoring</b>: add, edit, delete or paste employee records from a spreadsheet.</li>
            <li><b>Users &amp; Groups</b>: the Sophos Central directory.</li>
            <li><b>Finance</b> and <b>Finance - Endpoint</b>: employee-to-device reports for reconciling licences.</li>
            <li><b>Sophos Endpoint</b> and <b>Device Encryption</b>: product views. Device Encryption is currently disabled.</li>
          </ul>
        </section>

        <section className="card about-card">
          <h3>How the numbers are worked out</h3>
          <ul>
            <li>
              <b>Licence estimate</b>: one person (one MS 365 email) counts once when any of their devices has Intercept X installed. Their other devices are shown as
              sharing that licence. Servers, devices without a user and devices without Intercept X are not counted.
            </li>
            <li>
              <b>Difference to Sophos</b>: Sophos does not publish how it counts, so a small gap is normal. People with two Sophos accounts and users idle for
              months are the usual causes. The Dashboard lists the candidates.
            </li>
            <li>
              <b>Recently added users without Sophos</b>: Users &amp; Groups compared with the endpoints. Registered is when the user was added to Sophos Central.
            </li>
            <li>
              <b>Recently added devices without user</b>: devices with no user assigned, or whose user is not in Users &amp; Groups.
            </li>
          </ul>
        </section>

        <section className="card about-card">
          <h3>Security and data handling</h3>
          <ul>
            <li>Sign-in uses Supabase email and password. Only allowed company emails can sign in.</li>
            <li>Sophos and NinjaOne credentials are kept on the server and never sent to the browser.</li>
            <li>The employee table can only be reached through the signed-in dashboard.</li>
            <li>Excel exports are created in your browser and saved to your own computer.</li>
            <li>Sophos data is cached for about two minutes. Use Refresh on a page to load it again.</li>
          </ul>
        </section>

        <section className="card about-card">
          <h3>Built with</h3>
          <ul>
            <li>Next.js, React and TypeScript</li>
            <li>Supabase (sign-in and the GT - IT Monitoring database)</li>
            <li>Netlify (hosting; the site rebuilds whenever the code changes)</li>
            <li>Sophos Central and NinjaOne public APIs</li>
          </ul>
        </section>
      </div>
    </>
  );
}
