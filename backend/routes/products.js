const express = require('express');
const multer = require('multer');
const path = require('path');
const jwt = require('jsonwebtoken');
const { products, users } = require('../db');
const { protect, adminOnly } = require('../middleware/auth');
const router = express.Router();

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(__dirname, '..', 'uploads')),
  filename: (req, file, cb) => cb(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${path.extname(file.originalname).toLowerCase()}`),
});
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ok = /\.(jpe?g|png|webp)$/i.test(file.originalname);
    ok ? cb(null, true) : cb(new Error('Format non supporté'));
  },
});

const readData = (req) => {
  if (req.body?.data) return JSON.parse(req.body.data);
  return req.body || {};
};

// Vrai si la requête vient d'un administrateur connecté (sans bloquer les visiteurs).
const isAdminRequest = (req) => {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return false;
  try {
    const { id } = jwt.verify(header.slice(7), process.env.JWT_SECRET);
    return users.findById(id)?.role === 'admin';
  } catch { return false; }
};

// GET /api/products (avec ?all=1, un administrateur voit aussi les brouillons)
router.get('/', (req, res) => {
  try {
    const { famille, featured, search, page, limit, all } = req.query;
    const includeInactive = !!all && isAdminRequest(req);
    res.json(products.list({ famille, featured: !!featured, search, page, limit, includeInactive }));
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// GET /api/products/:id
router.get('/:id', (req, res) => {
  const product = products.findById(req.params.id);
  if (!product) return res.status(404).json({ message: 'Produit introuvable' });
  res.json(product);
});

// POST /api/products (formulaire avec photos)
router.post('/', protect, adminOnly, upload.array('images', 5), (req, res) => {
  try {
    const data = readData(req);
    const images = (req.files || []).map((f) => `/uploads/${f.filename}`);
    res.status(201).json(products.create({ ...data, images }));
  } catch (err) { res.status(400).json({ message: err.message }); }
});

// PUT /api/products/:id (les nouvelles photos remplacent les anciennes)
router.put('/:id', protect, adminOnly, upload.array('images', 5), (req, res) => {
  try {
    const data = readData(req);
    delete data.images;
    const newImages = (req.files || []).map((f) => `/uploads/${f.filename}`);
    const product = products.update(req.params.id, newImages.length ? { ...data, images: newImages } : data);
    if (!product) return res.status(404).json({ message: 'Produit introuvable' });
    res.json(product);
  } catch (err) { res.status(400).json({ message: err.message }); }
});

// DELETE /api/products/:id (retire le produit de la boutique sans le supprimer)
router.delete('/:id', protect, adminOnly, (req, res) => {
  const product = products.update(req.params.id, { isActive: false });
  if (!product) return res.status(404).json({ message: 'Produit introuvable' });
  res.json({ message: 'Produit désactivé' });
});

module.exports = router;
