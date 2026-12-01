import React from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useCart } from '../context/CartContext';
import { ProductImage } from './ui';
import { formatPrice, minPrice } from '../config';

export default function ProductCard({ product }) {
  const { addItem } = useCart();
  const variants = product.variants || [];
  const first = variants.find((v) => v.stock > 0) || variants[0];
  const many = variants.length > 1;
  const soldOut = variants.length > 0 && variants.every((v) => v.stock <= 0);

  const add = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!first || soldOut) return;
    addItem(product, first.size);
    toast.success(`${product.name}, ${first.size} ml, ajouté au panier`);
  };

  return (
    <Link to={`/produit/${product._id}`} className="pcard">
      <div className="pcard-media">
        <ProductImage src={product.images?.[0]} alt={product.name} />
        {soldOut ? <span className="pcard-tag out">Épuisé</span> : product.badge && <span className="pcard-tag">{product.badge}</span>}
        {!soldOut && first && <button className="pcard-add" onClick={add}>Ajouter, {first.size} ml</button>}
      </div>
      <div className="pcard-body">
        <div>
          <span className="pcard-famille">{product.famille}</span>
          <h3 className="pcard-name">{product.name}</h3>
        </div>
        <p className="pcard-price">
          {many && <small>À partir de</small>}
          {formatPrice(many ? minPrice(product) : first?.price)}
        </p>
      </div>
      {!soldOut && first && <button className="pcard-mobile-add" onClick={add}>Ajouter au panier</button>}
    </Link>
  );
}

export function CardSkeleton() {
  return (
    <div className="pcard">
      <div className="pcard-media skeleton" />
      <div className="skeleton" style={{ height: 12, width: '40%', marginTop: 18 }} />
      <div className="skeleton" style={{ height: 22, width: '75%', marginTop: 10 }} />
    </div>
  );
}
