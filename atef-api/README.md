# API ATEF — FastAPI + MySQL

Le backend du panel admin du site ATEF (`D:\ATF\atef`). Il gère :

| Quoi | Routes |
|---|---|
| Connexion admin (JWT) | `POST /auth/connexion`, `GET /auth/moi`, `PUT /auth/mot-de-passe` |
| Textes du site (FR / EN / PT) | `GET /site` (public), `PUT` / `DELETE /admin/contenus/{langue}` |
| Contacts, réseaux, images du site | `PUT /admin/parametres` |
| Événements | `GET /evenements` (public), `/admin/evenements` (CRUD) |
| Actualités | `GET /articles`, `GET /articles/{slug}` (public), `/admin/articles` (CRUD) |
| Médiathèque | `/admin/images` (lister, envoyer, supprimer) — fichiers servis sur `/uploads/…` |

Documentation interactive (tester chaque route) : **http://localhost:8000/docs**

---

## 1. Lancer en local (au quotidien)

**Le plus simple** : double-clic sur `D:\ATF\atef\lancer-atef.bat` → ouvre l'API, le site et l'admin.

Ou à la main, dans deux terminaux :

```powershell
# Terminal 1 : l'API → http://localhost:8000
cd D:\ATF\atef-api
.\venv\Scripts\python.exe -m uvicorn app.main:app --reload

# Terminal 2 : le site → http://localhost:5173/ATEF/admin
cd D:\ATF\atef
npm.cmd run dev
```

MySQL doit tourner : service Windows **MySQL84** (démarrage automatique).

## 2. Installation (déjà faite sur ce PC — pour un autre PC)

Prérequis : Python 3.11+ et MySQL 8.

```powershell
cd D:\ATF\atef-api
python -m venv venv
.\venv\Scripts\python.exe -m pip install -r requirements.txt
copy .env.example .env      # puis adapte .env (voir ci-dessous)
```

Base + utilisateur MySQL dédié (dans `mysql -u root -p`) — remplace `MOT_DE_PASSE` :

```sql
CREATE DATABASE atef CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'atef'@'localhost' IDENTIFIED BY 'MOT_DE_PASSE';
CREATE USER 'atef'@'127.0.0.1' IDENTIFIED BY 'MOT_DE_PASSE';
GRANT ALL PRIVILEGES ON atef.* TO 'atef'@'localhost';
GRANT ALL PRIVILEGES ON atef.* TO 'atef'@'127.0.0.1';
```

Dans `.env` :

```ini
DATABASE_URL=mysql+pymysql://atef:MOT_DE_PASSE@127.0.0.1:3306/atef?charset=utf8mb4
CLE_SECRETE=...   # python -c "import secrets; print(secrets.token_urlsafe(48))"
ORIGINES_AUTORISEES=http://localhost:5173
```

> Mot de passe MySQL : utilise seulement des lettres et des chiffres
> (`python -c "import secrets; print(secrets.token_hex(20))"`), sinon il faut l'encoder dans l'URL.

Compte admin (le script demande l'email et le mot de passe) :

```powershell
.\venv\Scripts\python.exe -m scripts.creer_admin
```

> Les tables sont créées automatiquement au premier lancement.
> Relance `creer_admin` avec le même email pour réinitialiser un mot de passe oublié.

Côté site : `D:\ATF\atef\.env.local` contient `VITE_API_URL=http://localhost:8000`.

## 3. Tests

```powershell
.\venv\Scripts\python.exe -m pytest -q      # 7 tests
```

Les tests utilisent une base SQLite temporaire : MySQL n'est pas nécessaire pour les lancer.

## 4. Mise en ligne

Tout est prêt pour un **VPS** (Docker : API + MySQL + Caddy en HTTPS automatique, sauvegardes)
ou pour **Railway**. Le guide pas à pas, avec la comparaison des deux, est dans
**[DEPLOIEMENT.md](DEPLOIEMENT.md)**.

En résumé, côté site : GitHub → dépôt ATEF → Settings → Secrets and variables → Actions →
**Variables** → `VITE_API_URL` = l'adresse HTTPS de l'API, puis relancer le déploiement.
CORS en production : `ORIGINES_AUTORISEES=https://alex8776.github.io`.

⚠️ Le dossier `uploads/` contient les images envoyées depuis l'admin : il doit être sur un
disque **permanent** (volume Docker / volume Railway) et faire partie des sauvegardes, avec la base.

## Bon à savoir

- Les **textes du site** sont rangés en texte JSON (`LONGTEXT`) et pas avec le type `JSON`
  de MySQL, qui réordonne les champs : l'ordre doit rester celui de `contenu.xx.js`
  (ordre des champs dans l'éditeur, détection des « modifications non enregistrées »).
- **Limite de connexion** : 5 essais ratés par adresse IP sur 15 minutes. En production,
  l'API est lancée avec `--proxy-headers` pour voir la vraie IP derrière Caddy / Railway.
- `DATABASE_URL` peut aussi être donnée sous la forme `mysql://…` (Railway) : l'API ajoute
  elle-même le pilote `pymysql` et `charset=utf8mb4`.

## Structure

```
atef-api/
├── app/
│   ├── main.py          → création de l'app, CORS, routes, dossier /uploads
│   ├── config.py        → réglages lus dans .env
│   ├── database.py      → connexion SQLAlchemy
│   ├── models.py        → les tables
│   ├── schemas.py       → validation des données (Pydantic)
│   ├── securite.py      → mots de passe (bcrypt) + jetons (JWT)
│   └── routes/          → auth, site, evenements, articles, images
├── scripts/
│   ├── creer_admin.py   → créer / réinitialiser un compte admin
│   └── sauvegarde.sh    → sauvegarde base + images (VPS)
├── tests/test_api.py
├── uploads/             → images envoyées (ignoré par Git)
├── Dockerfile           → image de l'API (VPS et Railway)
├── docker-compose.yml   → VPS : API + MySQL + Caddy
├── Caddyfile            → HTTPS automatique
├── railway.json         → réglages Railway
├── .env.example             → modèle .env local
├── .env.production.example  → modèle .env du VPS
├── DEPLOIEMENT.md       → guide de mise en ligne
└── requirements.txt
```
