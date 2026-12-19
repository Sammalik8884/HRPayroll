import type { ReactNode } from 'react';

function LegalShell({ title, children }: { title: string; children: ReactNode }) {
  return (
    <>
      <section className="lp-hero lp-hero-sm">
        <div className="lp-container">
          <div className="lp-hero-top">
            <h1 className="lp-h1" style={{ fontSize: 'clamp(1.9rem, 3.6vw, 2.8rem)' }}>{title}</h1>
            <p className="lp-subhead" style={{ marginBottom: 0 }}>Last updated December 2026</p>
          </div>
        </div>
      </section>
      <section className="lp-sec lp-sec-paper">
        <div className="lp-container">
          <div className="lp-legal">{children}</div>
        </div>
      </section>
    </>
  );
}

export function PrivacyLandingPage() {
  return (
    <LegalShell title="Privacy Policy">
      <p>This policy explains what Enterprise HRM collects, why, and the choices you have.</p>
      <h2>Data we collect</h2>
      <ul>
        <li>Account data: name, work email and hashed password.</li>
        <li>Workforce data you enter: employee profiles, attendance, leave, loans, payroll and documents.</li>
        <li>Technical data: request logs with correlation IDs used for security and troubleshooting.</li>
      </ul>
      <h2>Workspace isolation</h2>
      <p>Each organization’s data is scoped to its own companies, and access is limited by role-based permissions.</p>
      <h2>Security &amp; retention</h2>
      <p>Passwords and tokens are hashed, money fields use exact decimals, and changes are recorded in an audit log. Records are soft-deleted so history is preserved for compliance.</p>
      <h2>Employee rights</h2>
      <p>Employees can request access to or correction of their personal data through their HR administrator.</p>
      <h2>Contact</h2>
      <p>Questions? Email <a href="mailto:support@fieldzenpro.com">support@fieldzenpro.com</a>.</p>
    </LegalShell>
  );
}

export function TermsLandingPage() {
  return (
    <LegalShell title="Terms of Service">
      <p>By using Enterprise HRM you agree to these terms.</p>
      <h2>Service</h2>
      <p>Enterprise HRM provides HR and payroll tooling on a month-to-month basis. Plans, limits and features are described on the Pricing page.</p>
      <h2>Acceptable use</h2>
      <ul>
        <li>Use the service only for lawful HR and payroll purposes.</li>
        <li>Keep credentials confidential and assign roles responsibly.</li>
        <li>Do not attempt to disrupt, probe or reverse engineer the service.</li>
      </ul>
      <h2>Your data</h2>
      <p>You own the data you enter. You are responsible for its accuracy and for verifying payroll output before disbursement.</p>
      <h2>Availability &amp; changes</h2>
      <p>We work to keep the service available and may update features or these terms with reasonable notice.</p>
      <h2>Contact</h2>
      <p>Email <a href="mailto:support@fieldzenpro.com">support@fieldzenpro.com</a> with any questions.</p>
    </LegalShell>
  );
}
