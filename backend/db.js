// Base de données intégrée (SQLite, fichier local). Aucun serveur à gérer.
// Le fichier est créé automatiquement au premier démarrage.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');

const DB_PATH = process.env.DB_PATH || path.join(__dirname, 'data', 'ssparfumerie.db');
fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });

const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'client',
  phone TEXT,
  address TEXT,
  createdAt TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT UNIQUE,
  description TEXT NOT NULL DEFAULT '',
  shortDescription TEXT,
  famille TEXT NOT NULL,
  notes TEXT NOT NULL DEFAULT '{}',
  variants TEXT NOT NULL DEFAULT '[]',
  images TEXT NOT NULL DEFAULT '[]',
  badge TEXT,
  isActive INTEGER NOT NULL DEFAULT 1,
  isFeatured INTEGER NOT NULL DEFAULT 0,
  createdAt TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  orderNumber TEXT UNIQUE,
  userId TEXT NOT NULL REFERENCES users(id),
  items TEXT NOT NULL,
  shippingAddress TEXT NOT NULL DEFAULT '{}',
  paymentInfo TEXT NOT NULL DEFAULT '{}',
  subtotal REAL NOT NULL,
  shippingCost REAL NOT NULL DEFAULT 0,
  total REAL NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  trackingNumber TEXT,
  notes TEXT,
  createdAt TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(userId);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_products_famille ON products(famille);
