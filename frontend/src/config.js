// En production, le front et l'API sont servis par le meme domaine (Nginx envoie /api et /uploads vers le port 5002).
// En local, laisser vide : le "proxy" du package.json redirige vers https://ssparfurmerie.com.
export const API_URL = process.env.REACT_APP_API_URL || '';

export const SHOP = {
  name: 'SS Parfumerie',
  phone: '+221 77 376 96 21',
  phoneRaw: '+221773769621',
  whatsapp: 'https://wa.me/221773769621',
  city: 'Dakar, Sénégal',
  hours: 'Du lundi au samedi, 9h à 20h',
};

export const FAMILLES = ['Oriental', 'Floral', 'Boisé', 'Ambré', 'Frais', 'Épicé', 'Musqué', 'Soins', 'Maison'];

export const FAMILLE_TEXT = {
  Oriental: 'Résines, épices douces et bois précieux.',
  Floral: 'Rose, jasmin et fleurs blanches.',
  Boisé: 'Cèdre, santal et vétiver.',
  Ambré: 'Ambre chaud, vanille et benjoin.',
  Frais: 'Agrumes, notes marines et aromatiques.',
  Épicé: 'Poivre, cardamome et safran.',
  Musqué: 'Muscs blancs, peau et douceur.',
  Soins: 'Brumes, sérums, huiles et soins parfumés.',
  Maison: 'Diffuseurs, eaux de linge et parfums d\'ambiance.',
};

export const ORDER_STATUS = {
  pending: 'En attente',
  confirmed: 'Confirmée',
  processing: 'En préparation',
  shipped: 'Expédiée',
  delivered: 'Livrée',
  cancelled: 'Annulée',
};

export const ORDER_STEPS = ['pending', 'confirmed', 'processing', 'shipped', 'delivered'];

export const PAYMENT_METHOD = {
  card: 'Carte bancaire',
  orange_money: 'Orange Money',
  cash_on_delivery: 'Paiement à la livraison',
  paydunya: 'PayDunya',
};

export const PAYMENT_STATUS = {
  pending: 'En attente',
  paid: 'Payé',
  failed: 'Échoué',
  refunded: 'Remboursé',
};

export const formatPrice = (n) => `${Math.round(Number(n) || 0).toLocaleString('fr-FR')} FCFA`;

export const formatDate = (d) =>
  new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });

export const assetUrl = (src) => {
  if (!src) return null;
  if (src.startsWith('http')) return src;
  return API_URL + src;
};

export const minPrice = (p) => {
  const prices = (p?.variants || []).map((v) => v.price).filter((x) => x > 0);
  return prices.length ? Math.min(...prices) : 0;
};

// Back-office sur un sous-domaine : admin.ssparfurmerie.com
export const ADMIN_URL = process.env.REACT_APP_ADMIN_URL || 'https://admin.ssparfurmerie.com';
export const SHOP_URL = process.env.REACT_APP_SHOP_URL || 'https://ssparfurmerie.com';
const host = typeof window !== 'undefined' ? window.location.hostname : '';
export const IS_ADMIN_HOST = host.startsWith('admin.');
// Sur le domaine public, le back-office n'est pas servi : on redirige vers le sous-domaine.
export const IS_PUBLIC_SHOP_HOST = ['ssparfurmerie.com', 'www.ssparfurmerie.com'].includes(host);
export const adminPath = (p = '') => (IS_ADMIN_HOST ? p || '/' : `/admin${p}`);
