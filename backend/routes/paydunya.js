const express = require('express');
const { orders } = require('../db');
const { protect } = require('../middleware/auth');
const router  = express.Router();
const SITE = process.env.SITE_URL || 'https://ssparfurmerie.com';
const API = process.env.PUBLIC_API_URL || 'https://api.ssparfurmerie.com';

router.post('/initiate', protect, async (req, res) => {
  try {
    const { orderId, amount } = req.body;
    const order = orders.findById(orderId);
    if (!order) return res.status(404).json({ message: 'Commande introuvable' });

    const masterKey  = process.env.PAYDUNYA_MASTER_KEY;
    const privateKey = process.env.PAYDUNYA_PRIVATE_KEY;
    const publicKey  = process.env.PAYDUNYA_PUBLIC_KEY;
    const token      = process.env.PAYDUNYA_TOKEN;

    if (!masterKey || masterKey === 'VOTRE_MASTER_KEY') {
      return res.status(400).json({ message: 'PayDunya non configuré. Ajoutez vos clés dans .env' });
    }

    const paydunya = require('paydunya');
    const setup = new paydunya.Setup({ masterKey, privateKey, publicKey, token, mode: process.env.PAYDUNYA_MODE || 'test' });
    const store = new paydunya.Store({ name: 'SS Parfumerie', tagline: 'Parfums authentiques', phoneNumber: '221784630707', postalAddress: 'Dakar, Sénégal', websiteURL: SITE, logoURL: `${SITE}/brand/logo-ss-violet.png` });

    const invoice = new paydunya.CheckoutInvoice(setup, store);
    invoice.totalAmount = Math.round(amount);
    invoice.description = `Commande ${order.orderNumber}, SS Parfumerie`;
    invoice.addCallbackUrl(`${API}/api/paydunya/notify`);
    invoice.addReturnUrl(`${SITE}/mes-commandes`);
    invoice.addCancelUrl(`${SITE}/panier`);
    invoice.addCustomData('orderId', orderId.toString());
    order.items.forEach(item => invoice.addItem(item.name, item.quantity, item.price, item.price * item.quantity));

    const created = await invoice.create();
    if (created) {
      orders.update(orderId, { payment: { stripePaymentIntentId: invoice.token, method: 'paydunya' } });
      res.json({ paymentUrl: invoice.url, token: invoice.token });
    } else {
      res.status(400).json({ message: 'Erreur création paiement PayDunya' });
    }
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/notify', async (req, res) => {
  try {
    const { data } = req.body;
    if (!data?.bill?.custom_data?.orderId) return res.status(400).json({ message: 'Données manquantes' });
    if (data.bill?.status === 'completed') {
      orders.update(data.bill.custom_data.orderId, {
        status: 'confirmed',
        payment: { status: 'paid', paidAt: new Date().toISOString(), method: 'paydunya' },
      });
    }
    res.json({ received: true });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
