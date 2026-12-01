import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Sun, Moon } from 'lucide-react';
import { assetUrl } from '../config';

/* ---------- Thème clair et sombre ---------- */
const ThemeContext = createContext({ theme: 'light', setTheme: () => {} });

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(() => document.documentElement.getAttribute('data-theme') || 'light');
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try { localStorage.setItem('ss_theme', theme); } catch { /* stockage indisponible */ }
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#110A15' : '#FBF8FC');
  }, [theme]);
  return <ThemeContext.Provider value={{ theme, setTheme }}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);

export function ThemeSwitch({ className = '' }) {
  const { theme, setTheme } = useTheme();
  return (
    <div className={`theme-switch ${className}`} role="group" aria-label="Apparence">
      <button className={theme === 'light' ? 'on' : ''} onClick={() => setTheme('light')} aria-label="Mode clair" aria-pressed={theme === 'light'}><Sun /></button>
      <button className={theme === 'dark' ? 'on' : ''} onClick={() => setTheme('dark')} aria-label="Mode sombre" aria-pressed={theme === 'dark'}><Moon /></button>
    </div>
  );
}

/* ---------- Logo violet, fond transparent ---------- */
export function Logo({ variant = 'full', light, className, alt = 'SS Parfumerie' }) {
  const { theme } = useTheme();
  const useLight = light ?? theme === 'dark';
  const name = variant === 'mark' ? 'monogram' : 'logo-ss';
  return <img src={`/brand/${name}-violet${useLight ? '-light' : ''}.svg`} alt={alt} className={className} />;
}

export function Brand({ compact = false }) {
  return (
    <span className={`brand${compact ? ' compact' : ''}`} aria-label="SS Parfumerie">
      <span className="brand-mark"><Logo variant="mark" alt="" /></span>
      <span className="brand-text">
        <strong>SS</strong>
        <span>Parfumerie</span>
      </span>
    </span>
  );
}

export function ProductImage({ src, alt, className }) {
  const [failed, setFailed] = useState(false);
  const url = assetUrl(src);
  if (!url || failed) return <div className={`media-fallback ${className || ''}`}><Logo variant="mark" alt="" /></div>;
  return <img src={url} alt={alt} loading="lazy" className={className} onError={() => setFailed(true)} />;
}

export function Reveal({ children, delay = 0, as: Tag = 'div', className = '', ...rest }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || !('IntersectionObserver' in window)) { setVisible(true); return undefined; }
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setVisible(true); io.disconnect(); }
    }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <Tag ref={ref} className={`reveal${visible ? ' in' : ''} ${className}`} style={{ transitionDelay: `${delay}ms` }} {...rest}>
      {children}
    </Tag>
  );
}

export function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}

export function Empty({ title, text, children }) {
  return (
    <div className="empty">
      <h3>{title}</h3>
      {text && <p>{text}</p>}
      {children}
    </div>
  );
}

export function Loader() {
  return (
    <div className="container page" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
      <span className="serif italic muted" style={{ fontSize: 24 }}>Chargement</span>
    </div>
  );
}

export function Crumbs({ items }) {
  return (
    <nav className="crumbs" aria-label="Fil d'Ariane">
      {items.map((it, i) => (
        <React.Fragment key={i}>
          {i > 0 && <i aria-hidden="true" />}
          {it.to ? <Link to={it.to}>{it.label}</Link> : <span>{it.label}</span>}
        </React.Fragment>
      ))}
    </nav>
  );
}
