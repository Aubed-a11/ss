const express = require('express');
const { orders, users, products } = require('../db');
const { protect, adminOnly } = require('../middleware/auth');
const router = express.Router();

router.use(protect, adminOnly);

// GET /api/admin/stats
router.get('/stats', (req, res) => {
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
  const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1).toISOString();
  const sevenDaysAgo = new Date(now - 7 * 24 * 3600 * 1000).toISOString();

  const all = orders.all();
  const paid = all.filter((o) => o.paymentInfo?.status === 'paid');
  const sum = (list) => list.reduce((s, o) => s + o.total, 0);
  const total = sum(paid);
  const thisMonth = sum(paid.filter((o) => o.createdAt >= startOfMonth));
  const lastMonth = sum(paid.filter((o) => o.createdAt >= startOfLastMonth && o.createdAt < startOfMonth));

  const byDay = {};
  paid.filter((o) => o.createdAt >= sevenDaysAgo).forEach((o) => {
    const d = o.createdAt.slice(0, 10);
    byDay[d] = byDay[d] || { _id: d, revenue: 0, count: 0 };
    byDay[d].revenue += o.total; byDay[d].count += 1;
  });

  res.json({
    revenue: { total, thisMonth, lastMonth, growth: lastMonth > 0 ? ((thisMonth - lastMonth) / lastMonth * 100).toFixed(1) : 0 },
    orders: { total: all.length, thisMonth: all.filter((o) => o.createdAt >= startOfMonth).length },
    clients: { total: users.count('client'), thisMonth: users.count('client', startOfMonth) },
    averageOrder: all.length ? Math.round(total / all.length) : 0,
    dailySales: Object.values(byDay).sort((a, b) => a._id.localeCompare(b._id)),
  });
});

// GET /api/admin/orders
router.get('/orders', (req, res) => {
  const { status, page, limit } = req.query;
  res.json(orders.list({ status, page, limit }));
});

// GET /api/admin/clients
router.get('/clients', (req, res) => res.json(users.list('client')));

// GET /api/admin/products/low-stock
router.get('/products/low-stock', (req, res) => res.json(products.lowStock(5)));

module.exports = router;
