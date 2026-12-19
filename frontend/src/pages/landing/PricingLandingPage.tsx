import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Minus } from 'lucide-react';
import { FinalCtaSection } from '@/components/marketing/MarketingLayout';
import { BillingToggle, PricingCards } from '@/components/marketing/PricingParts';

const ROWS: [string, string, string, string][] = [
  ['Companies included', '1', '5', 'Unlimited'],
  ['Active employees', 'Up to 25', 'Up to 150', 'Unlimited'],
  ['Employee 360° profiles & documents', 'y', 'y', 'y'],
  ['Excel import / export', 'n', 'y', 'y'],
  ['Org chart & approval hierarchy', 'y', 'y', 'y'],
  ['Attendance, shifts & holidays', 'y', 'y', 'y'],
  ['Biometric upload, Ramzan shifts & rosters', 'n', 'y', 'y'],
  ['Leave with business-day math & carry-forward', 'y', 'y', 'y'],
  ['Loans & salary advances', 'n', 'y', 'y'],
  ['13-step payroll engine', 'n', 'y', 'y'],
  ['PDF payslips & bulk ZIP', 'Single PDF', 'y', 'y'],
  ['What-if salary simulator', 'n', 'y', 'y'],
  ['Full & final settlements', 'n', 'n', 'y'],
  ['Reports (CSV / Excel / PDF)', 'Core', '13 reports', '13 reports'],
  ['Custom roles & 31+ permissions', 'Seeded roles', 'y', 'y'],
  ['Field-level audit trail', 'n', 'n', 'y'],
];

function Cell({ v }: { v: string }) {
  if (v === 'y') return <Check size={17} style={{ color: '#16a34a' }} aria-label="Included" />;
  if (v === 'n') return <Minus size={17} style={{ color: 'rgba(18,23,24,0.3)' }} aria-label="Not included" />;
  return <span>{v}</span>;
}

export default function PricingLandingPage() {
  const [annual, setAnnual] = useState(false);
  return (
    <>
      <section className="lp-hero lp-hero-sm">
        <div className="lp-container lp-center">
          <div className="lp-hero-top">
            <span className="lp-eyebrow"><span className="lp-eyebrow-dot" /> Pricing</span>
            <h1 className="lp-h1">Flat pricing, <span className="lp-highlight">zero per-employee surprises</span></h1>
            <p className="lp-subhead">Month-to-month plans with no setup fees. Not sure which tier fits? Use the <Link to="/roi-calculator" className="lp-link">ROI calculator</Link>.</p>
            <BillingToggle annual={annual} onChange={setAnnual} />
          </div>
          <PricingCards annual={annual} />
        </div>
      </section>

      <section className="lp-sec lp-sec-linen">
        <div className="lp-container">
          <div className="lp-sec-head">
            <span className="lp-kicker">Compare plans</span>
            <h2 className="lp-h2">Full feature matrix</h2>
          </div>
          <div className="lp-cmp-wrap">
            <table className="lp-cmp-table">
              <thead>
                <tr><th>Feature</th><th>Starter</th><th className="lp-col-featured">Growth Pro</th><th>Enterprise</th></tr>
              </thead>
              <tbody>
                {ROWS.map((r) => (
                  <tr key={r[0]}>
                    <td><b>{r[0]}</b></td>
                    <td><Cell v={r[1]} /></td>
                    <td className="lp-col-featured"><Cell v={r[2]} /></td>
                    <td><Cell v={r[3]} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <FinalCtaSection />
    </>
  );
}
