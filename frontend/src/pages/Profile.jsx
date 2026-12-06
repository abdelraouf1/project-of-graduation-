import { useState } from 'react';
import { api } from '../api';
import { useAuth } from '../auth';
import { useLang } from '../i18n';
import { Alert, RoleBadge, VerifiedBadge } from '../ui';

export default function Profile() {
  const { t } = useLang();
  const { company, user, reload } = useAuth();
  const [f, setF] = useState({ ...company, capabilities: (company?.capabilities || []).join(', ') });
  const [msg, setMsg] = useState({});
  if (!company) return <div className="page container">No company profile.</div>;
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const save = async (e) => {
    e.preventDefault();
    try { await api('/companies/me', { method: 'PUT', body: f }); await reload(); setMsg({ ok: 'Saved' }); } catch (x) { setMsg({ error: x.message }); }
  };
  return (
    <div className="page container" style={{ maxWidth: 760 }}>
      <h2>{t('nav_profile')} <RoleBadge role={user.role} /> {company.verified && <VerifiedBadge />}</h2>
      <form className="card p-4 mt-3" onSubmit={save}>
        <Alert error={msg.error} ok={msg.ok} />
        <div className="row g-3">
          <div className="col-md-6"><label className="form-label">{t('company_name')}</label><input className="form-control" required value={f.name} onChange={set('name')} /></div>
          <div className="col-md-6"><label className="form-label">{t('industry')}</label><input className="form-control" value={f.industry} onChange={set('industry')} /></div>
          <div className="col-md-6"><label className="form-label">{t('city')}</label><input className="form-control" value={f.city} onChange={set('city')} /></div>
          <div className="col-md-6"><label className="form-label">{t('country')}</label><input className="form-control" value={f.country} onChange={set('country')} /></div>
          <div className="col-12"><label className="form-label">{t('capabilities')}</label><input className="form-control" value={f.capabilities} onChange={set('capabilities')} /></div>
          <div className="col-12"><label className="form-label">{t('description')}</label><textarea className="form-control" rows={4} value={f.description} onChange={set('description')} /></div>
          <div className="col-md-6"><label className="form-label">Certifications</label><input className="form-control" value={f.certifications} onChange={set('certifications')} /></div>
          <div className="col-md-6"><label className="form-label">Website</label><input className="form-control" value={f.website} onChange={set('website')} /></div>
          <div className="col-12"><label className="form-label">Photo URL</label><input className="form-control" value={f.logo_url || ''} onChange={set('logo_url')} /></div>
          {f.logo_url && <div className="col-12"><img className="company-cover" src={f.logo_url} alt="" /></div>}
        </div>
        <button className="btn btn-amber mt-4 align-self-start">{t('save')}</button>
      </form>
    </div>
  );
}
