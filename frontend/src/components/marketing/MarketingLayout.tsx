import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { ArrowRight, Menu, X } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';

const NAV = [
  { label: 'Sandbox', to: '/#sandbox', match: false },
  { label: 'Modules', to: '/features', match: true },
  { label: 'Solutions', to: '/solutions', match: true },
  { label: 'Pricing', to: '/pricing', match: true },
  { label: 'ROI Calculator', to: '/roi-calculator', match: true },
  { label: 'Security', to: '/security', match: true },
];

export function BrandMark() {
  return (
    <Link to="/" className="lp-brand" aria-label="Enterprise HRM home">
      <span className="lp-brand-badge">E</span>
      <span className="lp-brand-name">Enterprise HRM</span>
    </Link>
  );
}

export function MarketingLayout() {
  const location = useLocation();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
    if (location.hash) {
      const id = location.hash.slice(1);
      let tries = 0;
      const attempt = () => {
        const el = document.getElementById(id);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        } else if (tries < 10) {
          tries += 1;
          window.setTimeout(attempt, 80);
        }
      };
      attempt();
    } else {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }
  }, [location.pathname, location.hash]);

  const authButtons = isAuthenticated ? (
    <Link to="/dashboard" className="btn-primary">
      Open Dashboard <ArrowRight size={15} />
    </Link>
  ) : (
    <>
      <Link to="/login" className="btn-ghost">Sign In</Link>
      <Link to="/register" className="btn-primary">
        Start Free <ArrowRight size={15} />
      </Link>
    </>
  );

  return (
    <div className="lp-shell">
      <div className="lp-ribbon">
        <div className="lp-container lp-ribbon-inner">
          <span className="lp-ribbon-pill">New</span>
          <span>Multi-Company HR, Biometric Attendance &amp; 13-Step Payroll</span>
          <Link to="/#sandbox">Try Live Sandbox ↓</Link>
        </div>
      </div>

      <header className="lp-nav">
        <div className="lp-container lp-nav-inner">
          <BrandMark />
          <nav className="lp-nav-links" aria-label="Primary">
            {NAV.map((n) =>
              n.match ? (
                <NavLink key={n.to} to={n.to} className={({ isActive }) => (isActive ? 'active' : '')}>
                  {n.label}
                </NavLink>
              ) : (
                <Link key={n.to} to={n.to}>{n.label}</Link>
              )
            )}
          </nav>
          <div className="lp-nav-actions">{authButtons}</div>
          <button
            type="button"
            id="navToggle"
            className="lp-nav-toggle"
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
        <div className={`lp-mobile-drawer ${open ? 'open' : ''}`}>
          {NAV.map((n) => (
            <Link key={n.to} to={n.to} className="lp-mlink">{n.label}</Link>
          ))}
          <Link to="/about" className="lp-mlink">About</Link>
          <div className="lp-mobile-actions">{authButtons}</div>
        </div>
      </header>

      <main className="lp-main">
        <Outlet />
      </main>

      <footer className="lp-footer">
        <div className="lp-container">
          <div className="lp-footer-grid">
            <div>
              <BrandMark />
              <p className="lp-p" style={{ margin: '14px 0 10px', maxWidth: 320 }}>
                Multi-company HR, biometric attendance, leave, loans, and a 13-step automated payroll engine on one clean screen.
              </p>
              <p style={{ fontSize: 14, margin: '0 0 10px' }}>
                <a href="mailto:support@fieldzenpro.com" className="lp-link">support@fieldzenpro.com</a>
              </p>
              <span className="pill-tag">Web · Tablet · 360px Mobile Ready</span>
            </div>
            <div>
              <h4>Platform Modules</h4>
              <ul>
                <li><Link to="/features#payroll">13-Step Payroll Engine</Link></li>
                <li><Link to="/features#multi-company">Multi-Company Admin</Link></li>
                <li><Link to="/features#employees">Employee 360° &amp; Org Chart</Link></li>
                <li><Link to="/features#attendance">Attendance &amp; Biometric</Link></li>
                <li><Link to="/features#leaves-loans">Leaves, Loans &amp; Advances</Link></li>
                <li><Link to="/features#reports">13 Excel / PDF Reports</Link></li>
              </ul>
            </div>
            <div>
              <h4>Solutions &amp; Roles</h4>
              <ul>
                <li><Link to="/solutions#tech">Software &amp; Tech Teams</Link></li>
                <li><Link to="/solutions#holding">Multi-Entity Groups</Link></li>
                <li><Link to="/solutions#healthcare">Healthcare &amp; Shift Ops</Link></li>
                <li><Link to="/solutions#field">Retail &amp; Field Crews</Link></li>
                <li><Link to="/solutions#rbac">Role-Based Staff Portals</Link></li>
              </ul>
            </div>
            <div>
              <h4>Compare &amp; Tools</h4>
              <ul>
                <li><Link to="/#sandbox">Interactive Live Sandbox</Link></li>
                <li><Link to="/roi-calculator">HR &amp; Payroll ROI Calculator</Link></li>
                <li><Link to="/pricing">Transparent Flat Pricing</Link></li>
                <li><Link to="/#comparison">ERP &amp; Spreadsheet Comparison</Link></li>
              </ul>
            </div>
            <div>
              <h4>Company &amp; Trust</h4>
              <ul>
                <li><Link to="/about">About &amp; Architecture</Link></li>
                <li><Link to="/security">Security &amp; Audit Controls</Link></li>
                <li><Link to="/privacy">Privacy Policy</Link></li>
                <li><Link to="/terms">Terms of Service</Link></li>
                <li><Link to="/login">Sign In</Link></li>
                <li><Link to="/register">Create Workspace</Link></li>
              </ul>
            </div>
          </div>
          <div className="lp-footer-bottom">
            <span>© 2026 Enterprise HRM. All rights reserved.</span>
            <span>Engineered for fast single-screen clarity across Web, Tablet &amp; Mobile.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

export function FinalCtaSection() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  return (
    <section className="lp-cta-dark">
      <div className="lp-container" style={{ maxWidth: 780 }}>
        <h2>See your entire workforce on one screen in the next 10 seconds</h2>
        <p>
          No credit card, no sales gate, and no spreadsheet maze. Open your workspace now, or explore the live sandbox first.
        </p>
        <div className="lp-cta-row" style={{ marginBottom: 0 }}>
          <Link to={isAuthenticated ? '/dashboard' : '/register'} className="btn-primary">
            {isAuthenticated ? 'Open Dashboard' : 'Create Free Workspace'} <ArrowRight size={16} />
          </Link>
          <Link to="/roi-calculator" className="btn-ghost">Calculate Your ROI</Link>
        </div>
      </div>
    </section>
  );
}
