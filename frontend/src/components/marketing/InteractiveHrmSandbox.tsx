import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Download, Plus } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';

const fmt = (n: number) =>
  n.toLocaleString('en-PK', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function downloadCsv(filename: string, rows: (string | number)[][]) {
  const csv = rows
    .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))
    .join('\r\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

type TabKey = 'payroll' | 'company' | 'attendance' | 'loans' | 'audit';

const TABS: { key: TabKey; label: string }[] = [
  { key: 'payroll', label: '1. 13-Step Payroll' },
  { key: 'company', label: '2. Multi-Company Console' },
  { key: 'attendance', label: '3. Biometric & Shifts' },
  { key: 'loans', label: '4. Loans & Leave Queue' },
  { key: 'audit', label: '5. Audit Diff & Bank CSV' },
];

/* ───────────── Tab 1: Payroll ───────────── */
const PRESETS = [
  { id: 'hamza', name: 'Hamza Raza — G3 Lead', basic: 210000 },
  { id: 'zainab', name: 'Zainab Malik — G2 HRBP', basic: 120000 },
  { id: 'omar', name: 'Omar Siddiqui — G3 Cloud', basic: 235000 },
];

function PayrollTab() {
  const [preset, setPreset] = useState(PRESETS[0]);
  const [basic, setBasic] = useState(PRESETS[0].basic);
  const [absent, setAbsent] = useState(1);
  const [late, setLate] = useState(4);
  const [ot, setOt] = useState(6);
  const [override, setOverride] = useState(true);
  const [loan, setLoan] = useState(true);

  const calc = useMemo(() => {
    const daily = basic / 30;
    const houseRent = basic * (override ? 0.45 : 0.35);
    const medical = 5000;
    const conveyance = 4000;
    const allowances = houseRent + medical + conveyance;
    const otPay = (basic / 30 / 8) * ot * 1.5;
    const effAbsent = absent + Math.floor(late / 3);
    const absentDed = daily * effAbsent;
    const gross = basic + allowances + otPay - absentDed;
    const pf = basic * 0.0833;
    const eobi = 370;
    const loanDed = loan ? 5000 : 0;
    const net = Math.max(gross - pf - eobi - loanDed, 0);
    return { houseRent, medical, conveyance, otPay, effAbsent, absentDed, gross, pf, eobi, loanDed, net };
  }, [basic, absent, late, ot, override, loan]);

  const exportCsv = () =>
    downloadCsv('sample-payslip.csv', [
      ['Line', 'Amount (PKR)'],
      ['Basic Salary', basic.toFixed(2)],
      ['House Rent', calc.houseRent.toFixed(2)],
      ['Medical', calc.medical.toFixed(2)],
      ['Conveyance', calc.conveyance.toFixed(2)],
      ['Overtime', calc.otPay.toFixed(2)],
      ['Absent/Late Deduction', (-calc.absentDed).toFixed(2)],
      ['Gross', calc.gross.toFixed(2)],
      ['Provident Fund (8.33%)', (-calc.pf).toFixed(2)],
      ['EOBI', (-calc.eobi).toFixed(2)],
      ['Loan Recovery', (-calc.loanDed).toFixed(2)],
      ['Net Pay', calc.net.toFixed(2)],
    ]);

  return (
    <div className="lp-sb-split">
      <div className="lp-sb-panel">
        <div className="lp-sb-title">Inputs · pick an employee</div>
        <div className="lp-pills">
          {PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              className={`lp-pill ${preset.id === p.id ? 'active' : ''}`}
              onClick={() => { setPreset(p); setBasic(p.basic); }}
            >
              {p.name}
            </button>
          ))}
        </div>
        <div className="lp-field">
          <label>Basic salary <b>PKR {basic.toLocaleString()}</b></label>
          <input type="range" min={45000} max={300000} step={1000} value={basic} onChange={(e) => setBasic(+e.target.value)} />
        </div>
        <div className="lp-field">
          <label>Absent days <b>{absent}</b></label>
          <input type="range" min={0} max={8} value={absent} onChange={(e) => setAbsent(+e.target.value)} />
        </div>
        <div className="lp-field">
          <label>Late arrivals <b>{late}</b> <span style={{ fontWeight: 400, opacity: 0.6 }}>(3 lates = 1 absent)</span></label>
          <input type="range" min={0} max={9} value={late} onChange={(e) => setLate(+e.target.value)} />
        </div>
        <div className="lp-field">
          <label>Overtime hours <b>{ot}h × 1.5</b></label>
          <input type="range" min={0} max={30} value={ot} onChange={(e) => setOt(+e.target.value)} />
        </div>
        <label className="lp-check">
          <input type="checkbox" checked={override} onChange={(e) => setOverride(e.target.checked)} />
          Employee override on House Rent (45% vs grade default 35%)
        </label>
        <label className="lp-check">
          <input type="checkbox" checked={loan} onChange={(e) => setLoan(e.target.checked)} />
          Active loan — PKR 5,000 installment due this month
        </label>
      </div>

      <div className="lp-sb-panel linen">
        <div className="lp-sb-title">Live payslip breakdown</div>
        <div className="lp-row"><span>Basic salary</span><b>{fmt(basic)}</b></div>
        <div className="lp-row">
          <span>House Rent {override && <span className="badge-warning" style={{ marginLeft: 6 }}>Customized</span>}</span>
          <b className="pos">+{fmt(calc.houseRent)}</b>
        </div>
        <div className="lp-row"><span>Medical + Conveyance (grade)</span><b className="pos">+{fmt(calc.medical + calc.conveyance)}</b></div>
        <div className="lp-row"><span>Overtime pay</span><b className="pos">+{fmt(calc.otPay)}</b></div>
        <div className="lp-row"><span>Absent / late deduction ({calc.effAbsent}d)</span><b className="neg">−{fmt(calc.absentDed)}</b></div>
        <div className="lp-row"><span><b>Gross salary</b></span><b>{fmt(calc.gross)}</b></div>
        <div className="lp-row"><span>Provident Fund (8.33%)</span><b className="neg">−{fmt(calc.pf)}</b></div>
        <div className="lp-row"><span>EOBI</span><b className="neg">−{fmt(calc.eobi)}</b></div>
        <div className="lp-row"><span>Loan recovery</span><b className="neg">−{fmt(calc.loanDed)}</b></div>
        <div className="lp-row total"><span>Net take-home</span><span>PKR {fmt(calc.net)}</span></div>
        <button type="button" className="btn-ghost lp-btn-sm" style={{ marginTop: 14 }} onClick={exportCsv}>
          <Download size={14} /> Download sample payslip CSV
        </button>
      </div>
    </div>
  );
}

