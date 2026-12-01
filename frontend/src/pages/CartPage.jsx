import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Minus, Plus } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { Empty, ProductImage } from '../components/ui';
import { formatPrice } from '../config';

export default function CartPage() {
  const { items, removeItem, updateQuantity, total, shippingCost, itemCount } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();

  if (items.length === 0) {
    return (
      <div className="container page">
        <Empty title="Votre panier est vide" text="Laissez-vous guider par la collection.">
          <Link to="/catalogue" className="btn btn-dark">Découvrir les parfums</Link>
        </Empty>
      </div>
    );
  }

  const checkout = () => navigate(user ? '/checkout' : '/login?next=/checkout');

  return (
    <div className="container">
      <div className="page-head">
        <h1 className="display h1">Votre <em>panier</em></h1>
        <p className="lead" style={{ marginTop: 14 }}>{itemCount} {itemCount > 1 ? 'articles' : 'article'}</p>
      </div>

      <div className="two-col" style={{ paddingBottom: 120 }}>
        <div>
          {items.map((i) => (
            <div className="line-item" key={`${i.productId}-${i.size}`}>
              <Link to={`/produit/${i.productId}`} className="line-media"><ProductImage src={i.image} alt={i.name} /></Link>
              <div>
                <Link to={`/produit/${i.productId}`} className="line-name">{i.name}</Link>
                <p className="line-meta">{i.size} ml, {formatPrice(i.price)} l'unité</p>
                <div className="qty sm">
                  <button onClick={() => updateQuantity(i.productId, i.size, i.quantity - 1)} aria-label="Diminuer"><Minus /></button>
                  <span>{i.quantity}</span>
                  <button onClick={() => updateQuantity(i.productId, i.size, i.quantity + 1)} aria-label="Augmenter"><Plus /></button>
                </div>
              </div>
              <div className="line-right">
                <span className="line-total">{formatPrice(i.price * i.quantity)}</span>
                <button className="text-btn danger" onClick={() => removeItem(i.productId, i.size)}>Retirer</button>
              </div>
            </div>
          ))}
          <div style={{ marginTop: 32 }}><Link to="/catalogue" className="pill-link">Continuer mes achats</Link></div>
        </div>

        <aside className="summary">
          <h3>Récapitulatif</h3>
          <div className="sum-row"><span>Sous-total</span><span>{formatPrice(total)}</span></div>
          <div className="sum-row"><span>Livraison</span><span>{shippingCost === 0 ? 'Offerte' : formatPrice(shippingCost)}</span></div>
          <div className="sum-total"><span>Total</span><strong>{formatPrice(total + shippingCost)}</strong></div>
          <button className="btn btn-dark btn-block" onClick={checkout}>Passer commande</button>
          <p className="sum-note">Orange Money, carte bancaire ou paiement à la livraison</p>
        </aside>
      </div>
    </div>
  );
}
