const express = require('express');
const { orders, products } = require('../db');
const { protect, adminOnly } = require('../middleware/auth');
const router = express.Router();

// Frais de livraison en FCFA (à ajuster dans le .env)
const FREE_FROM = Number(process.env.SHIPPING_FREE_FROM || 1000);
const SHIPPING = Number(process.env.SHIPPING_COST || 50);

// POST /api/orders
router.post('/', protect, (req, res) => {
  try {
    const { items, shippingAddress } = req.body;
    if (!Array.isArray(items) || !items.length) return res.status(400).json({ message: 'Panier vide' });

    let subtotal = 0;
    const enriched = [];
    for (const item of items) {
      const product = products.findById(item.productId);
      if (!product || !product.isActive) return res.status(404).json({ message: 'Un produit du panier est introuvable' });
      const variant = product.variants.find((v) => v.size === Number(item.size));
      if (!variant) return res.status(400).json({ message: `Format ${item.size} ml non disponible` });
      const qty = Math.max(1, Number(item.quantity) || 1);
      if (variant.stock < qty) return res.status(400).json({ message: `Stock insuffisant pour ${product.name}` });
      subtotal += variant.price * qty;
      enriched.push({ product: product._id, name: product.name, size: variant.size, quantity: qty, price: variant.price });
    }

    const shippingCost = subtotal >= FREE_FROM ? 0 : SHIPPING;
    const order = orders.create({ userId: req.user._id, items: enriched, shippingAddress, subtotal, shippingCost, total: subtotal + shippingCost });
    res.status(201).json(order);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// GET /api/orders/track?orderNumber=&email=
router.get('/track', (req, res) => {
  const { orderNumber, email } = req.query;
  if (!orderNumber || !email) return res.status(400).json({ message: 'Numéro de commande et email requis' });
  const order = orders.findByNumber(String(orderNumber).trim().toUpperCase(), { withUser: true });
  if (!order || order.user?.email?.toLowerCase() !== String(email).trim().toLowerCase()) {
    return res.status(404).json({ message: 'Commande introuvable ou email incorrect' });
  }
  delete order.paymentInfo.stripePaymentIntentId;
  res.json(order);
});

// GET /api/orders/my
router.get('/my', protect, (req, res) => res.json(orders.forUser(req.user._id)));

// GET /api/orders/:id
router.get('/:id', protect, (req, res) => {
  const order = orders.findById(req.params.id, { withUser: true, withProducts: true });
  if (!order) return res.status(404).json({ message: 'Commande introuvable' });
  if (order.user?._id !== req.user._id && req.user.role !== 'admin') return res.status(403).json({ message: 'Accès non autorisé' });
  res.json(order);
});

// PUT /api/orders/:id/status (admin)
router.put('/:id/status', protect, adminOnly, (req, res) => {
  try {
    const { status, trackingNumber } = req.body;
    const order = orders.update(req.params.id, { status, trackingNumber });
    if (!order) return res.status(404).json({ message: 'Commande introuvable' });
    res.json(order);
  } catch (err) { res.status(400).json({ message: err.message }); }
});

module.exports = router;
