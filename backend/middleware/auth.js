const jwt = require('jsonwebtoken');
const { users } = require('../db');

exports.protect = (req, res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ message: 'Non autorisé, jeton manquant' });
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = users.findById(decoded.id);
    if (!req.user) return res.status(401).json({ message: 'Utilisateur introuvable' });
    next();
  } catch {
    res.status(401).json({ message: 'Jeton invalide' });
  }
};

exports.adminOnly = (req, res, next) => {
  if (req.user?.role !== 'admin') return res.status(403).json({ message: 'Accès réservé aux administrateurs' });
  next();
};
