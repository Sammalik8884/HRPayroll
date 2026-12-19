import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';

export const TIERS = [
  {
    name: 'Starter',
    blurb: 'Ideal for small teams moving off spreadsheets',
    monthly: 49,
    cap: 'Up to 25 employees · 1 company',
    features: [
      'Employee 360° profiles & documents',
      'Attendance, shifts & public holidays',
      'Leave management with business-day math',
      'Payslips (PDF) & core reports',
      'Role-based access control',
    ],
    featured: false,
  },
  {
    name: 'Growth Pro',
    blurb: 'For growing organizations with several entities',
    monthly: 149,
    cap: 'Up to 150 employees · 5 companies',
    features: [
      'Everything in Starter',
      '13-step parallel payroll engine',
      'Loans, advances & auto-recovery',
      'Biometric upload, Ramzan shifts & rosters',
      'What-if salary simulator & bulk ZIP payslips',
      'Excel import / export & 13 reports',
    ],
    featured: true,
  },
  {
    name: 'Enterprise',
    blurb: 'For groups that need unlimited scale and control',
    monthly: 249,
    cap: 'Unlimited employees · unlimited companies',
    features: [
      'Everything in Growth Pro',
      'Full & final settlements with PDF letters',
      'Field-level audit trail & log search',
      'Custom roles & 31+ permission codes',
      'Priority onboarding & workflow setup',
    ],
    featured: false,
  },
];

export function PricingCards({ annual }: { annual: boolean }) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  return (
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
  );
}

export function BillingToggle({ annual, onChange }: { annual: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="lp-toggle" role="group" aria-label="Billing period">
      <button type="button" className={!annual ? 'active' : ''} onClick={() => onChange(false)}>Monthly</button>
      <button type="button" className={annual ? 'active' : ''} onClick={() => onChange(true)}>Annual · Save 20%</button>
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
