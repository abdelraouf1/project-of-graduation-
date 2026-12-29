import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { useLang } from '../i18n';
import { Alert, Counter, RoleBadge, VerifiedBadge } from '../ui';

const EXAMPLES = {
  en: ['I need CNC milling for spare parts and moulds', 'Looking for a supplier of epoxy resins and coatings', 'Need cartons and pallets for export packaging'],
  ar: ['أحتاج خراطة لقطع الغيار والقوالب', 'أبحث عن مورد راتنج ودهانات', 'نحتاج كرتون وبالتات للتصدير'],
};
const ASKS = {
  en: ['What is the status of my requests?', 'How do private links work?', 'Who can supply steel rebar?'],
  ar: ['ما حالة طلباتي؟', 'كيف تعمل الروابط الخاصة؟', 'من يورد حديد التسليح؟'],
};
const Dots = () => <span className="dots"><i /><i /><i /></span>;

export default function Assistant() {
  const { t, lang } = useLang();
  const [need, setNeed] = useState('');
  const [res, setRes] = useState(null);
  const [asked, setAsked] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [chat, setChat] = useState([]);
  const [question, setQuestion] = useState('');
  const [thinking, setThinking] = useState(false);
  const logRef = useRef(null);
  useEffect(() => { logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: 'smooth' }); }, [chat, thinking]);

  const run = async (text = need) => {
    setBusy(true); setErr('');
    try { setRes(await api('/ai/match', { method: 'POST', body: { need: text, language: lang } })); setAsked(text); } catch (e) { setErr(e.message); }
    setBusy(false);
  };
  const ask = async (text) => {
    const content = text.trim();
    if (!content || thinking) return;
    const next = [...chat, { role: 'user', content }];
    setChat(next); setQuestion(''); setThinking(true);
    try {
      const messages = next.filter((m) => !m.failed).map(({ role, content: c }) => ({ role, content: c }));
      const d = await api('/ai/chat', { method: 'POST', body: { messages, language: lang } });
      setChat([...next, { role: 'assistant', content: d.answer, companies: d.companies, engine: d.engine }]);
    } catch (e) { setChat([...next, { role: 'assistant', content: e.message, failed: true }]); }
    setThinking(false);
  };

  return (
    <div className="page container">
      <h2 className="mb-1"><i className="bi bi-stars text-amber me-2 twinkle" />{t('nav_assistant')}</h2>
      <p className="text-secondary">{t('ai_text')}</p>
      <div className="row g-4">
        <div className="col-lg-7">
          <div className="card p-4 mb-4">
            <label className="form-label" htmlFor="need">{t('ai_need')}</label>
            <textarea id="need" className="form-control mb-3" rows={3} value={need} onChange={(e) => setNeed(e.target.value)} />
            <div className="d-flex flex-wrap gap-2 mb-3">{EXAMPLES[lang].map((x) => <button key={x} type="button" className="btn btn-sm btn-outline-secondary" onClick={() => { setNeed(x); run(x); }}>{x}</button>)}</div>
            <button className="btn btn-amber align-self-start" disabled={busy || need.trim().length < 5} onClick={() => run()}>{busy ? <Dots /> : <><i className="bi bi-search me-2" />{t('ai_find')}</>}</button>
          </div>
          <Alert error={err} />
          {res && (<>
            <p className="text-secondary small"><i className="bi bi-cpu me-1" />{t(res.engine === 'claude' ? 'engine_claude' : 'engine_local')}</p>
            {res.results.length === 0 && <p>{t('no_results')}</p>}
            <div className="d-grid gap-3">
              {res.results.map((c, i) => (
                <div key={c.id} className="card p-3 lift slide-in" style={{ animationDelay: `${i * 100}ms` }}>
                  <div className="d-flex align-items-center gap-3">
                    <div className="score-ring" style={{ '--score': c.score }}><span><b><Counter value={c.score} duration={900} />%</b></span></div>
                    <div><h5 className="mb-1">{c.name} {c.verified && <VerifiedBadge />}</h5><RoleBadge role={c.role} /> <small className="text-secondary ms-1">{c.industry} · {c.city}</small></div>
                  </div>
                  <p className="mb-2 mt-2">{c.reason}</p>
                  <div className="d-flex gap-2 flex-wrap">
                    <Link className="btn btn-amber btn-sm" to={`/companies/${c.id}?goal=${encodeURIComponent(asked)}`}>{t('send_request')}</Link>
                    <Link className="btn btn-outline-amber btn-sm" to={`/companies/${c.id}`}>{t('view')}</Link>
                  </div>
                </div>
              ))}
            </div>
          </>)}
        </div>

        <div className="col-lg-5">
          <div className="card assistant-chat">
            <div className="p-3 border-bottom"><strong><i className="bi bi-robot text-amber me-2" />{t('chat_title')}</strong></div>
            <div className="chat" ref={logRef} aria-live="polite">
              {chat.length === 0 && <div className="text-secondary small">{t('chat_hint')}</div>}
              {chat.length === 0 && ASKS[lang].map((x) => <button key={x} type="button" className="btn btn-sm btn-outline-secondary align-self-start pop-in" onClick={() => ask(x)}>{x}</button>)}
              {chat.map((m, i) => (
                <div key={i} className={`bubble ${m.role === 'user' ? 'me' : ''}`} dir="auto">
                  {m.content}
                  {m.companies?.map((c) => <Link key={c.id} className="d-block mt-2" to={`/companies/${c.id}`}>{c.name} · {c.score}%</Link>)}
                  {m.engine && <div className="bubble-meta">{t(m.engine === 'claude' ? 'engine_claude' : 'engine_local')}</div>}
                </div>
              ))}
              {thinking && <div className="bubble" role="status" aria-label={t('thinking')}><Dots /></div>}
            </div>
            <form className="p-3 border-top d-flex gap-2" onSubmit={(e) => { e.preventDefault(); ask(question); }}>
              <input className="form-control" placeholder={t('chat_placeholder')} value={question} onChange={(e) => setQuestion(e.target.value)} />
              <button className="btn btn-amber" disabled={thinking || !question.trim()} aria-label={t('send')}><i className="bi bi-send" /></button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
