import React from 'react';
import { Link } from 'react-router-dom';
import { Logo, ThemeSwitch } from './ui';
import { FAMILLES, SHOP } from '../config';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <Logo light className="footer-logo" />
            <p className="footer-about">
              Maison de parfums installée à Dakar. Nous sélectionnons des eaux de parfum authentiques et les livrons partout au Sénégal.
            </p>
          </div>
          <div>
            <h5>Familles</h5>
            <ul>
              {FAMILLES.slice(0, 5).map((f) => (
                <li key={f}><Link to={`/catalogue?famille=${encodeURIComponent(f)}`}>{f}</Link></li>
              ))}
            </ul>
          </div>
          <div>
            <h5>Boutique</h5>
            <ul>
              <li><Link to="/catalogue">Toute la collection</Link></li>
              <li><Link to="/suivi-commandes">Suivre une commande</Link></li>
              <li><Link to="/mes-commandes">Mon compte</Link></li>
              <li><Link to="/panier">Panier</Link></li>
            </ul>
          </div>
          <div>
            <h5>Nous joindre</h5>
            <div className="footer-contact">
              <a href={`tel:${SHOP.phoneRaw}`}>{SHOP.phone}</a>
              <a href={SHOP.whatsapp} target="_blank" rel="noreferrer">WhatsApp</a>
              <span>{SHOP.city}</span>
              <span>{SHOP.hours}</span>
            </div>
          </div>
        </div>
        <div className="footer-bottom">
          <span>{new Date().getFullYear()} SS Parfumerie. Tous droits réservés.</span>
          <ThemeSwitch />
        </div>
      </div>
    </footer>
  );
}
