import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Minus, Plus } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import { useCart } from '../context/CartContext';
import ProductCard from '../components/ProductCard';
import { Crumbs, Empty, Loader, ProductImage } from '../components/ui';
import { SHOP, formatPrice } from '../config';

export default function ProductPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addItem } = useCart();
  const [product, setProduct] = useState(null);
  const [error, setError] = useState(false);
  const [size, setSize] = useState(null);
  const [img, setImg] = useState(0);
  const [qty, setQty] = useState(1);
  const [related, setRelated] = useState([]);

  useEffect(() => {
    setProduct(null); setError(false); setImg(0); setQty(1);
    api.get(`/api/products/${id}`)
      .then((r) => {
        const p = r.data;
        setProduct(p);
        const v = (p.variants || []).find((x) => x.stock > 0) || p.variants?.[0];
        setSize(v?.size ?? null);
        return api.get('/api/products', { params: { famille: p.famille, limit: 5 } });
      })
      .then((r) => r && setRelated((r.data.products || []).filter((x) => x._id !== id).slice(0, 4)))
      .catch(() => setError(true));
  }, [id]);

  if (error) {
    return (
      <div className="container page">
        <Empty title="Ce parfum est introuvable" text="Il a peut-être quitté la collection.">
          <Link to="/catalogue" className="btn btn-dark">Retour à la collection</Link>
        </Empty>
      </div>
    );
  }
  if (!product) return <Loader />;

  const variant = product.variants?.find((v) => v.size === size);
  const stock = variant?.stock ?? 0;
  const images = product.images?.length ? product.images : [null];
  const notes = [['Tête', product.notes?.tete], ['Cœur', product.notes?.coeur], ['Fond', product.notes?.fond]].filter(([, n]) => n?.length);

  const add = (goToCart) => {
    if (!variant || stock <= 0) return;
    addItem(product, variant.size, Math.min(qty, stock));
    toast.success(`${product.name} ajouté au panier`);
    if (goToCart) navigate('/panier');
  };

  return (
    <>
      <div className="container" style={{ paddingTop: 40, paddingBottom: 96 }}>
        <Crumbs items={[{ to: '/', label: 'Accueil' }, { to: `/catalogue?famille=${encodeURIComponent(product.famille)}`, label: product.famille }, { label: product.name }]} />

        <div className="product">
          <div className={`gallery${images.length < 2 ? ' single' : ''}`}>
            {images.length > 1 && (
              <div className="gallery-thumbs">
                {images.map((src, i) => (
                  <button key={i} className={i === img ? 'active' : ''} onClick={() => setImg(i)} aria-label={`Image ${i + 1}`}>
                    <ProductImage src={src} alt="" />
                  </button>
                ))}
              </div>
            )}
            <div className="gallery-main"><ProductImage src={images[img]} alt={product.name} /></div>
          </div>

          <div className="pinfo">
            <p className="pinfo-famille">{product.famille}{product.badge ? `, ${product.badge}` : ''}</p>
            <h1>{product.name}</h1>
            {product.shortDescription && <p className="short">{product.shortDescription}</p>}
            <p className="pprice">{formatPrice(variant?.price)}</p>

            {product.variants?.length > 0 && (
              <>
                <div className="opt-label"><span>Contenance</span>{variant && <span>{variant.size} ml</span>}</div>
                <div className="sizes">
                  {product.variants.map((v) => (
                    <button key={v.size} className={`size${v.size === size ? ' active' : ''}`} disabled={v.stock <= 0}
                      onClick={() => { setSize(v.size); setQty(1); }}>
                      {v.size} ml
                    </button>
                  ))}
                </div>
              </>
            )}

            <div className="buy-row">
              <div className="qty">
                <button onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="Diminuer"><Minus /></button>
                <span>{qty}</span>
                <button onClick={() => setQty((q) => Math.min(stock || 1, q + 1))} aria-label="Augmenter"><Plus /></button>
              </div>
              <button className="btn btn-dark" style={{ flex: 1 }} disabled={stock <= 0} onClick={() => add(false)}>
                {stock > 0 ? 'Ajouter au panier' : 'Épuisé'}
              </button>
            </div>
            {stock > 0 && (
              <button className="btn btn-outline btn-block" style={{ marginTop: 12 }} onClick={() => add(true)}>Commander maintenant</button>
            )}
            {stock > 0 && stock < 5 && <p className="stock-note low">Plus que {stock} en stock dans ce format.</p>}

            <div className="assurances">
              <div className="assurance"><strong>Authentique.</strong> Flacon d'origine, scellé.</div>
              <div className="assurance"><strong>Livraison.</strong> Partout au Sénégal sous 24 à 48 h.</div>
              <a className="assurance" href={SHOP.whatsapp} target="_blank" rel="noreferrer"><strong>Une question ?</strong> Écrivez-nous sur WhatsApp.</a>
            </div>

            {notes.length > 0 && (
              <div className="pyramid">
                <h3>Pyramide olfactive</h3>
                {notes.map(([label, list]) => (
                  <div className="note-row" key={label}><span>{label}</span><span>{list.join(', ')}</span></div>
                ))}
              </div>
            )}

            {product.description && (
              <div className="pdesc">
                <h3>Le parfum</h3>
                <p>{product.description}</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {stock > 0 && (
        <div className="mobile-buy">
          <span>{formatPrice(variant?.price)}</span>
          <button className="btn btn-dark" onClick={() => add(false)}>Ajouter au panier</button>
        </div>
      )}

      {related.length > 0 && (
        <section className="section" style={{ background: 'var(--bg-soft)' }}>
          <div className="container">
            <div className="section-head">
              <h2 className="display h2">Dans la même <em>famille</em></h2>
            </div>
            <div className="grid-products">{related.map((p) => <ProductCard key={p._id} product={p} />)}</div>
          </div>
        </section>
      )}
    </>
  );
}
