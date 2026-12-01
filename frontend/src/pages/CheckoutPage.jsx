import React, { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { loadStripe } from '@stripe/stripe-js';
import { CardElement, Elements, useElements, useStripe } from '@stripe/react-stripe-js';
import toast from 'react-hot-toast';
import api, { errorMessage } from '../services/api';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { Crumbs, ProductImage, useTheme } from '../components/ui';
import { SHOP, formatPrice } from '../config';

const stripeKey = process.env.REACT_APP_STRIPE_PUBLIC_KEY;
const stripePromise = stripeKey ? loadStripe(stripeKey) : null;

const METHODS = [
  { id: 'orange_money', title: 'Orange Money', sub: `Transfert au ${SHOP.phone}` },
  { id: 'cash', title: 'Paiement à la livraison', sub: 'En espèces, à la remise du colis' },
  ...(stripeKey ? [{ id: 'stripe', title: 'Carte bancaire', sub: 'Visa, Mastercard' }] : []),
];

const cardStyle = (dark) => ({
  style: {
    base: { fontSize: '15px', color: dark ? '#F5EDF8' : '#24102F', fontFamily: 'Jost, Helvetica, sans-serif', fontWeight: '300', '::placeholder': { color: '#9C8FA6' } },
    invalid: { color: '#C4566A' },
  },
});

function CheckoutForm() {
  const stripe = useStripe();
  const elements = useElements();
  return <CheckoutInner stripe={stripe} elements={elements} />;
}

function CheckoutInner({ stripe, elements }) {
  const { items, total, shippingCost, clearCart } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { theme } = useTheme();
  const [method, setMethod] = useState('orange_money');
  const [omPhone, setOmPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [address, setAddress] = useState({ nom: user?.name || '', telephone: '', rue: '', ville: 'Dakar', codePostal: '' });

  const grandTotal = total + shippingCost;
  const set = (k) => (e) => setAddress((a) => ({ ...a, [k]: e.target.value }));

  if (items.length === 0) return <Navigate to="/panier" replace />;

  const submit = async (e) => {
    e.preventDefault();
    if (method === 'stripe' && (!stripe || !elements)) return;
    setLoading(true);
    try {
      const { data: order } = await api.post('/api/orders', {
        items: items.map((i) => ({ productId: i.productId, size: i.size, quantity: i.quantity })),
        shippingAddress: { ...address, pays: 'Sénégal' },
      });

      if (method === 'stripe') {
        const { data } = await api.post('/api/payments/create-intent', { amount: order.total, orderId: order._id });
        const { error } = await stripe.confirmCardPayment(data.clientSecret, { payment_method: { card: elements.getElement(CardElement) } });
        if (error) throw new Error(error.message);
        clearCart();
        toast.success('Paiement confirmé. Merci pour votre commande.');
        navigate('/mes-commandes');
      } else if (method === 'orange_money') {
        await api.post('/api/payments/orange-money', { orderId: order._id, amount: order.total, phone: omPhone });
        clearCart();
        navigate(`/paiement-orange-money?orderId=${order._id}&amount=${order.total}&ref=${order.orderNumber}`);
      } else {
        await api.post('/api/payments/cash-delivery', { orderId: order._id });
        clearCart();
        toast.success(`Commande ${order.orderNumber} confirmée. Paiement à la livraison.`);
        navigate('/mes-commandes');
      }
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const label = method === 'stripe' ? `Payer ${formatPrice(grandTotal)}` : method === 'orange_money' ? 'Valider et payer par Orange Money' : `Confirmer la commande`;

  return (
    <div className="container">
      <div className="page-head">
        <Crumbs items={[{ to: '/panier', label: 'Panier' }, { label: 'Commande' }]} />
        <h1 className="display h1">Finaliser <em>la commande</em></h1>
      </div>

      <form className="two-col" style={{ paddingBottom: 120 }} onSubmit={submit}>
        <div>
          <section className="block">
            <div className="block-title"><span>01</span><h2>Livraison</h2></div>
            <div className="form-grid">
              <div className="field"><label>Nom complet</label><input className="input" required value={address.nom} onChange={set('nom')} /></div>
              <div className="field"><label>Téléphone</label><input className="input" required type="tel" placeholder="77 000 00 00" value={address.telephone} onChange={set('telephone')} /></div>
              <div className="field full"><label>Adresse ou quartier</label><input className="input" required placeholder="Rue, quartier, point de repère" value={address.rue} onChange={set('rue')} /></div>
              <div className="field"><label>Ville</label><input className="input" required value={address.ville} onChange={set('ville')} /></div>
              <div className="field"><label>Code postal (facultatif)</label><input className="input" value={address.codePostal} onChange={set('codePostal')} /></div>
            </div>
          </section>

          <section className="block">
            <div className="block-title"><span>02</span><h2>Paiement</h2></div>
            <div className="methods">
              {METHODS.map(({ id, title, sub }) => (
                <React.Fragment key={id}>
                  <button type="button" className={`method${method === id ? ' active' : ''}`} onClick={() => setMethod(id)}>
                    <span className="radio" />
                    <span><strong>{title}</strong><small>{sub}</small></span>
                  </button>
                  {method === id && id === 'orange_money' && (
                    <div className="method-panel">
                      <p className="notice" style={{ marginBottom: 16 }}>
                        Envoyez <strong>{formatPrice(grandTotal)}</strong> au <strong>{SHOP.phone}</strong>, puis indiquez le numéro utilisé pour le transfert.
                      </p>
                      <input className="input" required type="tel" placeholder="Votre numéro Orange Money" value={omPhone} onChange={(e) => setOmPhone(e.target.value)} />
                    </div>
                  )}
                  {method === id && id === 'cash' && (
                    <div className="method-panel">
                      <p className="notice">Vous réglez en espèces au livreur lors de la réception. Merci de préparer l'appoint si possible.</p>
                    </div>
                  )}
                  {method === id && id === 'stripe' && (
                    <div className="method-panel">
                      <div className="card-element"><CardElement options={cardStyle(theme === 'dark')} /></div>
                    </div>
                  )}
                </React.Fragment>
              ))}
            </div>
          </section>
        </div>

        <aside className="summary">
          <h3>Votre commande</h3>
          {items.map((i) => (
            <div className="sum-item" key={`${i.productId}-${i.size}`}>
              <div className="line-media"><ProductImage src={i.image} alt={i.name} /></div>
              <div>
                <div style={{ color: 'var(--ink)' }}>{i.name}</div>
                <div className="muted" style={{ fontSize: 13 }}>{i.size} ml, quantité {i.quantity}</div>
              </div>
              <span>{formatPrice(i.price * i.quantity)}</span>
            </div>
          ))}
          <div style={{ marginTop: 16 }}>
            <div className="sum-row"><span>Sous-total</span><span>{formatPrice(total)}</span></div>
            <div className="sum-row"><span>Livraison</span><span>{shippingCost === 0 ? 'Offerte' : formatPrice(shippingCost)}</span></div>
          </div>
          <div className="sum-total"><span>Total</span><strong>{formatPrice(grandTotal)}</strong></div>
          <button type="submit" className="btn btn-dark btn-block" disabled={loading}>{loading ? 'Traitement en cours' : label}</button>
          <p className="sum-note">Vos informations restent confidentielles.</p>
        </aside>
      </form>
    </div>
  );
}

export default function CheckoutPage() {
  if (!stripePromise) return <CheckoutInner stripe={null} elements={null} />;
  return (
    <Elements stripe={stripePromise}>
      <CheckoutForm />
    </Elements>
  );
}
