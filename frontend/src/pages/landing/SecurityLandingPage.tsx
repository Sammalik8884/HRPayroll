import { Banknote, Check, FileSearch, KeyRound, Mail, ShieldCheck } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { FinalCtaSection } from '@/components/marketing/MarketingLayout';

const BLOCKS: { icon: LucideIcon; title: string; items: string[] }[] = [
  {
    icon: KeyRound, title: 'Authentication & token hygiene',
    items: ['BCrypt password hashing', 'Short-lived signed access tokens with rotating, hashed refresh tokens', 'Password reset tokens are hashed, expire in 30 minutes and work once', 'Reset responses never reveal whether an email exists', 'Per-IP rate limits on login and reset endpoints'],
  },
  {
    icon: ShieldCheck, title: 'Granular role permissions & hierarchy',
    items: ['31+ module-action permission codes enforced on the server', 'Five seeded roles you can edit or extend', 'Approvals also check the manager relationship in the org tree', 'Employees only see their own payslips and requests'],
  },
  {
    icon: Banknote, title: 'Financial precision & atomic runs',
    items: ['Exact decimal storage for every money field', 'Payroll runs commit in a single transaction and roll back on failure', 'Provisional runs are re-runnable; final runs are locked', 'Database-level unique rules, such as one current fiscal year'],
  },
  {
    icon: FileSearch, title: 'Audit & secret redaction',
    items: ['Field-level old/new value diffs for every create, update and delete', 'Passwords and tokens are masked as *** before logging', 'Soft delete keeps history intact', 'Correlation IDs trace each request through the logs'],
  },
];

export default function SecurityLandingPage() {
  return (
    <>
      <section className="lp-hero lp-hero-sm">
        <div className="lp-container">
          <div className="lp-hero-top">
            <span className="lp-eyebrow"><span className="lp-eyebrow-dot" /> Security</span>
            <h1 className="lp-h1">Security at <span className="lp-highlight">Enterprise HRM</span></h1>
            <p className="lp-subhead">Payroll data is sensitive. These are the controls built into the product today.</p>
          </div>
        </div>
      </section>

      <section className="lp-sec lp-sec-linen">
        <div className="lp-container">
          <div className="lp-sec-head">
            <span className="lp-kicker">Platform controls</span>
            <h2 className="lp-h2">Defence in depth, from login to ledger</h2>
          </div>
          <div className="lp-grid-2">
            {BLOCKS.map(({ icon: Icon, title, items }) => (
              <div key={title} className="lp-card">
                <div className="lp-icon-box"><Icon size={20} /></div>
                <h3 className="lp-h3">{title}</h3>
                <ul className="lp-list">
                  {items.map((i) => <li key={i}><Check size={15} /> {i}</li>)}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="lp-sec lp-sec-paper">
        <div className="lp-container">
          <div className="lp-card lp-card-linen" style={{ maxWidth: 720, margin: '0 auto', textAlign: 'center' }}>
            <div className="lp-icon-box" style={{ margin: '0 auto 14px' }}><Mail size={20} /></div>
            <h2 className="lp-h3">Report a vulnerability</h2>
            <p className="lp-p">Found a security issue? Please email us with details and steps to reproduce. We acknowledge reports promptly and ask for reasonable time to fix before public disclosure.</p>
            <p style={{ marginTop: 14 }}><a className="lp-link" href="mailto:security@fieldzenpro.com">security@fieldzenpro.com</a></p>
          </div>
        </div>
      </section>

      <FinalCtaSection />
    </>
  );
}
