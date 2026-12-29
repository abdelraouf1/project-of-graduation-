import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { api } from '../api';
import { useLang } from '../i18n';
import { Alert, Counter, Reveal, StatusBadge } from '../ui';

export default function Dashboard() {
  const { t } = useLang();
  const [d, setD] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => { api('/dashboard').then(setD).catch((e) => setErr(e.message)); }, []);
  if (err) return <div className="page container"><Alert error={err} /></div>;
  if (!d) return <div className="page container"><div className="spinner-border text-warning" /></div>;
  if (!d.company) return <Navigate to="/admin" replace />; // admins have no company dashboard
  const max = Math.max(1, ...d.monthly.map((m) => m.n));
  const stats = [['bi-send', t('sent'), d.sent], ['bi-inbox', t('received'), d.received], ['bi-hourglass-split', t('pending'), d.status.pending || 0], ['bi-check2-circle', t('accepted'), d.status.accepted || 0], ['bi-chat-dots', t('nav_messages') + ' (' + t('unread') + ')', d.unreadMessages], ['bi-diagram-3', t('nav_directory'), d.network]];
  return (
    <div className="page container">
      <h2 className="mb-4">{d.company?.name}</h2>
      <div className="row g-3 mb-4">
        {stats.map(([icon, label, v], i) => (
          <Reveal key={label} delay={i * 60} className="col-6 col-lg-2"><div className="card p-3 text-center lift"><i className={`bi ${icon} fs-3 text-amber`} /><div className="stat-num fs-2"><Counter value={v} /></div><small className="text-secondary">{label}</small></div></Reveal>
        ))}
      </div>
      <div className="row g-4">
        <div className="col-lg-7"><div className="card p-4 h-100"><h5 className="mb-4">{t('activity')}</h5>
          <div className="bars">{d.monthly.length === 0 && <span className="text-secondary">{t('no_results')}</span>}
            {d.monthly.map((m) => <div key={m.month} className="text-center flex-fill d-flex flex-column justify-content-end h-100"><small>{m.n}</small><div className="bar" style={{ height: `${(m.n / max) * 100}%` }} /><small className="text-secondary mt-1">{m.month}</small></div>)}
          </div></div></div>
        <div className="col-lg-5"><div className="card p-4 h-100"><h5 className="mb-3">{t('status_breakdown')}</h5>
          {['pending', 'proposal', 'accepted', 'declined'].map((s) => {
            const n = d.status[s] || 0; const tot = d.sent + d.received || 1;
            return <div key={s} className="mb-3"><div className="d-flex justify-content-between"><StatusBadge status={s} /><small>{n}</small></div><div className="score-bar mt-1"><div style={{ width: `${(n / tot) * 100}%` }} /></div></div>;
          })}</div></div>
        <div className="col-12"><div className="card p-4"><h5 className="mb-3">{t('recent')}</h5>
          <div className="table-responsive"><table className="table align-middle mb-0"><tbody>
            {d.recent.map((r) => <tr key={r.id}><td>{r.title}</td><td className="text-secondary">{r.from_name} → {r.to_name}</td><td><StatusBadge status={r.status} /></td></tr>)}
          </tbody></table></div>
          <Link to="/requests" className="mt-3">{t('nav_requests')} →</Link></div></div>
      </div>
    </div>
  );
}
