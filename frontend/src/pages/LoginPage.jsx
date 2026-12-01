import React, { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { Logo } from '../components/ui';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { errorMessage } from '../services/api';

export default function LoginPage() {
  const [params] = useSearchParams();
  const next = params.get('next');
  const { user, login, register } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState('login');
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '' });

  if (user) return <Navigate to={next || (user.role === 'admin' ? '/admin' : '/mes-commandes')} replace />;

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (mode === 'login') {
        const u = await login(form.email, form.password);
        toast.success(`Bienvenue, ${u.name.split(' ')[0]}`);
        navigate(next || (u.role === 'admin' ? '/admin' : '/'));
      } else {
        const u = await register(form.name, form.email, form.password);
        toast.success(`Bienvenue, ${u.name.split(' ')[0]}. Votre compte est créé.`);
        navigate(next || '/');
      }
    } catch (err) {
      toast.error(errorMessage(err, 'Connexion impossible'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth">
      <div className="auth-media">
        <img src="/parfum-hero.jpeg" alt="" />
        <blockquote>Le parfum est la forme la plus intense du souvenir.</blockquote>
      </div>
      <div className="auth-panel">
        <div className="auth-box">
          <Link to="/"><Logo className="auth-logo" /></Link>
          <div className="tabs">
            <button className={`tab${mode === 'login' ? ' active' : ''}`} onClick={() => setMode('login')}>Connexion</button>
            <button className={`tab${mode === 'register' ? ' active' : ''}`} onClick={() => setMode('register')}>Créer un compte</button>
          </div>
          <h1 className="display h3" style={{ marginBottom: 28 }}>
            {mode === 'login' ? <>Heureux de <em>vous revoir</em></> : <>Bienvenue <em>à la maison</em></>}
          </h1>
          <form onSubmit={submit} style={{ display: 'grid', gap: 18 }}>
            {mode === 'register' && (
              <div className="field"><label>Nom complet</label><input className="input" required value={form.name} onChange={set('name')} autoComplete="name" /></div>
            )}
            <div className="field"><label>Adresse e-mail</label><input className="input" type="email" required value={form.email} onChange={set('email')} autoComplete="email" /></div>
            <div className="field">
              <label>Mot de passe</label>
              <div className="pw">
                <input className="input" type={show ? 'text' : 'password'} required minLength={6} value={form.password} onChange={set('password')}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'} />
                <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? 'Masquer' : 'Afficher'}>{show ? <EyeOff /> : <Eye />}</button>
              </div>
            </div>
            <button className="btn btn-dark btn-block" disabled={loading} style={{ marginTop: 8 }}>
              {loading ? 'Veuillez patienter' : mode === 'login' ? 'Se connecter' : 'Créer mon compte'}
            </button>
          </form>
          <p className="muted" style={{ fontSize: 13, marginTop: 24 }}>
            {mode === 'login' ? 'Pas encore de compte ? ' : 'Déjà client ? '}
            <button className="link-line" onClick={() => setMode(mode === 'login' ? 'register' : 'login')}>
              {mode === 'login' ? 'Créer un compte' : 'Se connecter'}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
