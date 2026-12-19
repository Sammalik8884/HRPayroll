import { useState } from 'react';
import { Check } from 'lucide-react';
import { FinalCtaSection } from '@/components/marketing/MarketingLayout';

export default function AboutLandingPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [company, setCompany] = useState('');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState('');

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !/^\S+@\S+\.\S+$/.test(email)) {
      setErr('Please enter your name and a valid email.');
      return;
    }
    setErr('');
    const body = `Name: ${name}\nCompany: ${company}\n\n${message}`;
    window.location.href = `mailto:support@fieldzenpro.com?subject=${encodeURIComponent('Enterprise HRM onboarding request')}&body=${encodeURIComponent(body)}`;
    setSent(true);
  };

  return (
    <>
      <section className="lp-hero lp-hero-sm">
        <div className="lp-container">
          <div className="lp-hero-top">
            <span className="lp-eyebrow"><span className="lp-eyebrow-dot" /> About</span>
            <h1 className="lp-h1">Ending spreadsheet payroll and <span className="lp-highlight">per-seat HR bloat</span></h1>
            <p className="lp-subhead">Enterprise HRM was built so that small and mid-sized organizations can run people, time and money with the rigor of an enterprise system — without the enterprise price tag.</p>
          </div>
        </div>
      </section>

      <section className="lp-sec lp-sec-linen">
        <div className="lp-container">
          <div className="lp-grid-4" style={{ marginBottom: 36 }}>
            {[['4 layers', 'Domain → Application → Infrastructure → API'], ['45+', 'Domain entities'], ['59', 'Automated unit tests'], ['260+', 'Verified API operations']].map(([v, l]) => (
              <div key={v} className="lp-card lp-stat"><div className="lp-stat-val">{v}</div><div className="lp-stat-lbl">{l}</div></div>
            ))}
          </div>
          <div className="lp-grid-2" style={{ alignItems: 'start' }}>
            <div className="lp-card">
              <h2 className="lp-h3" style={{ fontSize: 20 }}>Our story</h2>
              <p className="lp-p">Payroll mistakes are expensive and invisible until payday. We set out to make the correct path the easy one: exact decimal math, atomic runs, clear overrides and a complete audit trail — wrapped in a responsive interface that works for HR, finance, managers and employees alike.</p>
              <ul className="lp-list">
                {['Clean Architecture with testable business rules', 'React + TypeScript frontend, .NET and SQL Server backend', 'Responsive from 360px phones to desktop', 'Flat, predictable pricing'].map((i) => <li key={i}><Check size={15} /> {i}</li>)}
              </ul>
            </div>
            <div className="lp-card">
              <h2 className="lp-h3" style={{ fontSize: 20 }}>Request custom onboarding</h2>
              <form className="lp-form" onSubmit={submit} noValidate>
                <input className="lp-input" placeholder="Your name" value={name} onChange={(e) => setName(e.target.value)} aria-label="Your name" />
                <input className="lp-input" type="email" placeholder="Work email" value={email} onChange={(e) => setEmail(e.target.value)} aria-label="Work email" />
                <input className="lp-input" placeholder="Company" value={company} onChange={(e) => setCompany(e.target.value)} aria-label="Company" />
                <textarea className="lp-input" placeholder="Tell us about your team and what you need" value={message} onChange={(e) => setMessage(e.target.value)} aria-label="Message" />
                {err && <div className="badge-error" style={{ padding: '8px 12px', borderRadius: 8 }}>{err}</div>}
                {sent && <div className="lp-alert-ok">Thanks! Your email app should open with the request pre-filled. You can also write to support@fieldzenpro.com directly.</div>}
                <button type="submit" className="btn-primary" style={{ justifyContent: 'center' }}>Send request</button>
              </form>
            </div>
          </div>
        </div>
      </section>

      <FinalCtaSection />
    </>
  );
}
