# Déploiement de SS Parfumerie

Il y a quatre étapes : préparer le DNS, installer l'API sur le VPS, supprimer l'ancien projet, puis mettre le front en ligne avec Vercel.

## 1. DNS (chez le registrar de ssparfurmerie.com)

Créez un enregistrement A `api` qui pointe vers `76.13.37.17`.

Les enregistrements de `ssparfurmerie.com` et de `www` seront changés à l'étape 4, quand Vercel donnera ses valeurs.

## 2. Installer l'API sur le VPS

Connectez-vous avec `ssh root@76.13.37.17`.

Commencez par sauvegarder l'ancien fichier de configuration :

```
cp /var/www/elixir-parfums/backend/.env /root/ss-ancien.env
```

Récupérez ensuite le projet depuis GitHub et installez l'API :

```
git clone https://github.com/Aubed-a11/ss.git /var/www/ss
cd /var/www/ss/backend
npm ci --omit=dev
cp .env.example .env
nano .env
```

Dans `.env`, reprenez `JWT_SECRET` depuis `/root/ss-ancien.env`. Si vous gardez le même, les clients restent connectés. Ajoutez aussi les clés Stripe si vous en avez.

Copiez les données depuis l'ancienne base MongoDB (une seule fois) :

```
npm install mongodb --no-save
MONGODB_URI="$(grep MONGODB_URI /root/ss-ancien.env | cut -d= -f2-)" node scripts/migrate-from-mongo.js
```

Démarrez l'API :

```
pm2 start server.js --name ss-api
pm2 save
curl -s localhost:5002/api/health
```

Créez le site Nginx `/etc/nginx/sites-available/ss-api` :

```
server {
    listen 80;
    server_name api.ssparfurmerie.com;
    client_max_body_size 30M;
    location / {
        proxy_pass http://127.0.0.1:5002;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

Activez-le et installez le certificat :

```
ln -s /etc/nginx/sites-available/ss-api /etc/nginx/sites-enabled/ss-api
nginx -t && systemctl reload nginx
certbot --nginx -d api.ssparfurmerie.com
```

Certbot écrit `listen 443 ssl;`. Sur ce VPS, il faut le remplacer par `listen 127.0.0.1:8444 ssl;` à cause du routage SNI. Ensuite :

```
nano /etc/nginx/sites-available/ss-api
nginx -t && systemctl reload nginx
curl -s https://api.ssparfurmerie.com/api/health
```

## 3. Supprimer l'ancien projet du VPS

À faire seulement quand `https://api.ssparfurmerie.com/api/health` répond.

```
pm2 delete elixir-parfums
pm2 save
rm -f /etc/nginx/sites-enabled/ss-parfumerie /etc/nginx/sites-available/ss-parfumerie
nginx -t && systemctl reload nginx
rm -rf /var/www/elixir-parfums /var/www/ssparfurmerie
```

Les anciens certificats de ssparfurmerie.com ne servent plus, car Vercel fournit les siens :

```
certbot delete --cert-name ssparfurmerie.com-0001
```

## 4. Mettre le front en ligne avec Vercel (sur votre PC)

```
npm install -g vercel
git clone https://github.com/Aubed-a11/ss.git
cd ss/frontend
vercel login
vercel --prod
vercel domains add ssparfurmerie.com
vercel domains add www.ssparfurmerie.com
```

Vercel affiche alors les valeurs DNS à mettre chez le registrar : en général un enregistrement A pour `ssparfurmerie.com` et un CNAME pour `www`. Une fois le DNS à jour, le site est servi en HTTPS sur les deux adresses.

## Back-office sur admin.ssparfurmerie.com

Le back-office est servi par le même projet Vercel. Sur ssparfurmerie.com, l'adresse `/admin` renvoie vers le sous-domaine.

```
cd frontend
vercel domains add admin.ssparfurmerie.com ss-parfumerie
vercel domains verify admin.ssparfurmerie.com
```

Chez Hostinger, ajoutez le CNAME `admin` indiqué par la commande `verify`.

## Mises à jour

API, sur le VPS :

```
cd /var/www/ss && git pull && cd backend && npm ci --omit=dev && pm2 restart ss-api
```

Front, sur votre PC :

```
cd ss && git pull && cd frontend && vercel --prod
```

Pour sauvegarder la base :

```
cp /var/www/ss/backend/data/ssparfumerie.db /root/ss-sauvegarde-$(date +%F).db
```
