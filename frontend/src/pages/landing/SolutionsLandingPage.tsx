import { useState } from 'react';
import { Check } from 'lucide-react';
import { FinalCtaSection } from '@/components/marketing/MarketingLayout';

const INDUSTRIES = [
  { id: 'tech', title: 'Software & tech teams', body: 'Cloud, product and engineering teams with hybrid schedules, frequent hiring and performance-driven increments.', items: ['Fast onboarding with Excel import', 'Increment history for appraisal cycles', 'Flexible shifts and rosters'] },
  { id: 'holding', title: 'Multi-entity groups', body: 'Holding groups and service firms managing several legal entities with shared policies.', items: ['One Admin Dashboard for every company', 'Per-company departments and headcount', 'Group-wide roles, one audit trail'] },
  { id: 'healthcare', title: 'Healthcare & shift operations', body: 'Clinics and hospitals running rotating and night shifts with strict attendance rules.', items: ['Rotating roster generator', 'Night shift and Ramzan timings', 'Overtime rules per grade'] },
  { id: 'field', title: 'Retail, field & operations crews', body: 'Distributed teams with biometric terminals, advances and loans that must be recovered cleanly.', items: ['Biometric CSV upload', 'Salary advances with grade limits', 'Mobile-friendly self-service'] },
];

const ROLES = [
  { key: 'admin', label: 'Platform Admin', sees: 'Everything — companies, users, roles, settings and audit.', does: ['Manage companies and users', 'Edit roles and permissions', 'Load demo data and review the audit trail'] },
  { key: 'hr', label: 'HR Manager', sees: 'Employees, attendance, leave, loans, advances and master data.', does: ['Onboard and update employees', 'Approve leave and advances', 'Manage shifts, grades and holidays'] },
  { key: 'payroll', label: 'Payroll Officer', sees: 'Payroll setup, runs, payslips, settlements and reports.', does: ['Configure allowances, deductions and funds', 'Run provisional payroll and finalize', 'Export bank transfer and statutory reports'] },
  { key: 'manager', label: 'Department Manager', sees: 'Their team’s attendance and approval queue.', does: ['Approve team leave and advances', 'Review team attendance', 'View reports for their reports only'] },
  { key: 'employee', label: 'Employee Self-Service', sees: 'Their own leave, advances and payslips.', does: ['Apply for leave and request advances', 'Check leave balances', 'Download finalized payslips'] },
];

export default function SolutionsLandingPage() {
  const [role, setRole] = useState(ROLES[0].key);
  const current = ROLES.find((r) => r.key === role)!;

  return (
    <>
      <section className="lp-hero lp-hero-sm">
        <div className="lp-container">
          <div className="lp-hero-top">
            <span className="lp-eyebrow"><span className="lp-eyebrow-dot" /> Solutions</span>
            <h1 className="lp-h1">Built for teams that <span className="lp-highlight">outgrow spreadsheets</span></h1>
            <p className="lp-subhead">Whatever your industry, the same engine handles people, time and money — configured to the way you work.</p>
          </div>
        </div>
      </section>

      <section className="lp-sec lp-sec-linen">
        <div className="lp-container">
          <div className="lp-sec-head">
            <span className="lp-kicker">Industry playbooks</span>
            <h2 className="lp-h2">How different teams use Enterprise HRM</h2>
          </div>
          <div className="lp-grid-2">
            {INDUSTRIES.map((i) => (
              <div key={i.id} id={i.id} className="lp-card lp-module">
                <h3 className="lp-h3" style={{ fontSize: 20 }}>{i.title}</h3>
                <p className="lp-p">{i.body}</p>
                <ul className="lp-list">
                  {i.items.map((x) => <li key={x}><Check size={15} /> {x}</li>)}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="lp-sec lp-sec-paper" id="rbac" style={{ scrollMarginTop: 90 }}>
        <div className="lp-container">
          <div className="lp-sec-head">
            <span className="lp-kicker">Role-based workspaces</span>
            <h2 className="lp-h2">Everyone sees exactly what they should</h2>
            <p className="lp-lead">Pick a role to see its workspace.</p>
          </div>
          <div className="lp-pills" style={{ justifyContent: 'center' }}>
            {ROLES.map((r) => (
              <button key={r.key} type="button" className={`lp-pill ${role === r.key ? 'active' : ''}`} onClick={() => setRole(r.key)}>
                {r.label}
              </button>
            ))}
          </div>
          <div className="lp-card lp-card-linen" style={{ maxWidth: 720, margin: '0 auto' }}>
            <h3 className="lp-h3">{current.label}</h3>
            <p className="lp-p"><b>Sees:</b> {current.sees}</p>
            <ul className="lp-list">
              {current.does.map((d) => <li key={d}><Check size={15} /> {d}</li>)}
            </ul>
          </div>
        </div>
      </section>

      <FinalCtaSection />
    </>
  );
}
