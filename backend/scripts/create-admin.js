// Crée un compte administrateur, ou donne le rôle admin à un compte existant.
// Usage : node scripts/create-admin.js email@exemple.com "MotDePasse" "Nom complet"
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const { users } = require('../db');

(async () => {
  const [email, password, name = 'Administrateur'] = process.argv.slice(2);
  if (!email || !password) {
    console.log('Usage : node scripts/create-admin.js email motdepasse "Nom"');
    process.exit(1);
  }
  if (users.findByEmail(email)) {
    users.setRole(email, 'admin');
    await users.setPassword(email, password);
    console.log(`Compte existant passé administrateur : ${email}`);
  } else {
    await users.create({ name, email, password, role: 'admin' });
    console.log(`Administrateur créé : ${email}`);
  }
})();
