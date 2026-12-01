require('dotenv').config();
const path = require('path');
const fs = require('fs');
const express = require('express');
const cors = require('cors');
if (!process.env.JWT_SECRET) {
  console.error('JWT_SECRET manquant dans backend/.env : ajoutez une longue chaîne aléatoire puis redémarrez.');
  process.exit(1);
}
const { DB_PATH } = require('./db');

const app = express();
app.set('trust proxy', 1);

const allowedOrigins = [
  'https://ssparfurmerie.com',
  'https://www.ssparfurmerie.com',
  'https://admin.ssparfurmerie.com',
  'http://localhost:3000',
  ...(process.env.FRONTEND_URL ? process.env.FRONTEND_URL.split(',').map((u) => u.trim()) : []),
];
const isAllowed = (origin) => !origin || allowedOrigins.includes(origin) || /^https:\/\/[a-z0-9-]+\.vercel\.app$/.test(origin);

app.use(cors({
  origin: (origin, cb) => (isAllowed(origin) ? cb(null, true) : cb(new Error(`CORS : origine non autorisée ${origin}`))),
  credentials: true,
}));

// Le webhook Stripe doit recevoir le corps brut : il est monté avant express.json()
app.use('/api/payments/webhook', express.raw({ type: 'application/json' }));
app.use(express.json({ limit: '1mb' }));

const UPLOADS = path.join(__dirname, 'uploads');
fs.mkdirSync(UPLOADS, { recursive: true });
app.use('/uploads', express.static(UPLOADS, { maxAge: '30d' }));

app.use('/api/auth', require('./routes/auth'));
app.use('/api/products', require('./routes/products'));
app.use('/api/orders', require('./routes/orders'));
app.use('/api/payments', require('./routes/payments'));
app.use('/api/admin', require('./routes/admin'));
app.use('/api/paydunya', require('./routes/paydunya'));

app.get('/api/health', (req, res) => res.json({ status: 'OK', app: 'SS Parfumerie API', database: 'SQLite intégrée' }));

app.use((err, req, res, next) => {
  console.error(err.message);
  res.status(err.status || 400).json({ message: err.message || 'Erreur serveur' });
});

process.on('SIGTERM', () => process.exit(0));
process.on('uncaughtException', (err) => console.error('Erreur non capturée :', err.message));
process.on('unhandledRejection', (reason) => console.error('Promesse rejetée :', reason));

const PORT = process.env.PORT || 5002;
const server = app.listen(PORT, () => console.log(`SS Parfumerie API sur le port ${PORT}, base : ${DB_PATH}`));
server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') console.error(`Le port ${PORT} est déjà utilisé par une autre application. Arrêtez-la (pm2 ls) ou changez PORT dans .env.`);
  else console.error(err.message);
  process.exit(1);
});