/* ───────────── Tab 2: Multi-company ───────────── */
interface Co { id: number; name: string; city: string; depts: number; staff: number; active: boolean }

function CompanyTab() {
  const [list, setList] = useState<Co[]>([
    { id: 1, name: 'Fieldzenpro', city: 'Lahore', depts: 6, staff: 19, active: true },
    { id: 2, name: 'Apex Technologies (Pvt.) Ltd.', city: 'Islamabad', depts: 2, staff: 2, active: true },
    { id: 3, name: 'Indus FinTech Solutions', city: 'Karachi', depts: 2, staff: 2, active: true },
    { id: 4, name: 'NorthStar Logistics Corp', city: 'Islamabad', depts: 0, staff: 0, active: false },
  ]);
  const [filter, setFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [sel, setSel] = useState(1);
  const [name, setName] = useState('');
  const [city, setCity] = useState('');
  const [msg, setMsg] = useState('');

  const shown = list.filter((c) => (filter === 'all' ? true : filter === 'active' ? c.active : !c.active));
  const current = list.find((c) => c.id === sel) ?? list[0];

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const id = Math.max(...list.map((c) => c.id)) + 1;
    setList([...list, { id, name: name.trim(), city: city.trim() || '—', depts: 0, staff: 0, active: true }]);
    setSel(id);
    setName('');
    setCity('');
    setMsg('Company created — zero page hops.');
  };

  const toggle = () => {
    setList(list.map((c) => (c.id === current.id ? { ...c, active: !c.active } : c)));
    setMsg(`${current.name} is now ${current.active ? 'inactive' : 'active'}.`);
  };

  return (
    <>
      <div className="lp-pills" style={{ alignItems: 'center' }}>
        {(['all', 'active', 'inactive'] as const).map((f) => (
          <button key={f} type="button" className={`lp-pill ${filter === f ? 'active' : ''}`} onClick={() => setFilter(f)}>
            {f === 'all' ? 'All' : f === 'active' ? 'Active' : 'Inactive'}
          </button>
        ))}
        <form onSubmit={add} style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginLeft: 'auto' }}>
          <input className="lp-input" style={{ width: 180 }} placeholder="Company name" value={name} onChange={(e) => setName(e.target.value)} />
          <input className="lp-input" style={{ width: 110 }} placeholder="City" value={city} onChange={(e) => setCity(e.target.value)} />
          <button type="submit" className="btn-primary lp-btn-sm"><Plus size={14} /> Add</button>
        </form>
      </div>
      <div className="lp-sb-split">
        <div className="lp-sb-panel">
          <div className="lp-sb-title">Companies using the platform</div>
          {shown.length === 0 && <p className="lp-p">No companies match this filter.</p>}
          {shown.map((c) => (
            <button key={c.id} type="button" className={`lp-list-item ${c.id === current.id ? 'active' : ''}`} onClick={() => setSel(c.id)}>
              <span>
                <b>{c.name}</b>
                <br />
                <span style={{ opacity: 0.6 }}>{c.city} · {c.depts} depts · {c.staff} employees</span>
              </span>
              <span className={c.active ? 'badge-success' : 'badge-neutral'}>{c.active ? 'Active' : 'Inactive'}</span>
            </button>
          ))}
        </div>
        <div className="lp-sb-panel linen">
          <div className="lp-sb-title">Inline inspector</div>
          <h3 className="lp-h3">{current.name}</h3>
          <div className="lp-row"><span>City</span><b>{current.city}</b></div>
          <div className="lp-row"><span>Departments</span><b>{current.depts}</b></div>
          <div className="lp-row"><span>Active employees</span><b>{current.staff}</b></div>
          <div className="lp-row"><span>Status</span><span className={current.active ? 'badge-success' : 'badge-neutral'}>{current.active ? 'Active' : 'Inactive'}</span></div>
          <button type="button" className="btn-primary lp-btn-sm" style={{ marginTop: 12 }} onClick={toggle}>
            Toggle active / inactive
          </button>
          {msg && <p className="lp-note" role="status">{msg}</p>}
        </div>
      </div>
    </>
  );
}

