# SS Parfumerie

Boutique en ligne de SS Parfumerie, Dakar.

Le front est en React et il est déployé sur Vercel, sur ssparfurmerie.com et www.ssparfurmerie.com. L'API est en Node.js et Express, elle tourne sur le VPS à l'adresse api.ssparfurmerie.com. La base de données est intégrée à l'API : c'est un fichier SQLite, il n'y a plus de MongoDB à gérer.

```
backend/    API Express, base SQLite intégrée (backend/data/ssparfumerie.db)
frontend/   Site React, mode clair et mode sombre
```

## Lancer en local

```
npm install
npm run install:all
cp backend/.env.example backend/.env
npm run dev
```

Le site s'ouvre sur http://localhost:3000. Pour que le front utilise l'API locale, créez `frontend/.env.local` avec la ligne `REACT_APP_API_URL=http://localhost:5002`.

Pour créer un compte administrateur :

```
cd backend && node scripts/create-admin.js email@exemple.com "MotDePasse" "Nom"
```

## Base de données

La base se trouve dans `backend/data/ssparfumerie.db`. Le fichier est créé tout seul au premier démarrage. Pour faire une sauvegarde, il suffit de copier ce fichier.

Pour récupérer une seule fois les données de l'ancienne base MongoDB (comptes, produits, commandes), lancez :

```
cd backend
npm install mongodb --no-save
MONGODB_URI="mongodb+srv://..." node scripts/migrate-from-mongo.js
```

Les identifiants sont conservés et les comptes gardent leur mot de passe.

## Déploiement

Le guide complet, commande par commande, est dans `DEPLOIEMENT.md`.
