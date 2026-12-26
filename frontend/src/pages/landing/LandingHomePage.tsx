import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Building2, Check, Layers, ShieldCheck, Wallet, X } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { FinalCtaSection } from '@/components/marketing/MarketingLayout';
import { InteractiveHrmSandbox } from '@/components/marketing/InteractiveHrmSandbox';
import { BillingToggle, FaqAccordion, PricingCards } from '@/components/marketing/PricingParts';

const FAQ = [
  {
    q: 'Can I test Enterprise HRM without signing up first?',
    a: 'Yes. The interactive sandbox above runs entirely in your browser — simulate payroll, attendance, loans and audit diffs with zero signup. Create a workspace only when you want to keep your data.',
  },
  {
    q: 'How does the 13-step payroll engine work?',
    a: 'Each employee runs through a chain of handlers: attendance summary, absent and late deductions, overtime, allowances, deductions, funds, EOBI, SESSI, loan and advance recovery, gross and net. Runs are atomic — provisional runs can be deleted and re-run, final runs are locked.',
  },
  {
    q: 'Can I manage several companies from one login?',
    a: 'Yes. The Admin Dashboard lets platform admins add, edit, deactivate and delete companies, and shows each company’s department and employee footprint. Deleting a company that still has departments is blocked safely.',
  },
  {
    q: 'Does it work on phones and tablets?',
    a: 'Yes. Every screen is responsive from 360px phones to desktop — tables become cards, modals stay centered and forms stack cleanly.',
  },
  {
    q: 'Is my payroll data safe?',
    a: 'Passwords are hashed, tokens are short-lived and rotated, permissions are role-based, every change is written to a field-level audit log, and all money fields use exact decimal storage. See the Security page for details.',
  },
  {
    q: 'Are there per-employee fees or long contracts?',
    a: 'No. Plans are flat monthly tiers with no per-employee penalties and no lock-in.',
  },
];

const CMP = [
  ['Monthly pricing model', 'Flat tiers from $149/mo', 'Per-employee seats + implementation fees', 'Free, but costs hours every month'],
  ['Multi-company console', '✓ One screen, safe delete rules', 'Separate modules or licences', '✗ One file per entity'],
  ['13-step payroll + loan/advance recovery', '✓ Automatic & atomic', 'Add-on module', '✗ Manual formulas'],
  ['EOBI / SESSI & bank IBAN files', '✓ Built in', 'Custom localisation', '✗ Rebuilt every month'],
  ['Mobile & employee self-service', '✓ 360px responsive portal', 'Partial', '✗ Not available'],
  ['Field-level audit & role permissions', '✓ Included', 'Higher tiers only', '✗ None'],
];

const HRM_SHOTS = [
  {
    kicker: '13-Step Statutory Payroll Engine',
    title: 'Run provisional or locked monthly payrolls with 3-layer grade & custom compensation',
    body: 'Combine Grade defaults, employee-level customized allowances, and one-time monthly bonuses or deductions. Test changes in the What-If Salary Simulator, re-run provisional batches safely, and export PDFs, bulk ZIP payslips, and Bank IBAN CSVs.',
    bar: 'Enterprise HRM · 13-Step Statutory Payroll Engine',
    webp: '/images/hrm/hrm-payroll-engine.webp?v=2026.5',
    png: '/images/hrm/hrm-payroll-engine.png?v=2026.5',
    alt: 'Enterprise HRM 13-Step Statutory Payroll Engine and Payslip Register',
  },
  {
    kicker: 'Multi-Company & Employee 360°',
    title: 'Every company, department, pay grade, document, and reporting line in one place',
    body: 'Switch cleanly across sister companies under one login, view visual org charts, preserve full salary increment history, store verified IDs and contracts, and give employees mobile self-service access to payslips and leaves.',
    bar: 'Multi-Company Admin & Employee 360° Directory',
    webp: '/images/hrm/hrm-employees-orgchart.webp?v=2026.5',
    png: '/images/hrm/hrm-employees-orgchart.png?v=2026.5',
    alt: 'Enterprise HRM Multi-Company Admin and Employee 360 Directory',
  },
  {
    kicker: 'Biometric & Field Crew Attendance',
    title: 'ZKTeco biometric uploads, seasonal shifts, rotating rosters, and GPS technician hours',
    body: 'Configure standard, night, rotating, or seasonal shifts with grace minutes, late-to-absent conversion rules, overtime multipliers, and holiday-aware business-day leave math — or sync verified hours from FieldZenPro FSM.',
    bar: 'Biometric Attendance, Shifts & Field Crew TimeLogs',
    webp: '/images/hrm/hrm-attendance-shifts.webp?v=2026.5',
    png: '/images/hrm/hrm-attendance-shifts.png?v=2026.5',
    alt: 'Enterprise HRM Biometric Attendance Shift Rosters and Leave Management',
  },
  {
    kicker: 'Loans, Settlements & Accounting Bridge',
    title: 'Closed-loop advances, installment loans, gratuity settlements, and balanced ledger posting',
    body: 'Approve salary advances and multi-month loans that auto-recover during monthly payroll, generate full-and-final settlement PDFs, and post balanced Debit = Credit journal vouchers into FzpERP or FieldZenPro.',
    bar: 'Loans, Final Settlements & Double-Entry Ledger Bridge',
    webp: '/images/hrm/hrm-loans-ledger-sync.webp?v=2026.5',
    png: '/images/hrm/hrm-loans-ledger-sync.png?v=2026.5',
    alt: 'Enterprise HRM Loans Advances Final Settlements and Double-Entry Ledger Sync',
  },
];