/* ───────────── Tab 3: Attendance ───────────── */
const SHIFTS = [
  { id: 'gen', label: 'General 09:00–17:00 · 15m grace', start: 540, end: 1020, grace: 15, std: 8 },
  { id: 'ram', label: 'Ramzan 08:00–14:00 · 6h', start: 480, end: 840, grace: 15, std: 6 },
  { id: 'ngt', label: 'Night Support 22:00–06:00', start: 1320, end: 1800, grace: 20, std: 8 },
];
const PUNCHES = [
  { id: 'ok', label: 'On-time', inOff: -4, outOff: 5 },
  { id: 'late', label: 'Late', inOff: 34, outOff: 0 },
  { id: 'half', label: 'Half-day', inOff: 150, outOff: -120 },
  { id: 'ot', label: '+2h OT', inOff: 0, outOff: 120 },
  { id: 'miss', label: 'Missing punch', inOff: null, outOff: null },
] as const;
const PEOPLE = ['Hamza Raza', 'Zainab Malik', 'Bilal Ahmed', 'Ayesha Siddiqa'];

const hhmm = (m: number) => {
  const mm = ((m % 1440) + 1440) % 1440;
  return `${String(Math.floor(mm / 60)).padStart(2, '0')}:${String(mm % 60).padStart(2, '0')}`;
};

