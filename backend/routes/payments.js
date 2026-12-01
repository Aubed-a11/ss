const express = require('express');
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY || 'sk_test_absent');
const { orders } = require('../db');
const { protect } = require('../middleware/auth');
const router = express.Router();

// POST /api/payments/create-intent - Créer un PaymentIntent Stripe
router.post('/create-intent', protect, async (req, res) => {
  try {
    const { orderId } = req.body;
    const order = orders.findById(orderId);
    if (!order || order.user !== req.user._id) return res.status(404).json({ message: 'Commande introuvable' });
    const currency = process.env.STRIPE_CURRENCY || 'xof';
    const amount = order.total;

    const paymentIntent = await stripe.paymentIntents.create({
      amount: currency === 'xof' ? Math.round(amount) : Math.round(amount * 100), // le FCFA n'a pas de centimes
      currency,
      metadata: { orderId: orderId?.toString(), userId: req.user._id.toString() },
      automatic_payment_methods: { enabled: true }
    });

    res.json({ clientSecret: paymentIntent.client_secret });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/payments/webhook - Webhook Stripe
router.post('/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
  const sig = req.headers['stripe-signature'];
  let event;

  try {
    event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET);
  } catch (err) {
    return res.status(400).json({ message: `Webhook Error: ${err.message}` });
  }

  if (event.type === 'payment_intent.succeeded') {
    const paymentIntent = event.data.object;
    const orderId = paymentIntent.metadata.orderId;

    if (orderId) {
      orders.update(orderId, {
        status: 'confirmed',
        payment: { status: 'paid', paidAt: new Date().toISOString(), stripePaymentIntentId: paymentIntent.id, method: 'card' },
      });
    }
  }

  res.json({ received: true });
});

// POST /api/payments/orange-money - Initier un paiement Orange Money
router.post('/orange-money', protect, async (req, res) => {
  try {
    const { orderId, amount, phone } = req.body;

    if (!orderId || !amount || !phone) {
      return res.status(400).json({ message: 'orderId, amount et phone sont requis' });
    }

    const order = orders.update(orderId, { payment: { method: 'orange_money', status: 'pending', omPhone: phone } }, req.user._id);

    if (!order) return res.status(404).json({ message: 'Commande introuvable' });

    const merchantNumber = process.env.ORANGE_MONEY_NUMBER || '+221773769621';

    res.json({
      success: true,
      orderId: order._id,
      orderNumber: order.orderNumber,
      amount,
      merchantNumber,
      message: `Envoyez ${amount} FCFA au ${merchantNumber} via Orange Money`
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/payments/cash-delivery - Paiement à la livraison
router.post('/cash-delivery', protect, async (req, res) => {
  try {
    const { orderId } = req.body;
    if (!orderId) return res.status(400).json({ message: 'orderId requis' });

    const order = orders.update(orderId, { status: 'confirmed', payment: { method: 'cash_on_delivery', status: 'pending' } }, req.user._id);
    if (!order) return res.status(404).json({ message: 'Commande introuvable' });

    res.json({ success: true, orderId: order._id, orderNumber: order.orderNumber });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/payments/history - Historique paiements de l'utilisateur
router.get('/history', protect, async (req, res) => {
  try {
    const list = orders.forUser(req.user._id).filter((o) => o.paymentInfo?.status === 'paid')
      .map((o) => ({ _id: o._id, orderNumber: o.orderNumber, total: o.total, status: o.status, paymentInfo: { paidAt: o.paymentInfo.paidAt } }));
    res.json(list);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
