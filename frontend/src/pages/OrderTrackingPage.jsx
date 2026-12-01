import React, { useState } from 'react';
import api, { errorMessage } from '../services/api';
import { ORDER_STATUS, ORDER_STEPS, formatDate, formatPrice } from '../config';

export default function OrderTrackingPage() {
  const [form, setForm] = useState({ orderNumber: '', email: '' });
  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true); setError(''); setOrder(null);
    try {
      const { data } = await api.get('/api/orders/track', { params: { orderNumber: form.orderNumber.trim().toUpperCase(), email: form.email.trim() } });
      setOrder(data);
    } catch (err) {
      setError(errorMessage(err, 'Commande introuvable'));
    } finally {
      setLoading(false);
    }
  };

  const idx = order ? ORDER_STEPS.indexOf(order.status) : -1;
  const cancelled = order?.status === 'cancelled';

  return (
    <div className="container">
      <div className="page-head">
        <h1 className="display h1">Suivre <em>une commande</em></h1>
        <p className="lead" style={{ marginTop: 14 }}>Saisissez votre numéro de commande et l'adresse e-mail utilisée lors de l'achat.</p>
      </div>

      <div className="narrow" style={{ paddingBottom: 120 }}>
        <form className="panel" onSubmit={submit} style={{ display: 'grid', gap: 18 }}>
          <div className="form-grid">
            <div className="field"><label>Numéro de commande</label><input className="input" required placeholder="ELX-1001" value={form.orderNumber} onChange={(e) => setForm({ ...form, orderNumber: e.target.value })} /></div>
            <div className="field"><label>Adresse e-mail</label><input className="input" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
          </div>
          <button className="btn btn-dark" disabled={loading}>{loading ? 'Recherche en cours' : 'Rechercher'}</button>
          {error && <p style={{ color: 'var(--danger)', fontSize: 14 }}>{error}</p>}
        </form>

        {order && (
          <div className="panel" style={{ marginTop: 24 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap', alignItems: 'baseline' }}>
              <div>
                <p className="small-caps muted">Commande du {formatDate(order.createdAt)}</p>
                <h2 className="display h3" style={{ marginTop: 6 }}>{order.orderNumber}</h2>
              </div>
              <span className={`status ${order.status}`}>{ORDER_STATUS[order.status]}</span>
            </div>

            {!cancelled && (
              <div className="timeline">
                <div className="timeline-bar" style={{ width: `${Math.max(0, idx) * 20}%` }} />
                {ORDER_STEPS.map((s, i) => (
                  <div key={s} className={`tl-step${i <= idx ? ' done' : ''}${i === idx ? ' current' : ''}`}>
                    <div className="tl-dot" />
                    {ORDER_STATUS[s]}
                  </div>
                ))}
              </div>
            )}

            <div style={{ marginTop: 32 }}>
              {order.items.map((it, i) => (
                <div className="order-item" key={i}>
                  <span style={{ color: 'var(--ink)' }}>{it.name} <span className="muted">{it.size} ml, quantité {it.quantity}</span></span>
                  <span>{formatPrice(it.price * it.quantity)}</span>
                </div>
              ))}
              <div className="sum-total" style={{ marginBottom: 0 }}><span>Total</span><strong>{formatPrice(order.total)}</strong></div>
            </div>
            {order.trackingNumber && <p className="muted" style={{ fontSize: 14, marginTop: 16 }}>Numéro de suivi : {order.trackingNumber}</p>}
          </div>
        )}
      </div>
    </div>
  );
}
