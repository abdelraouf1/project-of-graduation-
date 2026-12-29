import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../api';
import { useLang } from '../i18n';
import { Alert, StatusBadge } from '../ui';

export default function Requests() {
  const { t } = useLang();
  const [sp, setSp] = useSearchParams();
  const box = sp.get('box') === 'received' ? 'received' : 'sent';
  const [rows, setRows] = useState([]);
  const [open, setOpen] = useState(null);
  const [pf, setPf] = useState({ proposal: '', price: '' });
  const [err, setErr] = useState('');
  const load = () => api('/requests?box=' + box).then(setRows).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, [box]);
  const act = async (fn) => { setErr(''); try { await fn(); setOpen(null); load(); } catch (e) { setErr(e.message); } };
  const decide = (id, decision) => act(() => api(`/requests/${id}/decision`, { method: 'POST', body: { decision } }));
  const sendProposal = (id) => act(() => api(`/requests/${id}/proposal`, { method: 'POST', body: { proposal: pf.proposal, price: pf.price } }));
  return (
    <div className="page container">
      <h2 className="mb-3">{t('nav_requests')}</h2>
      <ul className="nav nav-pills mb-4">
        {['sent', 'received'].map((b) => <li key={b} className="nav-item"><button className={`nav-link ${box === b ? 'active bg-warning text-dark' : ''}`} onClick={() => setSp({ box: b })}>{t(b)}</button></li>)}
      </ul>
      <Alert error={err} />
      {rows.length === 0 && <p className="text-secondary">{t('no_results')}</p>}
      <div className="d-grid gap-3">
        {rows.map((r) => (
          <div key={r.id} className="card p-3">
            <div className="d-flex flex-wrap justify-content-between gap-2">
              <div><h5 className="mb-1">{r.title}</h5><small className="text-secondary">{r.from_name} → {r.to_name} · {new Date(r.updated_at).toLocaleDateString()}</small></div>
              <StatusBadge status={r.status} />
            </div>
            <p className="my-2">{r.message}</p>
            {r.proposal && <div className="panel p-3 mb-2"><small className="text-amber">{t('proposal')}</small><div>{r.proposal}</div>{r.proposal_price && <strong>{Number(r.proposal_price).toLocaleString()} EGP</strong>}</div>}
            <div className="d-flex gap-2 flex-wrap">
              {box === 'received' && r.status === 'pending' && (<>
                <button className="btn btn-amber btn-sm" onClick={() => { setOpen(open === r.id ? null : r.id); setPf({ proposal: '', price: '' }); }}>{t('send_proposal')}</button>
                <button className="btn btn-outline-danger btn-sm" onClick={() => decide(r.id, 'declined')}>{t('decline')}</button>
              </>)}
              {box === 'sent' && r.status === 'proposal' && (<>
                <button className="btn btn-success btn-sm" onClick={() => decide(r.id, 'accepted')}>{t('accept')}</button>
                <button className="btn btn-outline-danger btn-sm" onClick={() => decide(r.id, 'declined')}>{t('decline')}</button>
              </>)}
            </div>
            {open === r.id && (
              <div className="mt-3 row g-2">
                <div className="col-md-8"><textarea className="form-control" rows={3} placeholder={t('proposal')} value={pf.proposal} onChange={(e) => setPf({ ...pf, proposal: e.target.value })} /></div>
                <div className="col-md-4"><input className="form-control mb-2" type="number" min="0" placeholder={t('price')} value={pf.price} onChange={(e) => setPf({ ...pf, price: e.target.value })} /><button className="btn btn-amber w-100" onClick={() => sendProposal(r.id)}>{t('send')}</button></div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
