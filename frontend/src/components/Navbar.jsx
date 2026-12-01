import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X, Search, User, ShoppingBag } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { Brand, ThemeSwitch } from './ui';
import { ADMIN_URL, IS_PUBLIC_SHOP_HOST, SHOP } from '../config';

const LINKS = [
  { to: '/', label: 'Accueil' },
  { to: '/catalogue', label: 'Boutique' },
  { to: '/catalogue?famille=Oriental', label: 'Orientaux' },
  { to: '/suivi-commandes', label: 'Suivi' },
];

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { user, logout } = useAuth();
  const { itemCount } = useCart();
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => { setOpen(false); }, [location]);
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [open]);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const isActive = (to) => {
    const [path, query] = to.split('?');
    if (query) return location.pathname === path && location.search === `?${query}`;
    if (path === '/catalogue') return location.pathname === path && !location.search.includes('famille=Oriental');
    return location.pathname === path;
  };

  const half = Math.ceil(LINKS.length / 2);

  return (
    <>
      <div className="topbar">
        <div className="container">
          <span>Livraison partout au Sénégal sous 24 à 48 h</span>
          <div className="topbar-right">
            <Link to="/suivi-commandes">Suivre ma commande</Link>
            <a href={`tel:${SHOP.phoneRaw}`}>{SHOP.phone}</a>
          </div>
        </div>
      </div>

      <header className={`nav${scrolled ? ' scrolled' : ''}`}>
        <div className="container">
          <div className="nav-left">
            <button className="icon-btn nav-burger" onClick={() => setOpen(true)} aria-label="Ouvrir le menu"><Menu /></button>
            <nav className="nav-links" aria-label="Navigation principale">
              {LINKS.slice(0, half).map((l) => (
                <NavLink key={l.to} to={l.to} className={() => `nav-link${isActive(l.to) ? ' active' : ''}`}>{l.label}</NavLink>
              ))}
            </nav>
          </div>

          <Link to="/" className="nav-center" aria-label="SS Parfumerie, accueil"><Brand /></Link>

          <div className="nav-actions">
            <nav className="nav-links" style={{ marginRight: 20 }} aria-label="Navigation secondaire">
              {LINKS.slice(half).map((l) => (
                <NavLink key={l.to} to={l.to} className={() => `nav-link${isActive(l.to) ? ' active' : ''}`}>{l.label}</NavLink>
              ))}
            </nav>
            <ThemeSwitch className="hide-sm" />
            <button className="icon-btn hide-sm" aria-label="Rechercher" onClick={() => navigate('/catalogue')}><Search /></button>
            <Link className="icon-btn" to={user ? '/mes-commandes' : '/login'} aria-label="Mon compte"><User /></Link>
            <Link className="icon-btn" to="/panier" aria-label={`Panier, ${itemCount} article${itemCount > 1 ? 's' : ''}`}>
              <ShoppingBag />
              {itemCount > 0 && <span className="count-dot">{itemCount}</span>}
            </Link>
          </div>
        </div>
      </header>

      <div className={`drawer-backdrop${open ? ' open' : ''}`} onClick={() => setOpen(false)} />
      <aside className={`drawer${open ? ' open' : ''}`} aria-hidden={!open}>
        <div className="drawer-head">
          <Brand />
          <button className="icon-btn" onClick={() => setOpen(false)} aria-label="Fermer le menu"><X /></button>
        </div>
        {LINKS.map((l) => <Link key={l.to} className="drawer-link" to={l.to}>{l.label}</Link>)}
        <Link className="drawer-link" to="/panier">Panier{itemCount > 0 ? ` (${itemCount})` : ''}</Link>
        {user ? (
          <>
            <Link className="drawer-link" to="/mes-commandes">Mes commandes</Link>
            {user.role === 'admin' && (IS_PUBLIC_SHOP_HOST
              ? <a className="drawer-link" href={ADMIN_URL}>Administration</a>
              : <Link className="drawer-link" to="/admin">Administration</Link>)}
            <button className="drawer-link" onClick={() => { logout(); navigate('/'); }}>Se déconnecter</button>
          </>
        ) : (
          <Link className="drawer-link" to="/login">Se connecter</Link>
        )}
        <div className="drawer-foot">
          <ThemeSwitch />
          <span style={{ marginTop: 16 }}>{SHOP.city}</span>
          <a href={`tel:${SHOP.phoneRaw}`}>{SHOP.phone}</a>
        </div>
      </aside>
    </>
  );
}
