import { Link } from 'react-router-dom';
import {
  Building2, Check, Clock, FileSpreadsheet, FileCheck, Landmark, ShieldCheck, Users, Wallet,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { FinalCtaSection } from '@/components/marketing/MarketingLayout';

interface Mod {
  id: string;
  icon: LucideIcon;
  title: string;
  body: string;
  items: string[];
}

const MODULES: Mod[] = [
  {
    id: 'multi-company', icon: Building2, title: 'Multi-company Admin Console',
    body: 'Run every client company, subsidiary or branch from one Admin Dashboard.',
    items: ['Add, edit, activate/deactivate and delete companies', 'Department and employee footprint per company', 'Safe delete — blocked while departments exist', 'Recursive geo-tree of countries, provinces and cities, plus office locations'],
  },
  {
    id: 'employees', icon: Users, title: 'Employee 360° & Org Chart',
    body: 'A complete profile for every person, from hiring to exit.',
    items: ['Nine-section employee profile with auto-generated codes and CNIC checks', 'Photo and PDF document uploads with expiry tracking', 'Append-only salary increment history', 'Org chart, manager hierarchy and approval privileges', 'Excel export, import template and validated bulk import'],
  },
  {
    id: 'attendance', icon: Clock, title: 'Attendance, Biometric & Rosters',
    body: 'Turn raw punches into reliable attendance status.',
    items: ['Single and bulk marking with monthly calendar view', 'Biometric CSV / ZKTeco Excel upload with duplicate skipping', 'Grace, late, half-day and overtime rules per shift', 'Ramzan shift overrides and rotating rosters', 'Holiday and week-off bulk marking'],
  },
  {
    id: 'leaves-loans', icon: Landmark, title: 'Leaves, Loans & Advances',
    body: 'Policies enforced by the system, not by memory.',
    items: ['Business-day leave math that skips weekends and public holidays', 'Manager approval with balance checks, carry-forward and encashment', 'Exact-decimal loan schedules where the last installment absorbs the remainder', 'Early close, grade-based advance limits and automatic payroll recovery'],
  },
  {
    id: 'payroll', icon: Wallet, title: '13-Step Payroll Engine',
    body: 'A chain of small, testable steps that runs in parallel and commits atomically.',
    items: ['Month › Employee › Grade priority for allowances, deductions and funds', 'EOBI and SESSI rates read from system settings', 'Provisional runs that can be re-run, final runs that lock', 'QuestPDF payslips with bulk ZIP download', 'What-if simulator for increment planning'],
  },
  {
    id: 'settlements', icon: FileCheck, title: 'Full & Final Settlements',
    body: 'Close out an exit correctly the first time.',
    items: ['Gratuity by years of service', 'Leave encashment and pending salary', 'Outstanding loan and advance recovery', 'Draft, finalize and download a settlement PDF letter'],
  },
  {
    id: 'reports', icon: FileSpreadsheet, title: 'Reports & Command Palette',
    body: 'Thirteen reports ready for finance, banks and regulators.',
    items: ['Attendance, payroll, bank transfer, EOBI, SESSI, fund, loan, advance and leave reports', 'Export to CSV, Excel with frozen headers, and PDF', 'Dashboard KPIs and trend charts', 'Ctrl+K global search across pages and employees'],
  },
  {
    id: 'rbac-audit', icon: ShieldCheck, title: 'Role Permissions, Audit & Notifications',
    body: 'Control who can do what — and see what changed.',
    items: ['Five seeded roles with 31+ permission codes, fully editable', 'Field-level audit log with old/new value diffs', 'Notification bell for approvals and payroll events', 'Forgot / reset password with single-use expiring tokens'],
  },
];

const PILLS = [
  ['multi-company', 'Multi-company'], ['employees', 'Employees'], ['attendance', 'Attendance'],
  ['leaves-loans', 'Leaves & Loans'], ['payroll', 'Payroll'], ['settlements', 'Settlements'],
  ['reports', 'Reports'], ['rbac-audit', 'Roles & Audit'],
];

export default function FeaturesLandingPage() {
  return (
    <>
      <section className="lp-hero lp-hero-sm">
        <div className="lp-container">
          <div className="lp-hero-top">
            <span className="lp-eyebrow"><span className="lp-eyebrow-dot" /> Platform modules</span>
            <h1 className="lp-h1">Every HR module you need, <span className="lp-highlight">on one clear screen</span></h1>
            <p className="lp-subhead">From onboarding to final settlement — eight connected modules built on the same data, the same permissions and the same audit trail.</p>
            <div className="lp-jump">
              {PILLS.map(([id, label]) => <a key={id} href={`#${id}`}>{label}</a>)}
            </div>
          </div>
        </div>
      </section>

      <section className="lp-sec lp-sec-linen">
        <div className="lp-container">
          <div className="lp-grid-2">
            {MODULES.map(({ id, icon: Icon, title, body, items }) => (
              <div key={id} id={id} className="lp-card lp-module">
                <div className="lp-icon-box"><Icon size={20} /></div>
                <h2 className="lp-h3" style={{ fontSize: 20 }}>{title}</h2>
                <p className="lp-p">{body}</p>
                <ul className="lp-list">
                  {items.map((i) => <li key={i}><Check size={15} /> {i}</li>)}
                </ul>
              </div>
            ))}
          </div>
          <p className="lp-center" style={{ marginTop: 28 }}>
            Prefer to try before reading? <Link to="/#sandbox" className="lp-link">Open the interactive sandbox</Link>
          </p>
        </div>
      </section>

      <FinalCtaSection />
    </>
  );
}
