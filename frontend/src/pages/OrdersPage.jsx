import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Empty, Loader } from '../components/ui';
import { ORDER_STATUS, PAYMENT_METHOD, formatDate, formatPrice } from '../config';

export default function OrdersPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [orders, setOrders] = useState(null);

  useEffect(() => {
    api.get('/api/orders/my').then((r) => setOrders(r.data || [])).catch(() => setOrders([]));
  }, []);

  return (
    <div className="container">
      <div className="page-head" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 24, flexWrap: 'wrap' }}>
        <div>
          <h1 className="display h1">Bonjour, <em>{user?.name?.split(' ')[0]}</em></h1>
          <p className="lead" style={{ marginTop: 14 }}>Retrouvez ici l'historique et le suivi de vos commandes.</p>
        </div>
        <button className="pill-link" onClick={() => { logout(); navigate('/'); }}>Se déconnecter</button>
      </div>

      <div style={{ paddingBottom: 120 }}>
        {orders === null ? <Loader /> : orders.length === 0 ? (
          <Empty title="Aucune commande pour l'instant" text="Votre première fragrance vous attend.">
            <Link to="/catalogue" className="btn btn-dark">Voir la collection</Link>
          </Empty>
        ) : orders.map((o) => (
          <article className="order" key={o._id}>
            <div className="order-head">
              <div><small>Commande</small><strong>{o.orderNumber}</strong></div>
              <div><small>Date</small><strong>{formatDate(o.createdAt)}</strong></div>
              <div><small>Paiement</small><strong>{PAYMENT_METHOD[o.paymentInfo?.method] || 'Carte bancaire'}</strong></div>
              <div><small>Total</small><strong>{formatPrice(o.total)}</strong></div>
              <span className={`status ${o.status}`}>{ORDER_STATUS[o.status]}</span>
            </div>
            <div className="order-items">
              {o.items.map((it, i) => (
                <div className="order-item" key={i}>
                  <span style={{ color: 'var(--ink)' }}>{it.name} <span className="muted">{it.size} ml, quantité {it.quantity}</span></span>
                  <span>{formatPrice(it.price * it.quantity)}</span>
                </div>
              ))}
              {o.trackingNumber && <p className="muted" style={{ fontSize: 13, marginTop: 10 }}>Numéro de suivi : {o.trackingNumber}</p>}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
