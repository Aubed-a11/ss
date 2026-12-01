import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import ProductCard, { CardSkeleton } from '../components/ProductCard';
import { Logo, Reveal } from '../components/ui';
import { FAMILLES, FAMILLE_TEXT, SHOP, assetUrl } from '../config';

function Heading({ title, accent, text, center, action }) {
  return (
    <Reveal className={`shead${center ? ' center' : ''}`}>
      <div>
        <h2>{title} {accent && <em>{accent}</em>}</h2>
        {text && <p style={center ? { margin: '14px auto 0' } : undefined}>{text}</p>}
      </div>
      {action}
    </Reveal>
  );
}

export default function LandingPage() {
  const [all, setAll] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/api/products', { params: { limit: 60 } })
      .then((r) => setAll(r.data.products || []))
      .catch(() => setAll([]))
      .finally(() => setLoading(false));
  }, []);

  const featured = useMemo(() => {
    const f = all.filter((p) => p.isFeatured);
    return (f.length >= 4 ? f : all).slice(0, 8);
  }, [all]);
  const latest = useMemo(() => all.filter((p) => !featured.includes(p)).slice(0, 4), [all, featured]);

  const familleImages = useMemo(() => {
    const map = {};
    all.forEach((p) => { if (!map[p.famille] && p.images?.[0]) map[p.famille] = p.images[0]; });
    return map;
  }, [all]);
  const withImage = FAMILLES.filter((f) => familleImages[f]);
  const tiles = (withImage.length >= 3 ? withImage : FAMILLES).slice(0, 5);
  const editorialImage = assetUrl(featured[1]?.images?.[0] || featured[0]?.images?.[0]);

  return (
    <>
      {/* Héro */}
      <section className="hero">
        <div className="container">
          <Reveal>
            <h1>Le parfum<br />qui vous <em>ressemble.</em></h1>
            <p>Des eaux de parfum authentiques, choisies pour leur tenue et leur caractère, livrées chez vous partout au Sénégal.</p>
            <div className="hero-actions">
              <Link to="/catalogue" className="btn btn-dark">Découvrir la boutique</Link>
              <a href={SHOP.whatsapp} target="_blank" rel="noreferrer" className="btn btn-outline">Demander un conseil</a>
            </div>
            <div className="hero-facts">
              <div><strong>100 %</strong><span>Authentique</span></div>
              <div><strong>24 à 48 h</strong><span>Livraison</span></div>
              <div><strong>Dakar</strong><span>Notre maison</span></div>
            </div>
          </Reveal>
          <Reveal className="hero-visual" delay={150}>
            <div className="hero-frame"><img src="/parfum-hero.jpeg" alt="Eau de parfum posée parmi les roses" /></div>
          </Reveal>
        </div>
      </section>

      {/* Familles */}
      <section className="section-tight">
        <div className="container">
          <Reveal className="chips">
            {FAMILLES.map((f) => (
              <Link key={f} to={`/catalogue?famille=${encodeURIComponent(f)}`} className="chip">{f}</Link>
            ))}
          </Reveal>
        </div>
      </section>

      {/* Sélection */}
      <section className="section" style={{ paddingTop: 24 }}>
        <div className="container">
          <Heading title="Nos parfums" accent="préférés" text="Les flacons les plus demandés, ceux que l'on offre et que l'on garde pour soi."
            action={<Link to="/catalogue" className="pill-link">Voir toute la boutique</Link>} />
          <div className="grid-products">
            {loading
              ? Array.from({ length: 8 }).map((_, i) => <CardSkeleton key={i} />)
              : featured.map((p, i) => <Reveal key={p._id} delay={(i % 4) * 80}><ProductCard product={p} /></Reveal>)}
          </div>
        </div>
      </section>

      {/* La maison */}
      <section className="section" style={{ background: 'var(--bg-soft)' }}>
        <div className="container editorial">
          <Reveal className="editorial-media">
            <img src={editorialImage || '/parfum-hero.jpeg'} alt="" />
          </Reveal>
          <Reveal className="editorial-copy" delay={120}>
            <Logo className="editorial-logo" alt="" />
            <h2 className="display h2" style={{ marginTop: 28 }}>Un parfum<br /><em>se choisit lentement.</em></h2>
            <p>Chaque référence est sentie, portée et comparée avant d'entrer dans la collection. Nous ne gardons que les fragrances qui tiennent leur promesse, du premier souffle jusqu'aux notes de fond.</p>
            <div className="facts">
              <div><strong>7</strong><span>familles olfactives</span></div>
              <div><strong>3</strong><span>moyens de paiement</span></div>
              <div><strong>1</strong><span>conseil sur mesure</span></div>
            </div>
            <Link to="/catalogue" className="btn btn-dark">Explorer les fragrances</Link>
          </Reveal>
        </div>
      </section>

      {/* Familles en tuiles */}
      <section className="section">
        <div className="container">
          <Heading center title="Explorez par" accent="famille" text="Chaque famille olfactive raconte une humeur. Trouvez la vôtre." />
          <div className="ftiles">
            {tiles.map((f) => (
              <Link key={f} to={`/catalogue?famille=${encodeURIComponent(f)}`} className="ftile">
                {familleImages[f] && <img src={assetUrl(familleImages[f])} alt="" loading="lazy" />}
                <div className="ftile-copy">
                  <h3>{f}</h3>
                  <p>{FAMILLE_TEXT[f]}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Nouveautés */}
      {latest.length >= 4 && (
        <section className="section" style={{ paddingTop: 0 }}>
          <div className="container">
            <Heading title="Dernières" accent="arrivées" text="Les nouvelles fragrances entrées dans la collection."
              action={<Link to="/catalogue" className="pill-link">Toute la boutique</Link>} />
            <div className="grid-products">
              {latest.map((p, i) => <Reveal key={p._id} delay={i * 80}><ProductCard product={p} /></Reveal>)}
            </div>
          </div>
        </section>
      )}

      {/* Engagements */}
      <section className="section" style={{ paddingTop: 0 }}>
        <div className="container">
          <Heading center title="L'exigence," accent="à chaque étape" />
          <div className="pillars">
            {[
              ['Authenticité', 'Des flacons d\'origine, scellés, issus de fournisseurs que nous connaissons personnellement.'],
              ['Livraison soignée', 'Un emballage protégé et une remise en main propre sous 24 à 48 h, partout au Sénégal.'],
              ['Paiement libre', 'Orange Money, carte bancaire ou espèces à la livraison, selon votre préférence.'],
            ].map(([t, d], i) => (
              <Reveal key={t} className="pillar" delay={i * 90}>
                <span className="pillar-num">{String(i + 1).padStart(2, '0')}</span>
                <h4>{t}</h4>
                <p>{d}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Conseil */}
      <section className="container">
        <Reveal className="deep-band">
          <div>
            <Logo light className="deep-band-logo" alt="" />
            <h2>Un conseil <em>personnalisé,</em> offert.</h2>
            <p>Dites-nous ce que vous aimez porter, ou à qui vous souhaitez offrir un parfum. Nous vous orientons vers la fragrance juste.</p>
          </div>
          <div className="actions">
            <a href={SHOP.whatsapp} target="_blank" rel="noreferrer" className="btn btn-white">Écrire sur WhatsApp</a>
            <a href={`tel:${SHOP.phoneRaw}`} className="btn btn-outline-light">{SHOP.phone}</a>
          </div>
        </Reveal>
      </section>
    </>
  );
}