function AttendanceTab() {
  const [shiftId, setShiftId] = useState('gen');
  const [picks, setPicks] = useState<string[]>(['ok', 'late', 'half', 'ot']);
  const shift = SHIFTS.find((s) => s.id === shiftId)!;

  const rows = PEOPLE.map((p, i) => {
    const punch = PUNCHES.find((x) => x.id === picks[i])!;
    if (punch.inOff === null || punch.outOff === null) {
      return { p, i, tin: '—', tout: '—', work: 0, lateMin: 0, ot: 0, status: 'Absent' as const };
    }
    const tin = shift.start + punch.inOff;
    const tout = shift.end + punch.outOff;
    const workMin = tout - tin;
    const lateMin = punch.inOff > shift.grace ? punch.inOff : 0;
    const ot = Math.max(workMin / 60 - shift.std, 0);
    let status: 'Present' | 'Late' | 'HalfDay' | 'Absent' = 'Present';
    if (workMin < (shift.std * 60) / 2) status = 'HalfDay';
    else if (lateMin > 0) status = 'Late';
    return { p, i, tin: hhmm(tin), tout: hhmm(tout), work: workMin / 60, lateMin, ot, status };
  });

  const badge = (s: string) =>
    s === 'Present' ? 'badge-success' : s === 'Late' ? 'badge-warning' : s === 'HalfDay' ? 'badge-info' : 'badge-error';

  return (
    <>
      <div className="lp-pills">
        {SHIFTS.map((s) => (
          <button key={s.id} type="button" className={`lp-pill ${shiftId === s.id ? 'active' : ''}`} onClick={() => setShiftId(s.id)}>
            {s.label}
          </button>
        ))}
      </div>
      <div className="lp-sb-panel">
        <div className="lp-sb-title">Punch simulator — status is recalculated live</div>
        <div className="lp-mini-table-wrap">
          <table className="lp-mini-table">
            <thead>
              <tr><th>Employee</th><th>Punch</th><th>In</th><th>Out</th><th>Work</th><th>Late</th><th>OT</th><th>Status</th></tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.p}>
                  <td><b>{r.p}</b></td>
                  <td>
                    <select
                      className="lp-select"
                      style={{ minHeight: 34, padding: '4px 8px' }}
                      value={picks[r.i]}
                      aria-label={`Punch for ${r.p}`}
                      onChange={(e) => setPicks(picks.map((v, idx) => (idx === r.i ? e.target.value : v)))}
                    >
                      {PUNCHES.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}
                    </select>
                  </td>
                  <td>{r.tin}</td>
                  <td>{r.tout}</td>
                  <td>{r.work.toFixed(1)}h</td>
                  <td>{r.lateMin}m</td>
                  <td>{r.ot.toFixed(1)}h</td>
                  <td><span className={badge(r.status)}>{r.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="lp-note">Rules mirror the real engine: grace window, late minutes, half-day threshold and overtime above standard hours.</p>
      </div>
    </>
  );
}

/* ───────────── Tab 4: Loans & Leave ───────────── */
interface Leave { id: number; who: string; type: string; days: number; status: 'Pending' | 'Approved' | 'Rejected' }

