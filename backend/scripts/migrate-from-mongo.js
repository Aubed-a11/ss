// Copie une seule fois toutes les données de l'ancienne base MongoDB vers la base intégrée.
// Les identifiants sont conservés : les liens et paniers existants restent valides.
// Usage : MONGODB_URI="mongodb+srv://..." node scripts/migrate-from-mongo.js
// Le paquet mongodb n'est utile que pour cette étape : npm install mongodb --no-save
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
// Certains VPS résolvent mal les adresses mongodb+srv : on passe par des DNS publics.
require('dns').setServers(['1.1.1.1', '8.8.8.8']);
const { db, users, products, orders } = require('../db');

(async () => {
  const uri = process.env.MONGODB_URI;
  if (!uri) { console.log('Ajoutez MONGODB_URI dans le .env ou en variable avant la commande.'); process.exit(1); }
  let MongoClient;
  try { ({ MongoClient } = require('mongodb')); } catch {
    console.log('Installez d\'abord le pilote : npm install mongodb --no-save'); process.exit(1);
  }
  const client = new MongoClient(uri);
  await client.connect();
  const mdb = client.db();
  const id = (v) => (v ? String(v) : v);
  const date = (v) => (v ? new Date(v).toISOString() : new Date().toISOString());

  const counts = { users: 0, products: 0, orders: 0 };

  for (const u of await mdb.collection('users').find().toArray()) {
    if (users.findById(id(u._id)) || users.findByEmail(u.email)) continue;
    await users.create({ id: id(u._id), name: u.name || u.email, email: u.email, password: u.password, role: u.role || 'client', createdAt: date(u.createdAt), hashed: true });
    counts.users++;
  }

  for (const p of await mdb.collection('products').find().toArray()) {
    if (products.findById(id(p._id))) continue;
    try {
      products.create({
        _id: id(p._id), name: p.name, description: p.description || '', shortDescription: p.shortDescription || null,
        famille: p.famille, badge: p.badge || null, notes: p.notes || {}, images: p.images || [],
        variants: (p.variants || []).map((v) => ({ size: v.size, price: v.price, stock: v.stock || 0, sku: v.sku })),
        isActive: p.isActive !== false, isFeatured: !!p.isFeatured, createdAt: date(p.createdAt),
      });
      counts.products++;
    } catch (e) { console.log(`Produit ignoré (${p.name}) : ${e.message}`); }
  }

  for (const o of await mdb.collection('orders').find().toArray()) {
    if (orders.findById(id(o._id)) || !users.findById(id(o.user))) continue;
    const pi = o.paymentInfo || {};
    orders.create({
      id: id(o._id), orderNumber: o.orderNumber, userId: id(o.user),
      items: (o.items || []).map((i) => ({ product: id(i.product), name: i.name, size: i.size, quantity: i.quantity, price: i.price })),
      shippingAddress: o.shippingAddress || {},
      paymentInfo: { ...pi, paidAt: pi.paidAt ? date(pi.paidAt) : undefined },
      subtotal: o.subtotal, shippingCost: o.shippingCost || 0, total: o.total, status: o.status || 'pending',
      trackingNumber: o.trackingNumber, notes: o.notes, createdAt: date(o.createdAt),
    });
    counts.orders++;
  }

  await client.close();
  console.log(`Migration terminée : ${counts.users} comptes, ${counts.products} produits, ${counts.orders} commandes.`);
})().catch((e) => {
  if (/querySrv ENOTFOUND/.test(e.message)) {
    console.error('Le cluster MongoDB est introuvable : il a été supprimé ou l\'adresse est fausse. Copiez la bonne adresse depuis Atlas (Connect, Drivers) ou démarrez avec une base vide.');
  } else if (/whitelist|not authorized|IP/i.test(e.message)) {
    console.error('Atlas refuse la connexion : autorisez l\'IP du VPS dans Network Access.');
  } else console.error('Échec de la migration :', e.message);
  process.exit(1);
});
