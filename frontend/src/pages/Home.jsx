import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../auth';
import { useLang } from '../i18n';
import { MEDIA } from '../media';
import { Counter, Gear, MediaSlot, Reveal } from '../ui';

const FEATURES = [
  ['bi-building', 'Company profiles', 'Showcase capabilities, certifications and products with a verified badge.'],
  ['bi-search', 'Smart search', 'Filter the network by role, industry, city and capability in seconds.'],
  ['bi-diagram-3', 'Requests & proposals', 'Send requests, receive proposals and track status end to end.'],
  ['bi-chat-dots', 'Messaging', 'Talk directly with partners and get instant notifications.'],
  ['bi-graph-up-arrow', 'Analytics', 'Dashboards that show your collaboration activity and progress.'],
  ['bi-robot', 'AI sourcing', 'Describe a need and let AI rank partners and draft your request.'],
];
const STEPS = ['Create your company profile', 'Search the network or ask the AI assistant', 'Send a request and receive proposals', 'Accept, chat and track the deal'];

export default function Home() {
  const { t } = useLang();
  const { user } = useAuth();
  const [stats, setStats] = useState({ companies: 0, verified: 0, requests: 0 });
  useEffect(() => { api('/public-stats').then(setStats).catch(() => {}); }, []);
  return (
    <>
      <MediaSlot src={MEDIA.hero} alt="Steel factory floor" className="hero" priority>
        <Gear size={220} className="top-0 end-0 mt-5 me-5 d-none d-md-block" />
        <Gear size={130} className="rev bottom-0 start-0 mb-5 ms-4 d-none d-md-block" />
        <div className="container hero-inner">
          <div className="col-lg-8">
            <span className="badge role-badge mb-3 fs-6">{t('hero_kicker')}</span>
            <h1 className="display-3 fw-bold gradient-text">{t('hero_title')}</h1>
            <p className="lead my-4">{t('hero_sub')}</p>
            <div className="d-flex gap-3 flex-wrap">
              <Link to={user ? '/directory' : '/register'} className="btn btn-amber btn-lg">{t('cta_start')}</Link>
              <Link to={user ? '/directory' : '/login'} className="btn btn-outline-light btn-lg">{t('cta_explore')}</Link>
            </div>
          </div>
        </div>
      </MediaSlot>

      <section className="container py-5">
        <div className="row text-center g-4">
          {[['stat_companies', stats.companies], ['stat_verified', stats.verified], ['stat_requests', stats.requests]].map(([k, v], i) => (
            <Reveal key={k} delay={i * 120} className="col-md-4"><div className="stat-num"><Counter value={v} />+</div><div className="text-secondary">{t(k)}</div></Reveal>
          ))}
        </div>
      </section>

      <section className="container py-5">
        <Reveal><h2 className="text-center mb-5">{t('features')}</h2></Reveal>
        <div className="row g-4">
          {FEATURES.map(([icon, h, p], i) => (
            <Reveal key={h} delay={i * 80} className="col-md-6 col-lg-4">
              <div className="card lift h-100 p-4"><div className="icon-box mb-3"><i className={`bi ${icon}`} /></div><h5>{h}</h5><p className="text-secondary mb-0">{p}</p></div>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="container py-5">
        <Reveal><h2 className="text-center mb-5">{t('how')}</h2></Reveal>
        <div className="row g-4">
          {STEPS.map((s, i) => (
            <Reveal key={s} delay={i * 100} className="col-md-6"><div className="d-flex gap-3 align-items-center panel p-3"><div className="step-num">{i + 1}</div><span>{s}</span></div></Reveal>
          ))}
        </div>
      </section>

      <section className="container py-5">
        <div className="row g-4 align-items-center">
          <Reveal className="col-lg-6">
            <h2>{t('ai_title')}</h2>
            <p className="text-secondary fs-5">{t('ai_text')}</p>
            <Link to={user ? '/assistant' : '/register'} className="btn btn-amber btn-lg"><i className="bi bi-stars me-2" />{t('try_ai')}</Link>
          </Reveal>
          <Reveal className="col-lg-6" delay={150}>
            <MediaSlot src={MEDIA.network} alt="Industrial plant at night" className="float">
              <div className="position-relative p-4" style={{ zIndex: 2, minHeight: 260 }}>
                <div className="panel p-3 mb-3"><small className="text-secondary">You</small><div className="typing">I need CNC milling for spare parts</div></div>
                <div className="panel p-3"><small className="text-amber">AI · 100% match</small><div>Mansoura Precision Machining — cnc milling, spare parts, moulds</div></div>
              </div>
            </MediaSlot>
          </Reveal>
        </div>
      </section>

      <section className="container py-5">
        <Reveal><h2 className="text-center mb-5">{t('gallery')}</h2></Reveal>
        <div className="row g-4">
          {MEDIA.gallery.map((g, i) => (
            <Reveal key={g.src} delay={i * 120} className="col-md-4">
              <MediaSlot src={g.src} alt={g.title} className="gallery-item lift"><div className="cap"><h5 className="mb-1">{g.title}</h5><small>{g.text}</small></div></MediaSlot>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="container py-5 text-center">
        <Reveal><h2 className="mb-4">{t('ready')}</h2><Link to="/register" className="btn btn-amber btn-lg">{t('cta_start')}</Link></Reveal>
      </section>
    </>
  );
}
