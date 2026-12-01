const express = require('express');
const jwt = require('jsonwebtoken');
const { users } = require('../db');
const { protect } = require('../middleware/auth');
const router = express.Router();

const signToken = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRE || '7d' });
const publicUser = (u) => ({ id: u._id, _id: u._id, name: u.name, email: u.email, role: u.role });

router.post('/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (users.findByEmail(email)) return res.status(400).json({ message: 'Email déjà utilisé' });
    const user = await users.create({ name, email, password });
    res.status(201).json({ token: signToken(user._id), user: publicUser(user) });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = users.findByEmail(email, true);
    if (!user || !(await users.comparePassword(user, password || ''))) {
      return res.status(401).json({ message: 'Email ou mot de passe incorrect' });
    }
    res.json({ token: signToken(user._id), user: publicUser(user) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/me', protect, (req, res) => res.json({ user: req.user }));

module.exports = router;
