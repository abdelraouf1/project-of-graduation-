import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../auth';
import { useLang } from '../i18n';
import { Alert, RoleBadge, VerifiedBadge } from '../ui';

export default function Company() {
  const { id } = useParams();
  const { t, lang } = useLang();
  const { company: mine, user } = useAuth();
  const nav = useNavigate();
  const [sp] = useSearchParams();
  const goal = sp.get('goal') || ''; // set when arriving from the AI assistant
  const [c, setC] = useState(null);
  const [mode, setMode] = useState(goal ? 'request' : null); // 'request' | 'report'
  const [form, setForm] = useState({ title: '', message: '', goal });
  const [msg, setMsg] = useState({});
  const [busy, setBusy] = useState(false);
  useEffect(() => { api('/companies/' + id).then(setC).catch((e) => setMsg({ error: e.message })); }, [id]);
  if (!c) return <div className="page container"><Alert error={msg.error} />{!msg.error && <div className="spinner-border text-warning" />}</div>;
  const own = mine?.id === c.id;

  const draft = async () => {
    setBusy(true);
    try { const d = await api('/ai/draft', { method: 'POST', body: { to_company: c.id, goal: form.goal, language: lang } }); setForm({ ...form, title: d.title, message: d.message }); setMsg({ ok: `AI draft ready (${d.engine})` }); }
    catch (e) { setMsg({ error: e.message }); }
    setBusy(false);
  };
  const submit = async (e) => {
    e.preventDefault(); setMsg({});
    try {
      if (mode === 'request') { await api('/requests', { method: 'POST', body: { to_company: c.id, title: form.title, message: form.message } }); nav('/requests'); }
      else { await api(`/companies/${c.id}/report`, { method: 'POST', body: { reason: form.message } }); setMsg({ ok: 'Report sent to admins' }); setMode(null); }
    } catch (x) { setMsg({ error: x.message }); }
  };

  return (
    <div className="page container">
      <Link to="/directory" className="text-secondary"><i className="bi bi-arrow-left" /> {t('nav_directory')}</Link>
      <div className="card p-4 mt-3">
        {c.logo_url && <img className="company-hero mb-3" src={c.logo_url} alt={c.name} loading="eager" decoding="async" />}
        <div className="d-flex flex-wrap justify-content-between gap-2">
          <div><h2>{c.name} {c.verified && <VerifiedBadge />}</h2><RoleBadge role={c.role} /> <span className="text-secondary ms-2">{c.industry} · {c.city}, {c.country}</span></div>
          {!own && user.role !== 'admin' && (
            <div className="d-flex gap-2 align-items-start">
              <button className="btn btn-amber" onClick={() => setMode('request')}>{t('send_request')}</button>
              <Link className="btn btn-outline-secondary" to={`/messages?to=${c.user_id}`}>{t('message')}</Link>
              <button className="btn btn-outline-danger" onClick={() => setMode('report')}>{t('report')}</button>
            </div>
          )}
        </div>
        <p className="mt-3">{c.description}</p>
        <div className="mb-2">{c.capabilities.map((x) => <span key={x} className="badge text-bg-secondary me-1">{x}</span>)}</div>
        {c.certifications && <p className="text-secondary mb-0"><i className="bi bi-award me-1" />{c.certifications}</p>}
        {c.website && <a href={c.website} target="_blank" rel="noreferrer">{c.website}</a>}
      </div>
      <Alert error={msg.error} ok={msg.ok} />
      {mode && !own && user.role !== 'admin' && (
        <form className="card p-4 mt-3" onSubmit={submit}>
          <h5>{mode === 'request' ? t('send_request') : t('report')}</h5>
          {mode === 'request' && (<>
            <div className="input-group mb-3">
              <input className="form-control" placeholder={t('ai_need')} value={form.goal} onChange={(e) => setForm({ ...form, goal: e.target.value })} />
              <button type="button" className="btn btn-outline-amber" disabled={busy} onClick={draft}><i className="bi bi-stars me-1" />{t('ai_draft')}</button>
            </div>
            <input className="form-control mb-3" placeholder={t('title')} required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </>)}
          <textarea className="form-control mb-3" rows={6} required value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} />
          <div className="d-flex gap-2"><button className="btn btn-amber">{t('send')}</button><button type="button" className="btn btn-outline-secondary" onClick={() => setMode(null)}>{t('cancel')}</button></div>
        </form>
      )}
    </div>
  );
}
