import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../auth';
import { useLang } from '../i18n';

export default function Messages() {
  const { t } = useLang();
  const { user } = useAuth();
  const [sp, setSp] = useSearchParams();
  const to = Number(sp.get('to')) || null;
  const [convs, setConvs] = useState([]);
  const [thread, setThread] = useState({ partner: null, messages: [] });
  const [text, setText] = useState('');
  const [err, setErr] = useState('');
  const endRef = useRef(null);
  const loadConvs = () => api('/messages/conversations').then(setConvs).catch(() => {});
  const current = useRef(to);
  current.current = to;
  // Ignore late replies for a conversation the user has already left
  const loadThread = () => to && api('/messages/thread/' + to)
    .then((d) => { if (current.current === to) setThread(d); })
    .catch((e) => { if (current.current === to) setErr(e.message); });
  useEffect(() => {
    setThread({ partner: null, messages: [] }); setErr('');
    loadConvs(); loadThread();
    const id = setInterval(() => { if (document.hidden) return; loadConvs(); loadThread(); }, 5000);
    return () => clearInterval(id);
  }, [to]);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }, [thread.messages.length]);
  const send = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    try { await api('/messages', { method: 'POST', body: { to_user: to, body: text } }); } catch (x) { setErr(x.message); return; }
    setText(''); setErr(''); loadThread(); loadConvs();
  };
  return (
    <div className="page container">
      <h2 className="mb-3">{t('nav_messages')}</h2>
      <div className="row g-3">
        <div className="col-md-4"><div className="card p-2">
          {convs.length === 0 && <div className="p-3 text-secondary">{t('no_results')}</div>}
          {convs.map((c) => (
            <button key={c.user_id} className={`btn text-start border-0 ${to === c.user_id ? 'bg-warning-subtle text-dark' : ''}`} onClick={() => setSp({ to: c.user_id })}>
              <div className="d-flex justify-content-between"><strong>{c.name || 'User'}</strong>{c.unread > 0 && <span className="badge bg-danger">{c.unread}</span>}</div>
              <small className="text-secondary text-truncate d-block">{c.last_message}</small>
            </button>
          ))}
        </div></div>
        <div className="col-md-8"><div className="card">
          {!to ? <div className="p-5 text-center text-secondary">{t('select_chat')}</div> : (<>
            <div className="p-3 border-bottom"><strong>{thread.partner?.name}</strong></div>
            {err && <div className="alert alert-danger m-3 mb-0 py-2">{err}</div>}
            <div className="chat">
              {thread.messages.map((m) => <div key={m.id} className={`bubble ${m.from_user === user.id ? 'me' : ''}`}>{m.body}</div>)}
              <div ref={endRef} />
            </div>
            <form className="p-3 border-top d-flex gap-2" onSubmit={send}>
              <input className="form-control" placeholder={t('write_message')} value={text} onChange={(e) => setText(e.target.value)} />
              <button className="btn btn-amber"><i className="bi bi-send" /></button>
            </form>
          </>)}
        </div></div>
      </div>
    </div>
  );
}
