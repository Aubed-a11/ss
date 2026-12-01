import React from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Logo } from '../components/ui';
import { SHOP, formatPrice } from '../config';

export default function OrangeMoneyConfirmPage() {
  const [params] = useSearchParams();
  const amount = params.get('amount');
  const ref = params.get('ref') || (params.get('orderId') || '').slice(-8).toUpperCase();

  return (
    <div className="container page">
      <div className="narrow" style={{ textAlign: 'center' }}>
        <Logo variant="mark" className="success-mark" alt="" />
        <h1 className="display h2">Commande <em>enregistrée</em></h1>
        <p className="lead" style={{ margin: '18px auto 48px' }}>
          Il ne reste qu'à effectuer le transfert. Votre commande sera confirmée dès réception du paiement.
        </p>

        <div className="panel" style={{ textAlign: 'left' }}>
          <p className="small-caps muted">Numéro Orange Money marchand</p>
          <p className="om-number">{SHOP.phone}</p>
          {amount && <p style={{ color: 'var(--ink)' }}>Montant à envoyer : {formatPrice(amount)}</p>}
          {ref && <p className="muted" style={{ fontSize: 14 }}>Référence : {ref}</p>}

          <ol className="numbered">
            <li>Ouvrez l'application Orange Money ou composez le #144#.</li>
            <li>Envoyez {amount ? formatPrice(amount) : 'le montant total'} au numéro ci-dessus.</li>
            <li>Indiquez la référence {ref || 'de votre commande'} en motif si possible.</li>
            <li>Nous confirmons votre commande sous 24 h et vous appelons pour la livraison.</li>
          </ol>
        </div>

        <div style={{ display: 'flex', gap: 12, justifyContent: 'center', marginTop: 40, flexWrap: 'wrap' }}>
          <Link to="/mes-commandes" className="btn btn-dark">Mes commandes</Link>
          <Link to="/catalogue" className="btn btn-outline">Continuer mes achats</Link>
        </div>
      </div>
    </div>
  );
}
