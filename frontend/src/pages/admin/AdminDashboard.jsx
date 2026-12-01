import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import api from '../../services/api';
import AdminLayout from './AdminLayout';
import { useTheme } from '../../components/ui';
import { ORDER_STATUS, adminPath, formatDate, formatPrice } from '../../config';

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [orders, setOrders] = useState([]);
  const [lowStock, setLowStock] = useState([]);
  const { theme } = useTheme();
  const dark = theme === 'dark';

  useEffect(() => {
    api.get('/api/admin/stats').then((r) => setStats(r.data)).catch(() => setStats({}));
    api.get('/api/admin/orders', { params: { limit: 6 } }).then((r) => setOrders(r.data.orders || [])).catch(() => {});
    api.get('/api/admin/products/low-stock').then((r) => setLowStock(r.data || [])).catch(() => {});
  }, []);

  const s = stats || {};
  const growth = Number(s.revenue?.growth || 0);
  const kpis = [
    { label: 'Chiffre d\'affaires', value: formatPrice(s.revenue?.total), note: 'Commandes payées' },
    { label: 'Ce mois-ci', value: formatPrice(s.revenue?.thisMonth), note: growth ? `${growth > 0 ? '+' : ''}${growth} % par rapport au mois dernier` : 'Mois en cours' },
    { label: 'Panier moyen', value: formatPrice(s.averageOrder), note: 'Sur l\'ensemble des commandes' },
    { label: 'Commandes', value: s.orders?.total ?? 0, note: `${s.orders?.thisMonth ?? 0} ce mois-ci` },
    { label: 'Clients', value: s.clients?.total ?? 0, note: 'Comptes créés' },
    { label: 'Nouveaux clients', value: s.clients?.thisMonth ?? 0, note: 'Ce mois-ci' },
  ];

  const chart = (s.dailySales || []).map((d) => ({
    day: new Date(d._id).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric' }),
    revenue: d.revenue,
  }));

  const lowVariants = lowStock.flatMap((p) => p.variants.filter((v) => v.stock < 5).map((v) => ({ id: `${p._id}-${v.size}`, name: p.name, size: v.size, stock: v.stock })));

  return (
    <AdminLayout
      title="Tableau de bord"
      subtitle={new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
      actions={<Link to={`${adminPath('/produits')}?nouveau=1`} className="btn btn-dark btn-sm">Nouveau produit</Link>}
    >
      <div className="kpis">
        {kpis.map(({ label, value, note }) => (
          <div className="kpi" key={label}>
            <small>{label}</small>
            <strong>{stats ? value : '...'}</strong>
            <em>{note}</em>
          </div>
        ))}
      </div>

      <div className="admin-grid">
        <div className="box">
          <div className="box-head"><h3>Ventes des 7 derniers jours</h3></div>
          {chart.length > 0 ? (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={chart} margin={{ left: 0, right: 8, top: 8 }}>
                <CartesianGrid stroke={dark ? '#2C1F34' : '#ECE4F1'} vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#8A7E93' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: '#8A7E93' }} axisLine={false} tickLine={false} width={70} tickFormatter={(v) => v.toLocaleString('fr-FR')} />
                <Tooltip cursor={{ fill: dark ? 'rgba(199,164,236,0.08)' : 'rgba(91,42,134,0.06)' }} formatter={(v) => [formatPrice(v), 'Ventes']} contentStyle={{ background: dark ? '#1B1121' : '#fff', border: `1px solid ${dark ? '#2C1F34' : '#ECE4F1'}`, borderRadius: 14, fontFamily: 'Jost' }} />
                <Bar dataKey="revenue" fill={dark ? '#C7A4EC' : '#5B2A86'} barSize={28} radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : <p className="muted" style={{ fontSize: 14 }}>Aucune vente payée sur les 7 derniers jours.</p>}
        </div>

        <div className="box">
          <div className="box-head"><h3>Stock faible</h3><Link to={adminPath('/produits')} className="muted" style={{ fontSize: 13 }}>Gérer</Link></div>
          {lowVariants.length === 0 ? <p className="muted" style={{ fontSize: 14 }}>Tous les formats sont bien approvisionnés.</p> : (
            lowVariants.slice(0, 8).map((v) => (
              <div className="low-item" key={v.id}>
                <span>{v.name} <span className="muted">{v.size} ml</span></span>
                <span>{v.stock === 0 ? 'Épuisé' : `${v.stock} restant${v.stock > 1 ? 's' : ''}`}</span>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="box">
        <div className="box-head"><h3>Dernières commandes</h3><Link to={adminPath('/commandes')} className="muted" style={{ fontSize: 13 }}>Tout voir</Link></div>
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Commande</th><th>Client</th><th>Date</th><th>Total</th><th>Statut</th></tr></thead>
            <tbody>
              {orders.length === 0 && <tr><td colSpan={5} className="muted">Aucune commande pour le moment.</td></tr>}
              {orders.map((o) => (
                <tr key={o._id}>
                  <td style={{ color: 'var(--ink)' }}>{o.orderNumber}</td>
                  <td>{o.user?.name || o.shippingAddress?.nom}</td>
                  <td className="muted">{formatDate(o.createdAt)}</td>
                  <td>{formatPrice(o.total)}</td>
                  <td><span className={`status ${o.status}`}>{ORDER_STATUS[o.status]}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AdminLayout>
  );
}
