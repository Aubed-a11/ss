import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { Menu } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Logo, ThemeSwitch } from '../../components/ui';

const LINKS = [
  { to: '/admin', end: true, label: 'Tableau de bord' },
  { to: '/admin/produits', label: 'Produits' },
  { to: '/admin/commandes', label: 'Commandes' },
];

export default function AdminLayout({ title, subtitle, actions, children }) {
  const [open, setOpen] = useState(false);
  const { logout } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="admin">
      <div className={`drawer-backdrop${open ? ' open' : ''}`} onClick={() => setOpen(false)} />
      <aside className={`admin-side${open ? ' open' : ''}`}>
        <div className="admin-brand">
          <Logo light />
          <small>Administration</small>
        </div>
        {LINKS.map(({ to, end, label }) => (
          <NavLink key={to} to={to} end={end} onClick={() => setOpen(false)} className={({ isActive }) => `admin-link${isActive ? ' active' : ''}`}>{label}</NavLink>
        ))}
        <div className="admin-side-foot">
          <NavLink to="/" className="admin-link">Voir la boutique</NavLink>
          <button className="admin-link" onClick={() => { logout(); navigate('/'); }}>Déconnexion</button>
        </div>
      </aside>

      <main className="admin-main">
        <div className="admin-top">
          <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
            <button className="icon-btn admin-burger" onClick={() => setOpen(true)} aria-label="Ouvrir le menu"><Menu /></button>
            <div>
              <h1>{title}</h1>
              {subtitle && <p>{subtitle}</p>}
            </div>
          </div>
          <div className="admin-top-actions">
            {actions}
            <ThemeSwitch />
          </div>
        </div>
        {children}
      </main>
    </div>
  );
}
