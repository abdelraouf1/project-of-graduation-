import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { useLang } from '../i18n';
import { Alert, RoleBadge, VerifiedBadge } from '../ui';

const EXAMPLES = ['I need CNC milling for spare parts and moulds', 'Looking for a supplier of epoxy resins and coatings', 'Need cartons and pallets for export packaging'];

export default function Assistant() {
  const { t } = useLang();
  const [need, setNeed] = useState('');
  const [res, setRes] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [q, setQ] = useState(''); const [ans, setAns] = useState('');
  const run = async (text = need) => {
    setBusy(true); setErr('');
    try { setRes(await api('/ai/match', { method: 'POST', body: { need: text } })); } catch (e) { setErr(e.message); }
    setBusy(false);
  };
  const ask = async (e) => { e.preventDefault(); const d = await api('/ai/chat', { method: 'POST', body: { question: q } }); setAns(d.answer); };
  return (
    <div className="page container">
      <h2 className="mb-1"><i className="bi bi-stars text-amber me-2" />{t('nav_assistant')}</h2>
      <p className="text-secondary">{t('ai_text')}</p>
      <div className="card p-4 mb-4">
        <label className="form-label">{t('ai_need')}</label>
        <textarea className="form-control mb-3" rows={3} value={need} onChange={(e) => setNeed(e.target.value)} />
        <div className="d-flex flex-wrap gap-2 mb-3">{EXAMPLES.map((x) => <button key={x} className="btn btn-sm btn-outline-secondary" onClick={() => { setNeed(x); run(x); }}>{x}</button>)}</div>
        <button className="btn btn-amber align-self-start" disabled={busy || need.length < 5} onClick={() => run()}>{busy ? <span className="spinner-border spinner-border-sm" /> : t('ai_find')}</button>
      </div>
      <Alert error={err} />
      {res && (<>
        <p className="text-secondary"><i className="bi bi-cpu me-1" />Engine: <strong>{res.engine === 'claude' ? 'Claude (LLM)' : 'Local matching'}</strong></p>
        {res.results.length === 0 && <p>{t('no_results')}</p>}
        <div className="d-grid gap-3 mb-5">
          {res.results.map((c) => (
            <div key={c.id} className="card p-3 lift">
              <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
                <div><h5 className="mb-1">{c.name} {c.verified && <VerifiedBadge />}</h5><RoleBadge role={c.role} /> <small className="text-secondary ms-1">{c.industry} · {c.city}</small></div>
                <div style={{ minWidth: 160 }}><small>{t('match')} {c.score}%</small><div className="score-bar"><div style={{ width: `${c.score}%` }} /></div></div>
              </div>
              <p className="mb-2 mt-2">{c.reason}</p>
              <Link className="btn btn-outline-amber btn-sm align-self-start" to={`/companies/${c.id}`}>{t('view')}</Link>
            </div>
          ))}
        </div>
      </>)}
      <div className="card p-4">
        <h5>Ask the help bot</h5>
        <form className="input-group" onSubmit={ask}><input className="form-control" placeholder="How do proposals work?" value={q} onChange={(e) => setQ(e.target.value)} /><button className="btn btn-outline-amber">{t('send')}</button></form>
        {ans && <p className="mt-3 mb-0">{ans}</p>}
      </div>
    </div>
  );
}
