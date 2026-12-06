import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { useLang } from '../i18n';
import { Reveal, RoleBadge, VerifiedBadge } from '../ui';

export function CompanyCard({ c, extra }) {
  const { t } = useLang();
  return (
    <div className="card lift h-100 p-3">
      {c.logo_url && <img className="company-cover" src={c.logo_url} alt="" loading="lazy" decoding="async" />}
      <div className="d-flex justify-content-between align-items-start mb-2">
        <h5 className="mb-0">{c.name}</h5>{c.verified && <VerifiedBadge />}
      </div>
      <div className="mb-2"><RoleBadge role={c.role} /> <small className="text-secondary ms-1">{c.industry} · {c.city}</small></div>
      <p className="text-secondary small flex-grow-1">{c.description}</p>
      <div className="mb-3">{c.capabilities?.slice(0, 4).map((x) => <span key={x} className="badge text-bg-secondary me-1">{x}</span>)}</div>
      {extra}
      <Link to={`/companies/${c.id}`} className="btn btn-outline-amber btn-sm">{t('view')}</Link>
    </div>
  );
}

export default function Directory() {
  const { t } = useLang();
  const [f, setF] = useState({ q: '', role: '', city: '', verified: false });
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const id = setTimeout(() => {
      const p = new URLSearchParams();
      if (f.q) p.set('q', f.q); if (f.role) p.set('role', f.role); if (f.city) p.set('city', f.city); if (f.verified) p.set('verified', 'true');
      api('/companies?' + p).then(setRows).finally(() => setLoading(false));
    }, 250);
    return () => clearTimeout(id);
  }, [f]);
  return (
    <div className="page container">
      <h2 className="mb-4">{t('nav_directory')}</h2>
      <div className="card p-3 mb-4"><div className="row g-2 align-items-center">
        <div className="col-lg-5"><input className="form-control" placeholder={t('search')} value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} /></div>
        <div className="col-lg-2"><select className="form-select" value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })}>
          <option value="">{t('all_roles')}</option>{['factory', 'supplier', 'manufacturer'].map((r) => <option key={r} value={r}>{t(r)}</option>)}</select></div>
        <div className="col-lg-3"><input className="form-control" placeholder={t('city')} value={f.city} onChange={(e) => setF({ ...f, city: e.target.value })} /></div>
        <div className="col-lg-2 form-check ps-5"><input id="vo" className="form-check-input" type="checkbox" checked={f.verified} onChange={(e) => setF({ ...f, verified: e.target.checked })} /><label htmlFor="vo" className="form-check-label">{t('verified_only')}</label></div>
      </div></div>
      {loading ? <div className="spinner-border text-warning" /> : rows.length === 0 ? <p className="text-secondary">{t('no_results')}</p> : (
        <div className="row g-4">{rows.map((c, i) => <Reveal key={c.id} delay={(i % 3) * 80} className="col-md-6 col-lg-4"><CompanyCard c={c} /></Reveal>)}</div>
      )}
    </div>
  );
}
