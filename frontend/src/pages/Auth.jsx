import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth';
import { useLang } from '../i18n';
import { Alert } from '../ui';

const DEMOS = [['delta@demo.com', 'Factory'], ['alpha@demo.com', 'Supplier'], ['precision@demo.com', 'Manufacturer'], ['admin@indnet.com', 'Admin']];

export function Login() {
  const { t } = useLang();
  const { login } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  const [f, setF] = useState({ email: '', password: '' });
  const [err, setErr] = useState('');
  const submit = async (e) => {
    e.preventDefault(); setErr('');
    try { const u = await login(f.email, f.password); nav(loc.state?.from || (u.role === 'admin' ? '/admin' : '/dashboard')); }
    catch (x) { setErr(x.message); }
  };
  return (
    <div className="page container" style={{ maxWidth: 460 }}>
      <form className="card p-4" onSubmit={submit}>
        <h2 className="mb-3">{t('welcome')}</h2>
        <Alert error={err} />
        <label className="form-label">{t('email')}</label>
        <input className="form-control mb-3" type="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
        <label className="form-label">{t('password')}</label>
        <input className="form-control mb-3" type="password" required value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
        <button className="btn btn-amber w-100">{t('login')}</button>
        <hr />
        <small className="text-secondary d-block mb-2">Demo accounts (password: Demo@123, admin: Admin@123)</small>
        <div className="d-flex flex-wrap gap-2">
          {DEMOS.map(([e, l]) => <button type="button" key={e} className="btn btn-sm btn-outline-secondary" onClick={() => setF({ email: e, password: e === 'admin@indnet.com' ? 'Admin@123' : 'Demo@123' })}>{l}</button>)}
        </div>
        <small className="mt-3">No account? <Link to="/register">{t('register')}</Link></small>
      </form>
    </div>
  );
}

export function Register() {
  const { t } = useLang();
  const { register } = useAuth();
  const nav = useNavigate();
  const [f, setF] = useState({ role: 'factory', email: '', password: '', companyName: '', industry: '', city: '', country: 'Egypt', description: '', capabilities: '' });
  const [err, setErr] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault(); setErr('');
    try { await register(f); nav('/dashboard'); } catch (x) { setErr(x.message); }
  };
  return (
    <div className="page container" style={{ maxWidth: 720 }}>
      <form className="card p-4" onSubmit={submit}>
        <h2 className="mb-3">{t('register')}</h2>
        <Alert error={err} />
        <div className="row g-2 mb-3">
          {['factory', 'supplier', 'manufacturer'].map((r) => (
            <div className="col-4" key={r}>
              <button type="button" className={`btn w-100 ${f.role === r ? 'btn-amber' : 'btn-outline-secondary'}`} onClick={() => setF({ ...f, role: r })}>{t(r)}</button>
            </div>
          ))}
        </div>
        <div className="row g-3">
          <div className="col-md-6"><label className="form-label">{t('email')}</label><input className="form-control" type="email" required value={f.email} onChange={set('email')} /></div>
          <div className="col-md-6"><label className="form-label">{t('password')}</label><input className="form-control" type="password" minLength={8} required value={f.password} onChange={set('password')} /></div>
          <div className="col-md-6"><label className="form-label">{t('company_name')}</label><input className="form-control" required value={f.companyName} onChange={set('companyName')} /></div>
          <div className="col-md-6"><label className="form-label">{t('industry')}</label><input className="form-control" value={f.industry} onChange={set('industry')} /></div>
          <div className="col-md-6"><label className="form-label">{t('city')}</label><input className="form-control" value={f.city} onChange={set('city')} /></div>
          <div className="col-md-6"><label className="form-label">{t('country')}</label><input className="form-control" value={f.country} onChange={set('country')} /></div>
          <div className="col-12"><label className="form-label">{t('capabilities')}</label><input className="form-control" value={f.capabilities} onChange={set('capabilities')} /></div>
          <div className="col-12"><label className="form-label">{t('description')}</label><textarea className="form-control" rows={3} value={f.description} onChange={set('description')} /></div>
        </div>
        <button className="btn btn-amber mt-4">{t('register')}</button>
      </form>
    </div>
  );
}
