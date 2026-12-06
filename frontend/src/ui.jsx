import { useEffect, useRef, useState } from 'react';
import { useLang } from './i18n';

export function Reveal({ children, delay = 0, className = '' }) {
  const ref = useRef(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setOn(true); io.disconnect(); } }, { threshold: 0.15 });
    io.observe(ref.current);
    return () => io.disconnect();
  }, []);
  return <div ref={ref} className={`reveal ${on ? 'in' : ''} ${className}`} style={{ transitionDelay: `${delay}ms` }}>{children}</div>;
}

export function Counter({ value = 0, duration = 1400 }) {
  const ref = useRef(null);
  const [n, setN] = useState(0);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const t0 = performance.now();
      const tick = (t) => {
        const p = Math.min(1, (t - t0) / duration);
        setN(Math.round(value * (1 - Math.pow(1 - p, 3))));
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    io.observe(ref.current);
    return () => io.disconnect();
  }, [value, duration]);
  return <span ref={ref}>{n}</span>;
}

// Animated gradient fallback, then the real photo when the file loads.
export function MediaSlot({ src, alt = '', className = '', children, priority = false }) {
  const [ok, setOk] = useState(Boolean(src));
  return (
    <div className={`media-slot ${className}`}>
      <div className="media-fallback" aria-hidden="true" />
      {ok && (
        <img
          className="media-el"
          src={src}
          alt={alt}
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : 'low'}
          decoding={priority ? 'sync' : 'async'}
          onError={() => setOk(false)}
        />
      )}
      {children}
    </div>
  );
}

const STATUS = { pending: 'warning', proposal: 'info', accepted: 'success', declined: 'danger' };
export function StatusBadge({ status }) {
  const { t } = useLang();
  return <span className={`badge text-bg-${STATUS[status] || 'secondary'}`}>{t(status)}</span>;
}
export function RoleBadge({ role }) {
  const { t } = useLang();
  return <span className="badge role-badge">{t(role)}</span>;
}
export function VerifiedBadge() {
  const { t } = useLang();
  return <span className="badge text-bg-success"><i className="bi bi-patch-check-fill me-1" />{t('verified')}</span>;
}
export const Gear = ({ size = 120, className = '' }) => (
  <svg className={`gear ${className}`} width={size} height={size} viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
    <circle cx="32" cy="32" r="10" /><path d="M32 6v8M32 50v8M6 32h8M50 32h8M13.6 13.6l5.6 5.6M44.8 44.8l5.6 5.6M13.6 50.4l5.6-5.6M44.8 19.2l5.6-5.6" />
  </svg>
);
export function Alert({ error, ok }) {
  if (!error && !ok) return null;
  return <div className={`alert alert-${error ? 'danger' : 'success'} py-2`}>{error || ok}</div>;
}