export default function LandingHomePage() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const [annual, setAnnual] = useState(false);
  const [lightboxShot, setLightboxShot] = useState<{ src: string; title: string } | null>(null);

  useEffect(() => {
    if (!lightboxShot) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxShot(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxShot]);

  return (
    <>
      <section className="lp-hero">
        <div className="lp-container">
          <div className="lp-hero-top">
            <span className="lp-eyebrow">
              <span className="lp-eyebrow-dot" /> Multi-Company HR &amp; 13-Step Payroll · Engineered on Clean Architecture
            </span>
            <h1 className="lp-h1">
              HR &amp; Payroll software <span className="lp-highlight">customized to your organization</span> — without spreadsheet chaos.
            </h1>
            <p className="lp-subhead">
              Most HR suites charge $18–$35 per employee every month and bury simple tasks in menus, while spreadsheets quietly break every payroll. Enterprise HRM keeps companies, attendance, leave, loans and 13-step payroll on one clear screen — with flat team tiers starting at <strong>$149/mo</strong>.
            </p>
            <div className="lp-cta-row">
              <Link to={isAuthenticated ? '/dashboard' : '/register'} className="btn-primary">
                {isAuthenticated ? 'Open Dashboard' : 'Launch Full Workspace'} <ArrowRight size={16} />
              </Link>
              <Link to="/#sandbox" className="btn-ghost">Test Interactive Sandbox Below</Link>
            </div>
            <div className="lp-trust-strip">
              <span className="lp-trust-item"><Check size={15} /> Live sandbox — no signup wall</span>
              <span className="lp-trust-item"><Check size={15} /> Works on 360px phones to desktop</span>
              <span className="lp-trust-item"><Check size={15} /> Month-to-month · no per-employee fees</span>
            </div>
          </div>
          <InteractiveHrmSandbox />
        </div>
      </section>

      <section className="lp-sec lp-sec-paper">
        <div className="lp-container">
          <div className="lp-grid-4">
            {[
              ['13-Step', 'Parallel payroll pipeline'],
              ['3-Layer', 'Month › Employee › Grade priority'],
              ['31+', 'Granular role permissions'],
              ['360px → 4K', 'Responsive phone to desktop'],
            ].map(([v, l]) => (
              <div key={v} className="lp-card lp-card-linen lp-stat">
                <div className="lp-stat-val">{v}</div>
                <div className="lp-stat-lbl">{l}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="lp-sec lp-sec-paper" id="hrm-screenshots">
        <div className="lp-container">
          <div className="lp-sec-head">
            <span className="lp-kicker">Inside Enterprise HRM</span>
            <h2 className="lp-h2">Authentic Enterprise HRM screens — hover to inspect every detail</h2>
            <p className="lp-lead">Hover over any module below to zoom in, or click any screen to expand full resolution.</p>
          </div>
          {HRM_SHOTS.map((s, idx) => {
            const shotEl = (
              <div
                className="zoom-shot js-zoomable"
                data-zoom-title={s.bar}
                onMouseMove={(e) => {
                  const r = e.currentTarget.getBoundingClientRect();
                  const x = Math.max(0, Math.min(100, ((e.clientX - r.left) / r.width) * 100));
                  const y = Math.max(0, Math.min(100, ((e.clientY - r.top) / r.height) * 100));
                  e.currentTarget.style.setProperty('--zx', `${x.toFixed(1)}%`);
                  e.currentTarget.style.setProperty('--zy', `${y.toFixed(1)}%`);
                }}
                onClick={() => setLightboxShot({ src: s.webp, title: s.bar })}
              >
                <div className="zoom-shot-bar">
                  <span className="zoom-shot-dots"><i /><i /><i /></span>
                  <span>{s.bar}</span>
                </div>
                <div className="zoom-viewport">
                  <picture>
                    <source srcSet={s.webp} type="image/webp" />
                    <img decoding="async" src={s.png} alt={s.alt} width={1366} height={768} loading="lazy" />
                  </picture>
                </div>
                <span className="zoom-hint">Hover to zoom · Click to expand</span>
              </div>
            );
            const copyEl = (
              <div>
                <span className="lp-kicker">{s.kicker}</span>
                <h3 className="lp-h3" style={{ fontSize: 'clamp(1.3rem, 2.2vw, 1.65rem)', marginBottom: 12 }}>{s.title}</h3>
                <p className="lp-p" style={{ marginBottom: 18, fontSize: 15.5 }}>{s.body}</p>
                <Link to={isAuthenticated ? '/dashboard' : '/register'} className="btn-primary">
                  {isAuthenticated ? 'Open Dashboard' : 'Explore in Workspace'} <ArrowRight size={15} />
                </Link>
              </div>
            );
            return (
              <div key={s.bar} className={`lp-lane-card ${idx % 2 === 1 ? 'reverse' : ''}`}>
                {idx % 2 === 1 ? <>{shotEl}{copyEl}</> : <>{copyEl}{shotEl}</>}
              </div>
            );
          })}
        </div>
      </section>

      <section className="lp-sec lp-sec-linen">
        <div className="lp-container">
          <div className="lp-sec-head">
            <span className="lp-kicker">Why teams switch</span>
            <h2 className="lp-h2">Why growing companies leave spreadsheets &amp; bloated HR suites</h2>
            <p className="lp-lead">Three problems we solved on purpose.</p>
          </div>
          <div className="lp-grid-3">
            {[
              { icon: Wallet, tag: 'The old pain: payroll by spreadsheet', title: 'Solved: atomic 13-step payroll', body: 'Attendance, overtime, allowances, EOBI, loans and advances flow into one run. Provisional runs can be re-run safely; payslips export as PDF and bulk ZIP.' },
              { icon: Building2, tag: 'The old pain: one tool per entity', title: 'Solved: multi-company console', body: 'Add, edit, deactivate and review every company, its departments and headcount from a single Admin Dashboard.' },
              { icon: Layers, tag: 'The old pain: per-seat surprises', title: 'Solved: flat team tiers', body: 'Predictable monthly plans — no per-employee penalties, no annual lock-in, no implementation invoice.' },
            ].map(({ icon: Icon, tag, title, body }) => (
              <div key={title} className="lp-card">
                <span className="lp-tag">{tag}</span>
                <div className="lp-icon-box"><Icon size={20} /></div>
                <h3 className="lp-h3">{title}</h3>
                <p className="lp-p">{body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="lp-sec lp-sec-paper">
        <div className="lp-container">
          <div className="lp-sec-head">
            <span className="lp-kicker">Core workflows</span>
            <h2 className="lp-h2">Custom-grade HR depth — at modern SaaS speed</h2>
          </div>
          <div className="lp-grid-3">
            {[
              { n: '01', title: 'Layered compensation', body: 'Grade defaults, employee overrides with a “Customized” badge, and one-time month additions — plus a what-if salary simulator.', items: ['Month › Employee › Grade priority', 'Allowances, deductions & funds', 'Increment history preserved'] },
              { n: '02', title: 'Attendance to payroll', body: 'Biometric uploads, Ramzan shifts and rotating rosters feed leave, loans and advances, which recover automatically in payroll.', items: ['Late, half-day & overtime rules', 'Business-day leave & carry-forward', 'Exact-decimal loan schedules'] },
              { n: '03', title: 'Audit & reporting', body: 'Every change is captured as a field-level diff, and 13 reports export to CSV, Excel and PDF in one click.', items: ['Old vs new JSON diffs', 'Bank transfer, EOBI & fund reports', 'Ctrl+K command palette'] },
            ].map((c) => (
              <div key={c.n} className="lp-card">
                <div className="lp-step-num">{c.n}</div>
                <h3 className="lp-h3">{c.title}</h3>
                <p className="lp-p">{c.body}</p>
                <ul className="lp-list">
                  {c.items.map((i) => <li key={i}><Check size={15} /> {i}</li>)}
                </ul>
              </div>
            ))}
          </div>
          <div className="lp-center" style={{ marginTop: 28 }}>
            <Link to="/features" className="lp-link">Explore every module <ArrowRight size={14} /></Link>
          </div>
        </div>
      </section>

      <section className="lp-sec lp-sec-linen" id="comparison" style={{ scrollMarginTop: 90 }}>
        <div className="lp-container">
          <div className="lp-sec-head">
            <span className="lp-kicker">Transparent comparison</span>
            <h2 className="lp-h2">How Enterprise HRM compares</h2>
            <p className="lp-lead">
              Run your own numbers with the <Link to="/roi-calculator" className="lp-link">ROI calculator</Link>.
            </p>
          </div>
          <div className="lp-cmp-wrap">
            <table className="lp-cmp-table">
              <thead>
                <tr>
                  <th>Capability</th>
                  <th className="lp-col-featured">Enterprise HRM</th>
                  <th>Legacy enterprise ERPs</th>
                  <th>Spreadsheets &amp; basic apps</th>
                </tr>
              </thead>
              <tbody>
                {CMP.map((r) => (
                  <tr key={r[0]}>
                    <td><b>{r[0]}</b></td>
                    <td className="lp-col-featured">{r[1]}</td>
                    <td>{r[2]}</td>
                    <td>{r[3].startsWith('✗') ? <span className="lp-no"><X size={13} style={{ verticalAlign: -2 }} /> {r[3].slice(2)}</span> : r[3]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="lp-sec lp-sec-paper" id="pricing" style={{ scrollMarginTop: 90 }}>
        <div className="lp-container lp-center">
          <div className="lp-sec-head">
            <span className="lp-kicker">Predictable team pricing</span>
            <h2 className="lp-h2">Honest pricing with zero per-employee surprises</h2>
            <p className="lp-lead">Try everything in the sandbox first. Upgrade only when you are ready.</p>
          </div>
          <BillingToggle annual={annual} onChange={setAnnual} />
          <PricingCards annual={annual} />
          <p style={{ marginTop: 22 }}>
            <Link to="/pricing" className="lp-link">See the full feature matrix <ArrowRight size={14} /></Link>
          </p>
        </div>
      </section>

      <section className="lp-sec lp-sec-linen" id="faq" style={{ scrollMarginTop: 90 }}>
        <div className="lp-container">
          <div className="lp-sec-head">
            <span className="lp-kicker">FAQ</span>
            <h2 className="lp-h2">Frequently asked questions</h2>
          </div>
          <FaqAccordion items={FAQ} />
          <p className="lp-center" style={{ marginTop: 24 }}>
            <span className="lp-trust-item" style={{ justifyContent: 'center' }}>
              <ShieldCheck size={16} style={{ color: '#16a34a' }} /> Read how we protect your data on the{' '}
              <Link to="/security" className="lp-link">Security page</Link>
            </span>
          </p>
        </div>
      </section>

      <FinalCtaSection />

      <div
        className={`fzp-lightbox ${lightboxShot ? 'open' : ''}`}
        id="fzpLightbox"
        role="dialog"
        aria-modal="true"
        onClick={(e) => {
          if (e.target === e.currentTarget) setLightboxShot(null);
        }}
      >
        <div className="fzp-lightbox-inner">
          <div className="fzp-lightbox-head">
            <span>{lightboxShot?.title || 'Enterprise HRM Module Preview'}</span>
            <button type="button" className="fzp-lightbox-close" onClick={() => setLightboxShot(null)}>
              Close (Esc)
            </button>
          </div>
          {lightboxShot && (
            <img src={lightboxShot.src} alt={lightboxShot.title} width={1366} height={768} />
          )}
        </div>
      </div>
    </>
  );
}
