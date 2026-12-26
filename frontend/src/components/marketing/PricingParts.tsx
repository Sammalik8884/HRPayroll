import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';

export const TIERS = [
  {
    name: 'Growth HR & Payroll',
    blurb: 'Complete HR & 13-step payroll for single-entity teams leaving spreadsheets',
    monthly: 149,
    cap: 'Up to 30 employees · 1 company',
    features: [
      'Employee 360° profiles, org chart & documents',
      'Attendance, shifts & holiday-aware business-day leaves',
      '13-step statutory payroll engine & PDF payslips',
      'Mobile employee self-service portal',
      'Role-based staff permissions',
    ],
    featured: false,
  },
  {
    name: 'Multi-Entity Business',
    blurb: 'For growing multi-company groups needing biometric sync, loans & reports',
    monthly: 349,
    cap: 'Up to 120 employees · Up to 5 companies',
    features: [
      'Everything in Growth HR & Payroll',
      'Multi-company admin console under one login',
      'Biometric CSV upload, seasonal shifts & field GPS sync',
      '3-layer custom pay overrides & what-if salary simulator',
      'Loans, salary advances & automatic payroll recovery',
      'Bulk ZIP payslips, Bank IBAN CSV & 13 Excel/PDF reports',
    ],
    featured: true,
  },
  {
    name: 'Enterprise Group',
    blurb: 'For large corporate & contracting groups needing ERP ledger sync & audit control',
    monthly: 699,
    cap: 'Up to 400 employees · Unlimited companies (+$100/mo per extra 100 staff)',
    features: [
      'Everything in Multi-Entity Business',
      'Full & final gratuity settlements with PDF letters',
      '1-click FzpERP & FieldZenPro double-entry ledger sync',
      'Field-level audit trail & 31+ custom role permissions',
      'White-glove data migration & priority SLA support',
    ],
    featured: false,
  },
];

export function PricingCards({ annual }: { annual: boolean }) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  return (
    <>
      <div className="lp-grid-3" style={{ alignItems: 'stretch' }}>
        {TIERS.map((t) => {
          const price = annual ? Math.round(t.monthly * 0.8) : t.monthly;
          return (
            <div key={t.name} className={`lp-price-card ${t.featured ? 'featured' : ''}`}>
              {t.featured && <span className="lp-pop-badge">Most Popular</span>}
              <div className="lp-price-tier">{t.name}</div>
              <p className="lp-p">{t.blurb}</p>
              <div className="lp-price-amt">
                ${price}
                <span>/mo{annual ? ' · billed yearly' : ''}</span>
              </div>
              <div className="lp-price-cap">{t.cap}</div>
              <ul className="lp-list">
                {t.features.map((f) => (
                  <li key={f}><Check size={15} /> {f}</li>
                ))}
              </ul>
              <Link to={isAuthenticated ? '/dashboard' : '/register'} className={t.featured ? 'btn-primary' : 'btn-ghost'}>
                {isAuthenticated ? 'Open Dashboard' : `Start ${t.name}`}
              </Link>
            </div>
          );
        })}
      </div>
      <div className="lp-card" style={{ maxWidth: 880, margin: '22px auto 0', textAlign: 'left', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
        <div>
          <strong style={{ fontSize: 15 }}>Connected Suite Bundle (FzpERP Operations Pro + Enterprise HRM Multi-Entity Business):</strong>
          <p className="lp-p" style={{ marginTop: 4 }}>
            Unify commercial ERP, multi-warehouse inventory &amp; ARF cheque treasury with multi-company 13-step payroll for <b>{annual ? '$649/mo · billed yearly' : '$799/mo'}</b> (save $149/mo + white-glove onboarding included).
          </p>
        </div>
        <a href="https://erp.fieldzenpro.com/landing" className="btn-ghost" style={{ whiteSpace: 'nowrap' }}>Explore FzpERP →</a>
      </div>
    </>
  );
}

export function BillingToggle({ annual, onChange }: { annual: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="lp-toggle" role="group" aria-label="Billing period">
      <button type="button" className={!annual ? 'active' : ''} onClick={() => onChange(false)}>Monthly</button>
      <button type="button" className={annual ? 'active' : ''} onClick={() => onChange(true)}>Annual · Save 20% + $0 Setup</button>
    </div>
  );
}

export function FaqAccordion({ items }: { items: { q: string; a: string }[] }) {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <div className="lp-faq-list">
      {items.map((it, i) => (
        <div key={it.q} className="lp-faq-item">
          <button type="button" className="lp-faq-btn" aria-expanded={open === i} onClick={() => setOpen(open === i ? null : i)}>
            {it.q}
            <span className="lp-faq-icon">{open === i ? '−' : '+'}</span>
          </button>
          {open === i && <div className="lp-faq-body">{it.a}</div>}
        </div>
      ))}
    </div>
  );
}
