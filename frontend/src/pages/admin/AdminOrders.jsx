import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api, { errorMessage } from '../../services/api';
import AdminLayout from './AdminLayout';
import { ORDER_STATUS, PAYMENT_METHOD, PAYMENT_STATUS, formatDate, formatPrice } from '../../config';

export default function AdminOrders() {
  const [orders, setOrders] = useState([]);
  const [total, setTotal] = useState(0);
  const [filter, setFilter] = useState('');
  const [openId, setOpenId] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    api.get('/api/admin/orders', { params: { status: filter || undefined, limit: 100 } })
      .then((r) => { setOrders(r.data.orders || []); setTotal(r.data.total || 0); })
      .catch((e) => toast.error(errorMessage(e)))
      .finally(() => setLoading(false));
  };
  useEffect(load, [filter]);

  const changeStatus = async (id, status) => {
    try {
      await api.put(`/api/orders/${id}/status`, { status });
      setOrders((list) => list.map((o) => (o._id === id ? { ...o, status } : o)));
      toast.success(`Statut mis à jour : ${ORDER_STATUS[status]}`);
    } catch (e) { toast.error(errorMessage(e)); }
  };

  return (
    <AdminLayout
      title="Commandes"
      subtitle={`${total} commande${total > 1 ? 's' : ''}${filter ? `, statut ${ORDER_STATUS[filter].toLowerCase()}` : ''}`}
      actions={
        <select className="select" style={{ width: 220, height: 44, fontSize: 14 }} value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="">Tous les statuts</option>
          {Object.entries(ORDER_STATUS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      }
    >
      <div className="box" style={{ padding: 0 }}>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr><th>Commande</th><th>Client</th><th>Date</th><th>Paiement</th><th>Total</th><th>Statut</th><th /></tr>
            </thead>
            <tbody>
              {loading && <tr><td colSpan={7} className="muted">Chargement</td></tr>}
              {!loading && orders.length === 0 && <tr><td colSpan={7} className="muted">Aucune commande.</td></tr>}
              {!loading && orders.map((o) => (
                <React.Fragment key={o._id}>
                  <tr>
                    <td style={{ color: 'var(--ink)' }}>{o.orderNumber}</td>
                    <td>
                      <div>{o.user?.name || o.shippingAddress?.nom}</div>
                      <div className="muted" style={{ fontSize: 12 }}>{o.shippingAddress?.telephone}</div>
                    </td>
                    <td className="muted">{formatDate(o.createdAt)}</td>
                    <td>
                      <div>{PAYMENT_METHOD[o.paymentInfo?.method] || 'Non précisé'}</div>
                      <div className="muted" style={{ fontSize: 12 }}>{PAYMENT_STATUS[o.paymentInfo?.status]}</div>
                    </td>
                    <td>{formatPrice(o.total)}</td>
                    <td>
                      <select className="select" value={o.status} onChange={(e) => changeStatus(o._id, e.target.value)}>
                        {Object.entries(ORDER_STATUS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                      </select>
                    </td>
                    <td>
                      <button className="text-btn" onClick={() => setOpenId(openId === o._id ? null : o._id)}>
                        {openId === o._id ? 'Masquer' : 'Détails'}
                      </button>
                    </td>
                  </tr>
                  {openId === o._id && (
                    <tr className="order-detail">
                      <td colSpan={7}>
                        <div className="detail-grid">
                          <div>
                            <h6>Articles</h6>
                            {o.items.map((it, i) => <div key={i}>{it.name}, {it.size} ml, quantité {it.quantity} <span className="muted">({formatPrice(it.price * it.quantity)})</span></div>)}
                          </div>
                          <div>
                            <h6>Livraison</h6>
                            <div>{o.shippingAddress?.nom}</div>
                            <div>{o.shippingAddress?.rue}</div>
                            <div>{o.shippingAddress?.ville} {o.shippingAddress?.codePostal}</div>
                            <div>{o.shippingAddress?.telephone}</div>
                          </div>
                          <div>
                            <h6>Client et paiement</h6>
                            <div>{o.user?.email}</div>
                            {o.paymentInfo?.omPhone && <div>Orange Money : {o.paymentInfo.omPhone}</div>}
                            <div>Sous-total : {formatPrice(o.subtotal)}</div>
                            <div>Livraison : {formatPrice(o.shippingCost)}</div>
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AdminLayout>
  );
}
