import { useEffect, useState } from 'react';
import { api } from '../api';
import { useLang } from '../i18n';
import { Counter, RoleBadge } from '../ui';

export default function Admin() {
  const { t } = useLang();
  const [tab, setTab] = useState('overview');
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [reports, setReports] = useState([]);
  const load = () => {
    api('/admin/stats').then(setStats); api('/admin/users').then(setUsers); api('/admin/reports').then(setReports);
  };
  useEffect(load, []);
  const post = async (path, body) => { await api(path, { method: 'POST', body }); load(); };
  const cards = stats && [['users', stats.users], ['companies', stats.companies], ['verified', stats.verified], ['nav_requests', stats.requests], ['nav_messages', stats.messages], ['reports', stats.openReports]];
  return (
    <div className="page container">
      <h2 className="mb-3">{t('nav_admin')}</h2>
      <ul className="nav nav-pills mb-4">
        {['overview', 'users', 'reports'].map((x) => <li key={x} className="nav-item"><button className={`nav-link ${tab === x ? 'active bg-warning text-dark' : ''}`} onClick={() => setTab(x)}>{t(x)}{x === 'reports' && stats?.openReports > 0 && <span className="badge bg-danger ms-2">{stats.openReports}</span>}</button></li>)}
      </ul>
      {tab === 'overview' && stats && <div className="row g-3">{cards.map(([k, v]) => <div key={k} className="col-6 col-lg-4"><div className="card p-4 text-center"><div className="stat-num"><Counter value={v} /></div><span className="text-secondary">{t(k)}</span></div></div>)}</div>}
      {tab === 'users' && (
        <div className="card p-3 table-responsive"><table className="table align-middle mb-0">
          <thead><tr><th>{t('company_name')}</th><th>{t('email')}</th><th /><th /></tr></thead>
          <tbody>{users.map((u) => (
            <tr key={u.id}>
              <td>{u.name} {u.verified && <i className="bi bi-patch-check-fill text-success" />}</td>
              <td className="text-secondary">{u.email}</td>
              <td><RoleBadge role={u.role} /> {u.status === 'suspended' && <span className="badge bg-danger">suspended</span>}</td>
              <td className="text-end">
                {u.company_id && <button className="btn btn-sm btn-outline-success me-2" onClick={() => post(`/admin/companies/${u.company_id}/verify`, { verified: !u.verified })}>{u.verified ? t('unverify') : t('verify')}</button>}
                <button className={`btn btn-sm ${u.status === 'active' ? 'btn-outline-danger' : 'btn-outline-amber'}`} onClick={() => post(`/admin/users/${u.id}/status`, { status: u.status === 'active' ? 'suspended' : 'active' })}>{u.status === 'active' ? t('suspend') : t('activate')}</button>
              </td>
            </tr>))}</tbody></table></div>
      )}
      {tab === 'reports' && (
        <div className="d-grid gap-3">{reports.length === 0 && <p className="text-secondary">{t('no_results')}</p>}
          {reports.map((r) => (
            <div key={r.id} className="card p-3 d-flex flex-row justify-content-between align-items-center" style={{ opacity: r.resolved ? 0.5 : 1 }}>
              <div><strong>{r.company_name}</strong><div>{r.reason}</div><small className="text-secondary">{r.reporter_email}</small></div>
              {!r.resolved && <button className="btn btn-outline-amber btn-sm" onClick={() => post(`/admin/reports/${r.id}/resolve`)}>{t('resolve')}</button>}
            </div>))}
        </div>
      )}
    </div>
  );
}