`);

const FAMILLES = ['Oriental', 'Floral', 'Boisé', 'Ambré', 'Frais', 'Épicé', 'Musqué', 'Soins', 'Maison'];
const BADGES = ['Bestseller', 'Nouveau', 'Exclusif', 'Édition limitée'];
const ORDER_STATUS = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'];

// Identifiant au format hexadécimal sur 24 caractères (compatible avec les anciens identifiants MongoDB).
const newId = () => crypto.randomBytes(12).toString('hex');
const now = () => new Date().toISOString();
const parse = (v, fallback) => { try { return v ? JSON.parse(v) : fallback; } catch { return fallback; } };

const slugify = (name) => name.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/* ---------------- Utilisateurs ---------------- */
const userOut = (r, withPassword = false) => {
  if (!r) return null;
  const u = { _id: r.id, id: r.id, name: r.name, email: r.email, role: r.role, phone: r.phone, address: parse(r.address, {}), createdAt: r.createdAt };
  if (withPassword) u.password = r.password;
  return u;
};

const users = {
  findById: (id) => userOut(db.prepare('SELECT * FROM users WHERE id = ?').get(id)),
  findByEmail: (email, withPassword = false) =>
    userOut(db.prepare('SELECT * FROM users WHERE email = ?').get(String(email || '').toLowerCase().trim()), withPassword),
  async create({ name, email, password, role = 'client', id, createdAt, hashed = false }) {
    if (!name || !email || !password) throw new Error('Nom, email et mot de passe requis');
    if (!hashed && password.length < 6) throw new Error('Le mot de passe doit contenir au moins 6 caractères');
    const hash = hashed ? password : await bcrypt.hash(password, 12);
    const row = { id: id || newId(), name: name.trim(), email: email.toLowerCase().trim(), password: hash, role, createdAt: createdAt || now() };
    db.prepare('INSERT INTO users (id, name, email, password, role, createdAt) VALUES (@id, @name, @email, @password, @role, @createdAt)').run(row);
    return users.findById(row.id);
  },
  comparePassword: (user, candidate) => bcrypt.compare(candidate, user.password),
  list: (role) => db.prepare('SELECT * FROM users WHERE role = ? ORDER BY createdAt DESC').all(role).map((r) => userOut(r)),
  count: (role, since) => since
    ? db.prepare('SELECT COUNT(*) c FROM users WHERE role = ? AND createdAt >= ?').get(role, since).c
    : db.prepare('SELECT COUNT(*) c FROM users WHERE role = ?').get(role).c,
  setRole: (email, role) => db.prepare('UPDATE users SET role = ? WHERE email = ?').run(role, email.toLowerCase().trim()).changes,
  setPassword: async (email, password) =>
    db.prepare('UPDATE users SET password = ? WHERE email = ?').run(await bcrypt.hash(password, 12), email.toLowerCase().trim()).changes,
};

/* ---------------- Produits ---------------- */
const productOut = (r) => r && ({
  _id: r.id, name: r.name, slug: r.slug, description: r.description, shortDescription: r.shortDescription,
  famille: r.famille, notes: parse(r.notes, { tete: [], coeur: [], fond: [] }), variants: parse(r.variants, []),
  images: parse(r.images, []), badge: r.badge || null, isActive: !!r.isActive, isFeatured: !!r.isFeatured, createdAt: r.createdAt,
});

const cleanProduct = (data) => {
  const out = {};
  if (data.name !== undefined) out.name = String(data.name).trim();
  if (data.description !== undefined) out.description = String(data.description);
  if (data.shortDescription !== undefined) out.shortDescription = data.shortDescription ? String(data.shortDescription) : null;
  if (data.famille !== undefined) {
    if (!FAMILLES.includes(data.famille)) throw new Error('Famille olfactive invalide');
    out.famille = data.famille;
  }
  if (data.badge !== undefined) {
    if (data.badge && !BADGES.includes(data.badge)) throw new Error('Mention invalide');
    out.badge = data.badge || null;
  }
  if (data.notes !== undefined) {
    const n = data.notes || {};
    out.notes = JSON.stringify({ tete: n.tete || [], coeur: n.coeur || [], fond: n.fond || [] });
  }
  if (data.variants !== undefined) {
    const v = (data.variants || []).map((x) => ({ size: Number(x.size), price: Number(x.price), stock: Number(x.stock || 0), ...(x.sku ? { sku: x.sku } : {}) }));
    if (v.some((x) => !x.size || Number.isNaN(x.price))) throw new Error('Chaque format doit avoir une contenance et un prix');
    out.variants = JSON.stringify(v);
  }
  if (data.images !== undefined) out.images = JSON.stringify(data.images || []);
  if (data.isActive !== undefined) out.isActive = data.isActive ? 1 : 0;
  if (data.isFeatured !== undefined) out.isFeatured = data.isFeatured ? 1 : 0;
  return out;
};

// Un produit visible sur la boutique doit avoir au moins un format avec un prix.
const checkPublishable = (active, variants) => {
  if (active && !(variants || []).some((v) => Number(v.price) > 0 && Number(v.size) > 0)) {
    throw new Error('Ajoutez au moins un format avec une contenance et un prix avant de publier ce produit');
  }
};

const uniqueSlug = (name, exceptId) => {
  const base = slugify(name) || 'parfum';
  let slug = base; let i = 2;
  while (db.prepare('SELECT id FROM products WHERE slug = ? AND id != ?').get(slug, exceptId || '')) slug = `${base}-${i++}`;
  return slug;
};

const products = {
  findById: (id) => productOut(db.prepare('SELECT * FROM products WHERE id = ?').get(id)),
  findByName: (name) => productOut(db.prepare('SELECT * FROM products WHERE name = ?').get(name)),
  list({ famille, featured, search, page = 1, limit = 12, includeInactive = false } = {}) {
    const where = []; const args = [];
    if (!includeInactive) where.push('isActive = 1');
    if (famille) { where.push('famille = ?'); args.push(famille); }
    if (featured) where.push('isFeatured = 1');
    if (search) { where.push('name LIKE ?'); args.push(`%${search}%`); }
    const w = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const lim = Math.min(Math.max(Number(limit) || 12, 1), 500);
    const off = (Math.max(Number(page) || 1, 1) - 1) * lim;
    const total = db.prepare(`SELECT COUNT(*) c FROM products ${w}`).get(...args).c;
    const rows = db.prepare(`SELECT * FROM products ${w} ORDER BY createdAt DESC LIMIT ? OFFSET ?`).all(...args, lim, off);
    return { products: rows.map(productOut), total, pages: Math.max(1, Math.ceil(total / lim)) };
  },
  create(data) {
    if (!data.name || !data.famille) throw new Error('Nom et famille requis');
    checkPublishable(data.isActive === undefined ? true : data.isActive, data.variants || []);
    const c = cleanProduct({ notes: {}, variants: [], images: [], isActive: true, isFeatured: false, description: '', ...data });
    const row = { id: data._id || newId(), slug: uniqueSlug(c.name), createdAt: data.createdAt || now(), shortDescription: null, badge: null, ...c };
    db.prepare(`INSERT INTO products (id, name, slug, description, shortDescription, famille, notes, variants, images, badge, isActive, isFeatured, createdAt)
      VALUES (@id, @name, @slug, @description, @shortDescription, @famille, @notes, @variants, @images, @badge, @isActive, @isFeatured, @createdAt)`).run(row);
    return products.findById(row.id);
  },
  update(id, data) {
    const current = products.findById(id);
    if (!current) return null;
    const willBeActive = data.isActive !== undefined ? !!data.isActive : current.isActive;
    checkPublishable(willBeActive, data.variants !== undefined ? data.variants : current.variants);
    const c = cleanProduct(data);
    if (c.name) c.slug = uniqueSlug(c.name, id);
    const keys = Object.keys(c);
    if (keys.length) db.prepare(`UPDATE products SET ${keys.map((k) => `${k} = @${k}`).join(', ')} WHERE id = @id`).run({ ...c, id });
    return products.findById(id);
  },
  lowStock: (threshold = 5) => products.list({ limit: 500 }).products.filter((p) => p.variants.some((v) => v.stock < threshold)),
  adjustStock(id, size, delta) {
    const p = products.findById(id);
    if (!p) return;
    const variants = p.variants.map((v) => (v.size === size ? { ...v, stock: Math.max(0, v.stock + delta) } : v));
    db.prepare('UPDATE products SET variants = ? WHERE id = ?').run(JSON.stringify(variants), id);
  },
};

/* ---------------- Commandes ---------------- */
const orderOut = (r, { withUser = false, withProducts = false } = {}) => {
  if (!r) return null;
  const o = {
    _id: r.id, orderNumber: r.orderNumber, user: r.userId, items: parse(r.items, []),
    shippingAddress: parse(r.shippingAddress, {}), paymentInfo: parse(r.paymentInfo, {}),
    subtotal: r.subtotal, shippingCost: r.shippingCost, total: r.total, status: r.status,
    trackingNumber: r.trackingNumber, notes: r.notes, createdAt: r.createdAt,
  };
  if (withUser) {
    const u = users.findById(r.userId);
    o.user = u ? { _id: u._id, name: u.name, email: u.email } : null;
  }
  if (withProducts) {
    o.items = o.items.map((it) => {
      const p = products.findById(it.product);
      return { ...it, product: p ? { _id: p._id, name: p.name, images: p.images } : it.product };
    });
  }
  return o;
};

const nextOrderNumber = () => {
  let n = db.prepare('SELECT COUNT(*) c FROM orders').get().c + 1001;
  while (db.prepare('SELECT 1 FROM orders WHERE orderNumber = ?').get(`ELX-${n}`)) n += 1;
  return `ELX-${n}`;
};

const orders = {
  findById: (id, opts) => orderOut(db.prepare('SELECT * FROM orders WHERE id = ?').get(id), opts),
  findByNumber: (num, opts) => orderOut(db.prepare('SELECT * FROM orders WHERE orderNumber = ?').get(num), opts),
  create({ userId, items, shippingAddress, subtotal, shippingCost, total, id, orderNumber, paymentInfo, status, trackingNumber, notes, createdAt }) {
    const row = {
      id: id || newId(), orderNumber: orderNumber || nextOrderNumber(), userId,
      items: JSON.stringify(items), shippingAddress: JSON.stringify(shippingAddress || {}),
      paymentInfo: JSON.stringify(paymentInfo || { method: 'card', status: 'pending' }),
      subtotal, shippingCost: shippingCost || 0, total, status: status || 'pending',
      trackingNumber: trackingNumber || null, notes: notes || null, createdAt: createdAt || now(),
    };
    db.prepare(`INSERT INTO orders (id, orderNumber, userId, items, shippingAddress, paymentInfo, subtotal, shippingCost, total, status, trackingNumber, notes, createdAt)
      VALUES (@id, @orderNumber, @userId, @items, @shippingAddress, @paymentInfo, @subtotal, @shippingCost, @total, @status, @trackingNumber, @notes, @createdAt)`).run(row);
    return orders.findById(row.id);
  },
  forUser: (userId) => db.prepare('SELECT * FROM orders WHERE userId = ? ORDER BY createdAt DESC').all(userId).map((r) => orderOut(r, { withProducts: true })),
  list({ status, page = 1, limit = 20 } = {}) {
    const w = status ? 'WHERE status = ?' : '';
    const args = status ? [status] : [];
    const lim = Math.min(Math.max(Number(limit) || 20, 1), 500);
    const off = (Math.max(Number(page) || 1, 1) - 1) * lim;
    const total = db.prepare(`SELECT COUNT(*) c FROM orders ${w}`).get(...args).c;
    const rows = db.prepare(`SELECT * FROM orders ${w} ORDER BY createdAt DESC LIMIT ? OFFSET ?`).all(...args, lim, off);
    return { orders: rows.map((r) => orderOut(r, { withUser: true })), total };
  },
  // Met à jour le statut et fusionne les informations de paiement.
  update(id, { status, trackingNumber, payment }, userId) {
    const row = db.prepare(`SELECT * FROM orders WHERE id = ?${userId ? ' AND userId = ?' : ''}`).get(...(userId ? [id, userId] : [id]));
    if (!row) return null;
    if (status && !ORDER_STATUS.includes(status)) throw new Error('Statut invalide');
    const paymentInfo = { ...parse(row.paymentInfo, {}), ...(payment || {}) };
    db.prepare('UPDATE orders SET status = ?, trackingNumber = ?, paymentInfo = ? WHERE id = ?')
      .run(status || row.status, trackingNumber !== undefined ? trackingNumber : row.trackingNumber, JSON.stringify(paymentInfo), id);
    return orders.findById(id);
  },
  all: () => db.prepare('SELECT * FROM orders').all().map((r) => orderOut(r)),
  count: (since) => since
    ? db.prepare('SELECT COUNT(*) c FROM orders WHERE createdAt >= ?').get(since).c
    : db.prepare('SELECT COUNT(*) c FROM orders').get().c,
};

module.exports = { db, users, products, orders, newId, FAMILLES, BADGES, ORDER_STATUS, DB_PATH };
