import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '../api';
import { useLang } from '../i18n';
import { Alert, VerifiedBadge } from '../ui';

// Public page behind a private link. No account needed.
export default function Shared() {
  const { token } = useParams();
  const { t } = useLang();
  const [data, setData] = useState(null);
  const [passcode, setPasscode] = useState('');
  const [err, setErr] = useState('');
  const open = (code) => api('/shared/' + encodeURIComponent(token), { method: 'POST', body: { passcode: code } })
    .then((d) => { setData(d); setErr(''); })
    .catch((e) => setErr(e.message));
  useEffect(() => {
    const meta = Object.assign(document.createElement('meta'), { name: 'robots', content: 'noindex' });
    document.head.appendChild(meta); // keep shared pages out of search engines
    open('');
    return () => meta.remove();
  }, [token]);

  if (!data) return <div className="page container"><Alert error={err} />{!err && <div className="spinner-border text-warning" />}</div>;
  if (data.needsPasscode) {
    return (
      <div className="page container" style={{ maxWidth: 420 }}>
        <form className="card p-4 pop-in" onSubmit={(e) => { e.preventDefault(); open(passcode); }}>
          <i className="bi bi-shield-lock display-4 text-amber text-center" />
          <p className="text-center">{t('enter_passcode')}</p>
          <Alert error={err} />
          <input className="form-control mb-3" type="password" required autoFocus value={passcode} onChange={(e) => setPasscode(e.target.value)} aria-label={t('passcode')} />
          <button className="btn btn-amber">{t('unlock')}</button>
        </form>
      </div>
    );
  }
  const c = data.company;
  return (
    <div className="page container" style={{ maxWidth: 820 }}>
      <span className="badge role-badge mb-2">{t('shared_with_you')}</span>
      <h2>{data.label}</h2>
      {data.note && <p className="text-secondary">{data.note}</p>}
      {data.target_url && <a className="btn btn-amber mb-4" href={data.target_url} target="_blank" rel="noreferrer noopener"><i className="bi bi-box-arrow-up-right me-2" />{t('visit')}</a>}
      {c && (
        <div className="card p-4 pop-in">
          {c.logo_url && <img className="company-hero mb-3" src={c.logo_url} alt={c.name} />}
          <h3>{c.name} {c.verified && <VerifiedBadge />}</h3>
          <p className="text-secondary">{[c.industry, c.city, c.country].filter(Boolean).join(' · ')}</p>
          <p>{c.description}</p>
          <div className="mb-2">{c.capabilities.map((x) => <span key={x} className="badge text-bg-secondary me-1">{x}</span>)}</div>
          {c.certifications && <p className="text-secondary mb-1"><i className="bi bi-award me-1" />{c.certifications}</p>}
          {c.website && /^https?:\/\//i.test(c.website) && <a href={c.website} target="_blank" rel="noreferrer noopener">{c.website}</a>}
        </div>
      )}
    </div>
  );
}
