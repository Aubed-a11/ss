import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import api from '../../services/api';
import AdminLayout from './AdminLayout';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../components/ui';
import { ORDER_STATUS, adminPath, formatPrice } from '../../config';

const DAY = 24 * 3600 * 1000;
const dayKey = (d) => new Date(d).toISOString().slice(0, 10);
const shortDate = (d) => new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
const ago = (d) => {
  const m = Math.round((Date.now() - new Date(d)) / 60000);
  if (m < 60) return `il y a ${Math.max(1, m)} min`;
  if (m < 1440) return `il y a ${Math.round(m / 60)} h`;
  return shortDate(d);
};
const initials = (name = '') => name.split(' ').map((w) => w[0]).filter(Boolean).slice(0, 2).join('').toUpperCase() || 'C';

export default function AdminDashboard() {
  const { user } = useAuth();
  const { theme } = useTheme();
  const dark = theme === 'dark';
  const [stats, setStats] = useState(null);
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [range, setRange] = useState(7);

  useEffect(() => {
    api.get('/api/admin/stats').then((r) => setStats(r.data)).catch(() => setStats({}));
    api.get('/api/admin/orders', { params: { limit: 300 } }).then((r) => setOrders(r.data.orders || [])).catch(() => {});
    api.get('/api/products', { params: { limit: 500, all: 1 } }).then((r) => setProducts(r.data.products || [])).catch(() => {});
  }, []);

  // Courbe des ventes sur 7 ou 30 jours, jours vides compris.
  const series = useMemo(() => {
    const byDay = {};
    orders.filter((o) => o.status !== 'cancelled').forEach((o) => {
      const k = dayKey(o.createdAt);
      byDay[k] = (byDay[k] || 0) + o.total;
    });
    const out = [];
    for (let i = range - 1; i >= 0; i -= 1) {
      const d = new Date(Date.now() - i * DAY);
      out.push({ label: shortDate(d), value: byDay[dayKey(d)] || 0 });
    }
    return out;
  }, [orders, range]);
  const rangeTotal = series.reduce((s, p) => s + p.value, 0);

  const best = useMemo(() => {
    const map = {};
    orders.filter((o) => o.status !== 'cancelled').forEach((o) => o.items.forEach((it) => {
      map[it.name] = (map[it.name] || 0) + it.quantity;
    }));
    const list = Object.entries(map).sort((a, b) => b[1] - a[1]).slice(0, 5);
    const max = list[0]?.[1] || 1;
    return list.map(([name, qty]) => ({ name, qty, pct: Math.round((qty / max) * 100) }));
  }, [orders]);

  const pending = orders.filter((o) => o.status === 'pending' || o.status === 'confirmed').length;
  const drafts = products.filter((p) => !p.isActive).length;
  const lowStock = products.filter((p) => p.isActive && p.variants.some((v) => v.stock < 5)).length;
  const growth = Number(stats?.revenue?.growth || 0);
  const hello = new Date().getHours() < 18 ? 'Bonjour' : 'Bonsoir';
  const accent = dark ? '#C7A4EC' : '#5B2A86';

  return (
    <AdminLayout
      title={`${hello}, ${user?.name?.split(' ')[0] || ''}`}
      subtitle={new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
      actions={<Link to={`${adminPath('/produits')}?nouveau=1`} className="btn btn-dark btn-sm">Nouveau produit</Link>}
    >
      <section className="dash-hero">
        <div>
          <small>Chiffre d'affaires du mois</small>
          <div className="big">{stats ? formatPrice(stats.revenue?.thisMonth) : 'Chargement'}</div>
          {stats && (growth !== 0
            ? <span className={`trend ${growth > 0 ? 'up' : 'down'}`}>{growth > 0 ? '+' : ''}{growth} % par rapport au mois dernier</span>
            : <span className="trend">Total encaissé : {formatPrice(stats.revenue?.total)}</span>)}
        </div>
        <div className="dash-hero-stats">
          <div className="dash-hero-stat"><strong>{stats?.orders?.total ?? 0}</strong><span>Commandes</span></div>
          <div className="dash-hero-stat"><strong>{stats?.clients?.total ?? 0}</strong><span>Clients</span></div>
          <div className="dash-hero-stat"><strong>{stats ? Math.round((stats.averageOrder || 0) / 1000) : 0} k</strong><span>Panier moyen</span></div>
        </div>
      </section>

      <section className="todo">
        <Link to={adminPath('/commandes')} className={`todo-card${pending ? '' : ' ok'}`}>
          <div><strong>{pending}</strong><span>Commandes à traiter</span></div>
          <em>Voir</em>
        </Link>
        <Link to={adminPath('/produits')} className="todo-card">
          <div><strong>{drafts}</strong><span>Produits en brouillon</span></div>
          <em>Compléter</em>
        </Link>
        <Link to={adminPath('/produits')} className={`todo-card${lowStock ? ' alert' : ' ok'}`}>
          <div><strong>{lowStock}</strong><span>Produits en stock faible</span></div>
          <em>Réapprovisionner</em>
        </Link>
      </section>

      <div className="dash-grid">
        <div className="box">
          <div className="box-head">
            <h3>Ventes</h3>
            <div className="chart-tabs">
              {[7, 30].map((n) => <button key={n} className={range === n ? 'on' : ''} onClick={() => setRange(n)}>{n} jours</button>)}
            </div>
          </div>
          <p className="chart-total">{formatPrice(rangeTotal)}<small>sur {range} jours, hors annulations</small></p>
          <ResponsiveContainer width="100%" height={250}>
            <AreaChart data={series} margin={{ left: 0, right: 12, top: 6, bottom: 0 }}>
              <defs>
                <linearGradient id="salesFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={accent} stopOpacity={0.28} />
                  <stop offset="100%" stopColor={accent} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke={dark ? '#2C1F34' : '#ECE4F1'} vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#8A7E93' }} axisLine={false} tickLine={false} interval="preserveStartEnd" minTickGap={22} padding={{ left: 6, right: 14 }} />
              <YAxis tick={{ fontSize: 12, fill: '#8A7E93' }} axisLine={false} tickLine={false} width={56} tickFormatter={(v) => (v >= 1000 ? `${Math.round(v / 1000)} k` : v)} />
              <Tooltip
                cursor={{ stroke: accent, strokeOpacity: 0.25 }}
                formatter={(v) => [formatPrice(v), 'Ventes']}
                contentStyle={{ background: dark ? '#1B1121' : '#fff', border: `1px solid ${dark ? '#2C1F34' : '#ECE4F1'}`, borderRadius: 14, fontFamily: 'Jost' }}
              />
              <Area type="monotone" dataKey="value" stroke={accent} strokeWidth={2.2} fill="url(#salesFill)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="box">
          <div className="box-head"><h3>Meilleures ventes</h3></div>
          {best.length === 0 ? <p className="empty-line">Les produits les plus vendus apparaîtront ici.</p> : (
            <div className="rank">
              {best.map((b, i) => (
                <div className="rank-row" key={b.name}>
                  <span>{i + 1}</span>
                  <div><div className="rank-name">{b.name}</div><div className="rank-bar"><i style={{ width: `${b.pct}%` }} /></div></div>
                  <span className="rank-qty">{b.qty} vendu{b.qty > 1 ? 's' : ''}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="box">
        <div className="box-head"><h3>Dernières commandes</h3><Link to={adminPath('/commandes')} className="pill-link">Tout voir</Link></div>
        {orders.length === 0 ? <p className="empty-line">Aucune commande pour le moment.</p> : (
          <div className="feed">
            {orders.slice(0, 6).map((o) => {
              const name = o.user?.name || o.shippingAddress?.nom || 'Client';
              return (
                <div className="feed-row" key={o._id}>
                  <span className="avatar">{initials(name)}</span>
                  <div><strong>{name}</strong><small>{o.orderNumber}, {ago(o.createdAt)}</small></div>
                  <span className={`status ${o.status}`}>{ORDER_STATUS[o.status]}</span>
                  <span className="feed-total">{formatPrice(o.total)}</span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