function LoansTab() {
  const [amount, setAmount] = useState(100000);
  const [months, setMonths] = useState(3);
  const [leaves, setLeaves] = useState<Leave[]>([
    { id: 1, who: 'Mehwish Hayat', type: 'Annual · Dec 28–30', days: 3, status: 'Pending' },
    { id: 2, who: 'Bilal Ahmed', type: 'Sick · Dec 21', days: 1, status: 'Pending' },
    { id: 3, who: 'Hira Khan', type: 'Annual · Dec 22–24 (holiday week)', days: 2, status: 'Pending' },
  ]);
  const [balance, setBalance] = useState(14);

  const schedule = useMemo(() => {
    const total = Math.round(amount * 100);
    const base = Math.floor(total / months);
    const out: { n: number; due: string; amt: number; rem: number }[] = [];
    let paid = 0;
    for (let i = 1; i <= months; i++) {
      const cents = i === months ? total - base * (months - 1) : base;
      paid += cents;
      const d = new Date(2027, i - 1, 1);
      out.push({ n: i, due: d.toISOString().slice(0, 10), amt: cents / 100, rem: (total - paid) / 100 });
    }
    return out;
  }, [amount, months]);

  const act = (id: number, status: 'Approved' | 'Rejected') => {
    const l = leaves.find((x) => x.id === id);
    if (!l || l.status !== 'Pending') return;
    if (status === 'Approved') setBalance((b) => Math.max(b - l.days, 0));
    setLeaves(leaves.map((x) => (x.id === id ? { ...x, status } : x)));
  };

  return (
    <div className="lp-sb-split">
      <div className="lp-sb-panel">
        <div className="lp-sb-title">Decimal-exact loan amortization</div>
        <div className="lp-field">
          <label>Loan amount (PKR)</label>
          <input className="lp-input" type="number" min={1000} step={1000} value={amount} onChange={(e) => setAmount(Math.max(+e.target.value || 0, 1000))} />
        </div>
        <div className="lp-pills">
          {[3, 6, 12].map((m) => (
            <button key={m} type="button" className={`lp-pill ${months === m ? 'active' : ''}`} onClick={() => setMonths(m)}>{m} months</button>
          ))}
        </div>
        <div className="lp-mini-table-wrap" style={{ maxHeight: 250, overflowY: 'auto' }}>
          <table className="lp-mini-table">
            <thead><tr><th>#</th><th>Due</th><th>Installment</th><th>Remaining</th></tr></thead>
            <tbody>
              {schedule.map((s) => (
                <tr key={s.n}><td>{s.n}</td><td>{s.due}</td><td><b>{fmt(s.amt)}</b></td><td>{fmt(s.rem)}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="lp-note">The last installment absorbs the remainder — try 100,000 over 3 months.</p>
      </div>

      <div className="lp-sb-panel linen">
        <div className="lp-sb-title">Manager leave queue · balance {balance} days</div>
        {leaves.map((l) => (
          <div key={l.id} className="lp-row" style={{ alignItems: 'flex-start' }}>
            <span>
              <b>{l.who}</b>
              <br />
              <span style={{ opacity: 0.65 }}>{l.type} · {l.days} business day(s)</span>
            </span>
            {l.status === 'Pending' ? (
              <span style={{ display: 'flex', gap: 6 }}>
                <button type="button" className="btn-primary lp-btn-sm" onClick={() => act(l.id, 'Approved')}>Approve</button>
                <button type="button" className="btn-ghost lp-btn-sm" onClick={() => act(l.id, 'Rejected')}>Reject</button>
              </span>
            ) : (
              <span className={l.status === 'Approved' ? 'badge-success' : 'badge-error'}>{l.status}</span>
            )}
          </div>
        ))}
        <p className="lp-note">Weekends and public holidays are excluded automatically; approvals check the manager relationship.</p>
      </div>
    </div>
  );
}

/* ───────────── Tab 5: Audit & Bank CSV ───────────── */
const EVENTS = [
  {
    id: 'inc', label: 'SalaryIncrement · Created',
    old: null as string | null,
    neu: '{\n  "EmployeeId": 4,\n  "OldBasicSalary": 135000,\n  "NewBasicSalary": 150000,\n  "EffectiveDate": "2026-07-01",\n  "Reason": "Annual appraisal 2026"\n}',
  },
  {
    id: 'co', label: 'Company · Updated',
    old: '{\n  "IsActive": true,\n  "Name": "NorthStar Logistics"\n}',
    neu: '{\n  "IsActive": false,\n  "Name": "NorthStar Logistics Corp"\n}',
  },
  {
    id: 'pw', label: 'User · Password reset',
    old: '{\n  "PasswordHash": "***"\n}',
    neu: '{\n  "PasswordHash": "***"\n}',
  },
];
const BANK = [
  { code: 'DEMO-001', name: 'Hamza Raza', iban: 'PK36HABB0000000000001000', bank: 'HBL', net: 188420.5 },
  { code: 'DEMO-002', name: 'Zainab Malik', iban: 'PK36MEZN0000000000001001', bank: 'Meezan Bank', net: 109875.25 },
  { code: 'DEMO-003', name: 'Bilal Ahmed', iban: 'PK36UNIL0000000000001002', bank: 'UBL', net: 71240.0 },
];

function AuditTab() {
  const [sel, setSel] = useState(EVENTS[0].id);
  const ev = EVENTS.find((e) => e.id === sel)!;
  return (
    <div className="lp-sb-split">
      <div className="lp-sb-panel">
        <div className="lp-sb-title">Field-level audit trail</div>
        {EVENTS.map((e) => (
          <button key={e.id} type="button" className={`lp-list-item ${sel === e.id ? 'active' : ''}`} onClick={() => setSel(e.id)}>
            <span><b>{e.label}</b></span>
            <span className="badge-neutral">view diff</span>
          </button>
        ))}
        <div className="lp-sb-title" style={{ marginTop: 10 }}>Old values</div>
        <pre className="lp-code">{ev.old ?? '— (new record)'}</pre>
        <div className="lp-sb-title">New values</div>
        <pre className="lp-code">{ev.neu}</pre>
        <p className="lp-note">Secrets are automatically masked as <code>***</code> before they reach the log.</p>
      </div>
      <div className="lp-sb-panel linen">
        <div className="lp-sb-title">Bank transfer register</div>
        <div className="lp-mini-table-wrap">
          <table className="lp-mini-table">
            <thead><tr><th>Employee</th><th>Bank</th><th>Net (PKR)</th></tr></thead>
            <tbody>
              {BANK.map((b) => (
                <tr key={b.code}><td><b>{b.name}</b><br /><span style={{ opacity: 0.6, fontSize: 11.5 }}>{b.iban}</span></td><td>{b.bank}</td><td>{fmt(b.net)}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
        <button
          type="button"
          className="btn-primary lp-btn-sm"
          style={{ marginTop: 12 }}
          onClick={() =>
            downloadCsv('bank-transfer.csv', [
              ['Code', 'Name', 'Bank', 'IBAN', 'Net Pay'],
              ...BANK.map((b) => [b.code, b.name, b.bank, b.iban, b.net.toFixed(2)]),
            ])
          }
        >
          <Download size={14} /> Export bank transfer CSV
        </button>
      </div>
    </div>
  );
}

/* ───────────── Shell ───────────── */
export function InteractiveHrmSandbox() {
  const [tab, setTab] = useState<TabKey>('payroll');
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  return (
    <div className="lp-sandbox" id="sandbox">
      <div className="lp-sb-chrome">
        <div className="lp-sb-left">
          <div className="lp-sb-dots" aria-hidden="true"><span /><span /><span /></div>
          <div className="lp-sb-company">Workspace: Apex Technologies (Pvt.) Ltd. · FY 2026</div>
        </div>
        <div className="lp-sb-tabs" role="tablist" aria-label="Interactive product views">
          {TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={tab === t.key}
              className={`lp-sb-tab ${tab === t.key ? 'active' : ''}`}
              onClick={() => setTab(t.key)}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>
      <div className="lp-sb-body">
        {tab === 'payroll' && <PayrollTab />}
        {tab === 'company' && <CompanyTab />}
        {tab === 'attendance' && <AttendanceTab />}
        {tab === 'loans' && <LoansTab />}
        {tab === 'audit' && <AuditTab />}
      </div>
      <div className="lp-sb-foot">
        <span>Exploring a live client-side sandbox — zero signup required.</span>
        <Link to={isAuthenticated ? '/dashboard' : '/register'} className="btn-primary">
          Continue in Full Workspace <ArrowRight size={14} />
        </Link>
      </div>
    </div>
  );
}
