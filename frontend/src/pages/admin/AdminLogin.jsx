import React, { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { errorMessage } from '../../services/api';
import { Logo, ThemeSwitch } from '../../components/ui';
import { SHOP_URL, adminPath } from '../../config';

export default function AdminLogin() {
  const { user, login, logout } = useAuth();
  const [form, setForm] = useState({ email: '', password: '' });
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);

  if (user?.role === 'admin') return <Navigate to={adminPath()} replace />;

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const u = await login(form.email, form.password);
      if (u.role !== 'admin') {
        logout();
        toast.error('Ce compte n\'a pas accès à l\'administration.');
      }
    } catch (err) {
      toast.error(errorMessage(err, 'Connexion impossible'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="admin-login">
      <div className="admin-login-box">
        <Logo className="auth-logo" />
        <h1 className="display h3" style={{ margin: '10px 0 6px' }}>Administration</h1>
        <p className="muted" style={{ marginBottom: 28 }}>Accès réservé à l'équipe SS Parfumerie.</p>
        <form onSubmit={submit} style={{ display: 'grid', gap: 18 }}>
          <div className="field"><label>Adresse e-mail</label><input className="input" type="email" required autoComplete="username" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
          <div className="field">
            <label>Mot de passe</label>
            <div className="pw">
              <input className="input" type={show ? 'text' : 'password'} required autoComplete="current-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
              <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? 'Masquer' : 'Afficher'}>{show ? <EyeOff /> : <Eye />}</button>
            </div>
          </div>
          <button className="btn btn-dark btn-block" disabled={loading}>{loading ? 'Connexion en cours' : 'Se connecter'}</button>
        </form>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 28, gap: 12 }}>
          <a className="link-line" href={SHOP_URL}>Voir la boutique</a>
          <ThemeSwitch />
        </div>
      </div>
    </div>
  );
}
