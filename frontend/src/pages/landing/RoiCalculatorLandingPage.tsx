import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { FinalCtaSection } from '@/components/marketing/MarketingLayout';

const usd = (n: number) => `${n < 0 ? '−' : ''}$${Math.abs(Math.round(n)).toLocaleString('en-US')}`;

export default function RoiCalculatorLandingPage() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const [employees, setEmployees] = useState(85);
  const [companies, setCompanies] = useState(3);
  const [legacy, setLegacy] = useState(18);
  const [hours, setHours] = useState(22);
  const [rate, setRate] = useState(30);

  const r = useMemo(() => {
    const extraBlocks = employees > 400 ? Math.ceil((employees - 400) / 100) : 0;
    const tier =
      employees <= 30 && companies <= 1
        ? { name: 'Growth HR & Payroll', price: 149 }
        : employees <= 120 && companies <= 5
          ? { name: 'Multi-Entity Business', price: 349 }
          : { name: 'Enterprise Group', price: 699 + extraBlocks * 100 };
    const legacyAnnual = employees * legacy * 12;
    const hrmAnnual = tier.price * 12;
    const licence = legacyAnnual - hrmAnnual;
    const hoursSaved = Math.round(hours * 12 * 0.8);
    const labour = hoursSaved * rate;
    const net = licence + labour;
    return { tier, legacyAnnual, hrmAnnual, licence, hoursSaved, labour, net, three: net * 3 };
  }, [employees, companies, legacy, hours, rate]);

  const maxBar = Math.max(r.legacyAnnual, r.hrmAnnual, 1);

  const slider = (label: string, value: number, set: (n: number) => void, min: number, max: number, show: string, step = 1) => (
    <div className="lp-field">
      <label>{label} <b>{show}</b></label>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => set(+e.target.value)} />
    </div>
  );

  return (
    <>
      <section className="lp-hero lp-hero-sm">
        <div className="lp-container">
          <div className="lp-hero-top">
            <span className="lp-eyebrow"><span className="lp-eyebrow-dot" /> Free tool</span>
            <h1 className="lp-h1">HR &amp; payroll <span className="lp-highlight">ROI calculator</span></h1>
            <p className="lp-subhead">Estimate your yearly savings from replacing per-seat HR software and manual attendance and payroll work. Assumes 80% of manual effort is automated.</p>
          </div>
        </div>
      </section>

      <section className="lp-sec lp-sec-linen">
        <div className="lp-container">
          <div className="lp-grid-2" style={{ alignItems: 'start' }}>
            <div className="lp-card">
              <h2 className="lp-h3">Your organization</h2>
              {slider('Active employees', employees, setEmployees, 10, 500, String(employees))}
              {slider('Companies / subsidiaries', companies, setCompanies, 1, 10, String(companies))}
              {slider('Current software cost per employee / month', legacy, setLegacy, 8, 35, `$${legacy}`)}
              {slider('Monthly hours on manual attendance & payroll', hours, setHours, 6, 60, `${hours} h`)}
              {slider('Blended hourly admin cost', rate, setRate, 15, 60, `$${rate}/h`)}
              <p className="lp-note">Recommended plan: <b>{r.tier.name}</b> at ${r.tier.price}/mo</p>
            </div>

            <div className="lp-result-card">
              <div className="lp-grid-2" style={{ gap: 12 }}>
                <div className="lp-stat"><div className="lp-stat-val" style={{ color: 'var(--color-honey)' }}>{usd(r.licence)}</div><div className="lp-stat-lbl">Annual software savings</div></div>
                <div className="lp-stat"><div className="lp-stat-val">{r.hoursSaved} h</div><div className="lp-stat-lbl">Admin hours saved / year</div></div>
                <div className="lp-stat"><div className="lp-stat-val" style={{ color: 'var(--color-honey)' }}>{usd(r.net)}</div><div className="lp-stat-lbl">Total annual net ROI</div></div>
                <div className="lp-stat"><div className="lp-stat-val">{usd(r.three)}</div><div className="lp-stat-lbl">3-year cumulative savings</div></div>
              </div>
              <div style={{ marginTop: 18 }}>
                <div className="lp-stat-lbl" style={{ marginBottom: 6 }}>Current software · {usd(r.legacyAnnual)}/yr</div>
                <div className="lp-bar-track"><div className="lp-bar-fill dark" style={{ width: `${(r.legacyAnnual / maxBar) * 100}%`, background: '#9ca3af' }} /></div>
                <div className="lp-stat-lbl" style={{ margin: '12px 0 6px' }}>Enterprise HRM · {usd(r.hrmAnnual)}/yr</div>
                <div className="lp-bar-track"><div className="lp-bar-fill" style={{ width: `${(r.hrmAnnual / maxBar) * 100}%` }} /></div>
              </div>
              <div style={{ marginTop: 22 }}>
                <Link to={isAuthenticated ? '/dashboard' : '/register'} className="btn-primary">
                  {isAuthenticated ? 'Open Dashboard' : 'Start your workspace'} <ArrowRight size={16} />
                </Link>
              </div>
            </div>
          </div>
          <p className="lp-note lp-center" style={{ marginTop: 20 }}>Estimates are illustrative and based on the inputs above; your results will vary.</p>
        </div>
      </section>

      <FinalCtaSection />
    </>
  );
}
