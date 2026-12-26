import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { ArrowRight, ChevronDown, Menu, X } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';

const NAV = [
  { label: 'Sandbox', to: '/#sandbox', match: false },
  { label: 'Modules', to: '/features', match: true },
  { label: 'Solutions', to: '/solutions', match: true },
  { label: 'Pricing', to: '/pricing', match: true },
  { label: 'ROI', to: '/roi-calculator', match: true },
  { label: 'Security', to: '/security', match: true },
];

export function BrandMark() {
  return (
    <Link to="/" className="lp-brand" aria-label="Enterprise HRM home">
      <span className="lp-brand-badge">E</span>
      <span className="lp-brand-name">
        <span className="lp-w-navy">Enterprise</span> <span className="lp-w-green">HRM</span>
      </span>
    </Link>
  );
}

export function MarketingLayout() {
  const location = useLocation();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const [open, setOpen] = useState(false);
  const [prodOpen, setProdOpen] = useState(false);
  const [mobProdOpen, setMobProdOpen] = useState(false);
  const prodRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setOpen(false);
    setProdOpen(false);
    setMobProdOpen(false);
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

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (prodRef.current && !prodRef.current.contains(e.target as Node)) {
        setProdOpen(false);
      }
    };
    document.addEventListener('click', onDocClick);
    return () => document.removeEventListener('click', onDocClick);
  }, []);

  const authButtons = isAuthenticated ? (
    <Link to="/dashboard" className="lp-btn-pill-navy">
      Open Dashboard <ArrowRight size={15} />
    </Link>
  ) : (
    <>
      <Link to="/login" className="lp-btn-pill-soft">Sign In</Link>
      <Link to="/register" className="lp-btn-pill-navy">
        Start Free <ArrowRight size={15} />
      </Link>
    </>
  );

  const suiteItems = (
    <>
      <div className="lp-mega-kicker">FieldZenPro Connected Suite</div>
      <a href="https://fieldzenpro.com/" className="lp-mega-item">
        <span className="lp-mega-ico fzp">FSM</span>
        <span>
          <span className="lp-mega-title">FieldZenPro FSM</span>
          <span className="lp-mega-desc">1-Screen Dispatch, 50+ Truck Simple Mode, Muse AI &amp; 2-way QuickBooks sync.</span>
        </span>
      </a>
      <Link to="/" className="lp-mega-item current">
        <span className="lp-mega-ico hrm">HRM</span>
        <span>
          <span className="lp-mega-title">Enterprise HRM &amp; Payroll (Viewing)</span>
          <span className="lp-mega-desc">13-step statutory payroll, biometric attendance, loans, advances &amp; 1-click ledger sync.</span>
        </span>
      </Link>
      <a href="https://erp.fieldzenpro.com/landing" className="lp-mega-item">
        <span className="lp-mega-ico erp">ERP</span>
        <span>
          <span className="lp-mega-title">FzpERP</span>
          <span className="lp-mega-desc">Commercial &amp; multi-branch ERP: BOQ quotes, warehouses, procurement &amp; ARF payables.</span>
        </span>
      </a>
    </>
  );

  return (
    <div className="lp-shell">
      <div className="lp-pill-shell">
        <header className="lp-nav">
          <div className="lp-nav-inner">
            <BrandMark />
            <nav className="lp-nav-links" aria-label="Primary">
              <div className={`lp-dropdown ${prodOpen ? 'open' : ''}`} id="productsDropdown" ref={prodRef}>
                <button
                  type="button"
                  id="productsDropBtn"
                  className="lp-drop-btn"
                  aria-expanded={prodOpen}
                  onClick={(e) => {
                    e.stopPropagation();
                    setProdOpen((v) => !v);
                  }}
                >
                  <span>Products</span>
                  <ChevronDown size={14} className="lp-drop-caret" />
                </button>
                <div className="lp-mega" role="menu">
                  {suiteItems}
                </div>
              </div>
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
            <button
              type="button"
              id="mobProductsDropBtn"
              className="lp-mlink lp-mob-drop-btn"
              aria-expanded={mobProdOpen}
              onClick={() => setMobProdOpen((v) => !v)}
            >
              <span>Products</span>
              <ChevronDown size={16} style={{ transform: mobProdOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.16s ease' }} />
            </button>
            {mobProdOpen && (
              <div className="lp-mob-mega">
                {suiteItems}
              </div>
            )}
            {NAV.map((n) => (
              <Link key={n.to} to={n.to} className="lp-mlink">{n.label}</Link>
            ))}
            <Link to="/about" className="lp-mlink">About</Link>
            <div className="lp-mobile-actions">{authButtons}</div>
          </div>
        </header>
      </div>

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
