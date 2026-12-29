import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../auth';
import { useLang } from '../i18n';
import { MEDIA } from '../media';
import { Counter, Gear, HeroVideo, MediaSlot, Reveal } from '../ui';

// [icon, [English title, Arabic title], [English text, Arabic text]]
const FEATURES = [
  ['bi-building', ['Company profiles', 'ملفات الشركات'], ['Showcase capabilities, certifications and products with a verified badge.', 'اعرض قدراتك وشهاداتك ومنتجاتك مع شارة التوثيق.']],
  ['bi-search', ['Smart search', 'بحث ذكي'], ['Filter the network by role, industry, city and capability in seconds.', 'صفِّ الشبكة حسب الدور والمجال والمدينة والقدرة في ثوانٍ.']],
  ['bi-diagram-3', ['Requests & proposals', 'الطلبات والعروض'], ['Send requests, receive proposals and track status end to end.', 'أرسل الطلبات واستقبل العروض وتابع الحالة حتى النهاية.']],
  ['bi-chat-dots', ['Messaging', 'المراسلة'], ['Talk directly with partners and get instant notifications.', 'تحدث مباشرة مع الشركاء واحصل على إشعارات فورية.']],
  ['bi-shield-lock', ['Private links', 'روابط خاصة'], ['Share your profile or a catalogue with a passcode and expiry date.', 'شارك ملفك أو كتالوجك برمز مرور وتاريخ انتهاء.']],
  ['bi-robot', ['AI sourcing', 'توريد بالذكاء الاصطناعي'], ['Describe a need and let AI rank partners and draft your request.', 'صف احتياجك ودع الذكاء الاصطناعي يرتب الشركاء ويكتب طلبك.']],
];
const STEPS = [
  ['Create your company profile', 'أنشئ ملف شركتك'],
  ['Search the network or ask the AI assistant', 'ابحث في الشبكة أو اسأل المساعد الذكي'],
  ['Send a request and receive proposals', 'أرسل طلباً واستقبل العروض'],
  ['Accept, chat and track the deal', 'اقبل العرض وتحدث وتابع الصفقة'],
];
const INDUSTRIES = [['bi-nut', 'Metals & Steel', 'المعادن والصلب'], ['bi-recycle', 'Plastics', 'البلاستيك'], ['bi-droplet-half', 'Chemicals', 'الكيماويات'], ['bi-minecart-loaded', 'Mining', 'التعدين'],
  ['bi-box-seam', 'Packaging', 'التغليف'], ['bi-gear-wide-connected', 'CNC Machining', 'التشغيل الرقمي'], ['bi-scissors', 'Textiles', 'المنسوجات'], ['bi-cpu', 'Electronics', 'الإلكترونيات']];

export default function Home() {
  const { t, lang } = useLang();
  const L = lang === 'ar' ? 1 : 0;
  const { user } = useAuth();
  const [stats, setStats] = useState({ companies: 0, verified: 0, requests: 0 });
  useEffect(() => { api('/public-stats').then(setStats).catch(() => {}); }, []);
  return (
    <>
      <header className="media-slot hero">
        <HeroVideo src={MEDIA.heroVideo} poster={MEDIA.hero} />
        <div className="hero-shade" />
        <Gear size={220} className="top-0 end-0 mt-5 me-5 d-none d-md-block" />
        <Gear size={130} className="rev bottom-0 start-0 mb-5 ms-4 d-none d-md-block" />
        <div className="container hero-inner">
          <div className="col-lg-8 stagger">
            <span className="badge role-badge mb-3 fs-6">{t('hero_kicker')}</span>
            <h1 className="display-3 fw-bold gradient-text">{t('hero_title')}</h1>
            <p className="lead my-4">{t('hero_sub')}</p>
            <div className="d-flex gap-3 flex-wrap">
              <Link to={user ? '/directory' : '/register'} className="btn btn-amber btn-lg">{t('cta_start')}</Link>
              <Link to={user ? '/directory' : '/login'} className="btn btn-outline-light btn-lg">{t('cta_explore')}</Link>
            </div>
          </div>
        </div>
        <a href="#stats" className="scroll-cue" aria-label={t('features')}><i className="bi bi-chevron-down" /></a>
      </header>

      <div className="marquee" aria-hidden="true">
        <div className="marquee-track">
          {[...INDUSTRIES, ...INDUSTRIES].map(([icon, ...name], i) => <span key={i}><i className={`bi ${icon}`} />{name[L]}</span>)}
        </div>
      </div>

      <section id="stats" className="container py-5">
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
            <Reveal key={icon} delay={i * 80} className="col-md-6 col-lg-4">
              <div className="card lift h-100 p-4"><div className="icon-box mb-3"><i className={`bi ${icon}`} /></div><h5>{h[L]}</h5><p className="text-secondary mb-0">{p[L]}</p></div>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="container py-5">
        <Reveal><h2 className="text-center mb-5">{t('how')}</h2></Reveal>
        <div className="row g-4">
          {STEPS.map((s, i) => (
            <Reveal key={i} delay={i * 100} className="col-md-6"><div className="d-flex gap-3 align-items-center panel p-3"><div className="step-num">{i + 1}</div><span>{s[L]}</span></div></Reveal>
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
                <div className="panel p-3 mb-3"><small className="text-secondary">{t('you')}</small><div className="typing">{t('demo_need')}</div></div>
                <div className="panel p-3"><small className="text-amber">AI · 100% {t('match')}</small><div>Mansoura Precision Machining — cnc milling, spare parts, moulds</div></div>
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
              <MediaSlot src={g.src} alt={g.title[L]} className="gallery-item lift"><div className="cap"><h5 className="mb-1">{g.title[L]}</h5><small>{g.text[L]}</small></div></MediaSlot>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="container py-5 text-center">
        <Reveal><h2 className="mb-4">{t('ready')}</h2><Link to={user ? '/directory' : '/register'} className="btn btn-amber btn-lg">{t('cta_start')}</Link></Reveal>
      </section>
    </>
  );
}
