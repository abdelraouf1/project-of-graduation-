import { useEffect, useState } from 'react';
import { api } from '../api';
import { useAuth } from '../auth';
import { useLang } from '../i18n';
import { Alert, Counter, Reveal } from '../ui';

const EMPTY = { label: '', target_url: '', note: '', passcode: '', days: '0' };
const stateOf = (l) => (l.revoked ? 'revoked' : l.expires_at && new Date(l.expires_at) < new Date() ? 'expired' : 'active');
const BADGE = { active: 'success', revoked: 'danger', expired: 'secondary' };
const urlOf = (l) => `${window.location.origin}/s/${l.token}`;

export default function Links() {
  const { t, lang } = useLang();
  const { company } = useAuth();
  const [rows, setRows] = useState(null);
  const [f, setF] = useState(EMPTY);
  const [err, setErr] = useState('');
  const [copied, setCopied] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = () => api('/links').then(setRows).catch((e) => { setErr(e.message); setRows([]); });
  useEffect(() => { load(); }, []);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const act = async (fn) => { setErr(''); try { await fn(); await load(); return true; } catch (e) { setErr(e.message); return false; } };
  const create = async (e) => {
    e.preventDefault(); setBusy(true);
    if (await act(() => api('/links', { method: 'POST', body: f }))) setF(EMPTY);
    setBusy(false);
  };
  const copy = async (l) => {
    try { await navigator.clipboard.writeText(urlOf(l)); setCopied(l.id); setTimeout(() => setCopied(null), 1800); }
    catch { window.prompt(t('copy'), urlOf(l)); } // clipboard needs https or localhost
  };

  const list = rows || [];
  const stats = [
    ['bi-link-45deg', 'total_links', list.length],
    ['bi-check2-circle', 'active_links', list.filter((l) => stateOf(l) === 'active').length],
    ['bi-eye', 'total_views', list.reduce((n, l) => n + l.views, 0)],
    ['bi-shield-lock', 'protected_links', list.filter((l) => l.protected).length],
  ];

  return (
    <div className="page container">
      <h2 className="mb-1"><i className="bi bi-shield-lock text-amber me-2" />{t('nav_links')}</h2>
      <p className="text-secondary">{t('links_sub')}</p>
      <div className="row g-3 mb-4">
        {stats.map(([icon, key, v], i) => (
          <Reveal key={key} delay={i * 70} className="col-6 col-lg-3">
            <div className="card p-3 text-center lift"><i className={`bi ${icon} fs-3 text-amber`} /><div className="stat-num fs-2"><Counter value={v} /></div><small className="text-secondary">{t(key)}</small></div>
          </Reveal>
        ))}
      </div>

      <form className="card p-4 mb-4" onSubmit={create}>
        <div className="row g-3">
          <div className="col-md-4"><label className="form-label" htmlFor="ln">{t('link_name')}</label><input id="ln" className="form-control" required maxLength={80} value={f.label} onChange={set('label')} /></div>
          <div className="col-md-8"><label className="form-label" htmlFor="lu">{company ? t('link_url') : t('link_url_required')}</label><input id="lu" className="form-control" dir="ltr" required={!company} placeholder="https://" value={f.target_url} onChange={set('target_url')} /></div>
          <div className="col-md-6"><label className="form-label" htmlFor="lo">{t('link_note')}</label><input id="lo" className="form-control" maxLength={500} value={f.note} onChange={set('note')} /></div>
          <div className="col-md-3"><label className="form-label" htmlFor="lp">{t('passcode')}</label><input id="lp" className="form-control" type="password" autoComplete="new-password" minLength={4} value={f.passcode} onChange={set('passcode')} /></div>
          <div className="col-md-3"><label className="form-label" htmlFor="le">{t('expires_in')}</label>
            <select id="le" className="form-select" value={f.days} onChange={set('days')}>
              <option value="0">{t('never')}</option><option value="1">{t('days_1')}</option><option value="7">{t('days_7')}</option><option value="30">{t('days_30')}</option>
            </select></div>
        </div>
        <button className="btn btn-amber mt-3 align-self-start" disabled={busy}><i className="bi bi-plus-lg me-1" />{t('create_link')}</button>
      </form>

      <Alert error={err} />
      {!rows && <div className="spinner-border text-warning" />}
      {rows && rows.length === 0 && <p className="text-secondary">{t('no_links')}</p>}
      <div className="d-grid gap-3">
        {list.map((l, i) => {
          const state = stateOf(l);
          return (
            <div key={l.id} className="card p-3 lift slide-in" style={{ animationDelay: `${Math.min(i, 8) * 60}ms` }}>
              <div className="d-flex flex-wrap justify-content-between gap-2">
                <div>
                  <h5 className="mb-1">{l.label} {l.protected && <i className="bi bi-lock-fill text-amber small" />}</h5>
                  <small className="text-secondary">{l.target_url || company?.name} · {l.views} {t('views')}{l.expires_at && ` · ${new Date(l.expires_at).toLocaleDateString(lang)}`}</small>
                </div>
                <span className={`badge text-bg-${BADGE[state]} align-self-start`}>{t(state)}</span>
              </div>
              <code className="link-url my-2" dir="ltr">{urlOf(l)}</code>
              <div className="d-flex flex-wrap gap-2">
                <button className="btn btn-amber btn-sm" onClick={() => copy(l)}><i className={`bi ${copied === l.id ? 'bi-check-lg' : 'bi-clipboard'} me-1`} />{t(copied === l.id ? 'copied' : 'copy')}</button>
                {state === 'active' && <a className="btn btn-outline-secondary btn-sm" href={urlOf(l)} target="_blank" rel="noreferrer">{t('open')}</a>}
                <button className="btn btn-outline-amber btn-sm" onClick={() => act(() => api(`/links/${l.id}/revoke`, { method: 'POST', body: { revoked: !l.revoked } }))}>{t(l.revoked ? 'restore' : 'revoke')}</button>
                <button className="btn btn-outline-danger btn-sm" onClick={() => window.confirm(t('confirm_delete')) && act(() => api(`/links/${l.id}`, { method: 'DELETE' }))}>{t('remove')}</button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
