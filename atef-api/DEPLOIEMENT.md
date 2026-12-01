# Mettre l'API ATEF en ligne

Le site est sur GitHub Pages (`https://alex8776.github.io/ATEF/`, en HTTPS). L'API doit donc
être elle aussi en **HTTPS**, sinon le navigateur bloque les appels (« contenu mixte »).

Deux options :

| | **A. VPS Hostinger KVM 1** (Ubuntu + Docker) | **B. Railway** |
|---|---|---|
| Prix | Fixe (abonnement mensuel du VPS) | Selon la consommation (petit forfait mensuel + usage) |
| Mise en place | ~1 h, en ligne de commande | ~20 min, tout à la souris |
| Domaine | Il faut un (sous-)domaine, ex. `api.mondomaine.com` | Adresse `xxx.up.railway.app` offerte (domaine perso possible) |
| HTTPS | Automatique (Caddy + Let's Encrypt) | Automatique |
| Sauvegardes | `scripts/sauvegarde.sh` + cron (à copier ailleurs) | Base : outils Railway ; images : à prévoir |
| Maintenance | Toi : mises à jour Ubuntu, Docker | Railway s'en occupe |
| Liberté | Totale (tu peux y héberger d'autres projets) | Limitée à ce que propose Railway |

**Conseil** : Railway pour démarrer vite et sans administration système. Le VPS si tu veux
un prix fixe, apprendre le serveur ou héberger d'autres projets plus tard.

Dans les deux cas, il faut d'abord mettre le dossier `atef-api` sur GitHub, dans un **dépôt privé**
(le `.gitignore` exclut déjà `.env`, `venv/`, `uploads/` et `sauvegardes/`).

---

## Option A — VPS Hostinger KVM 1 (Ubuntu)

### 1. Le domaine

Dans la zone DNS de ton domaine, crée un enregistrement :

| Type | Nom | Valeur |
|---|---|---|
| A | `api` | l'adresse IP du VPS (panneau Hostinger → VPS → Aperçu) |

→ `api.mondomaine.com` pointe vers le VPS. Vérifie (depuis ton PC) : `nslookup api.mondomaine.com`.

> Pas de domaine ? Solution provisoire : `api.<IP-avec-des-tirets>.sslip.io`
> (ex : `api.203-0-113-10.sslip.io`) pointe automatiquement vers cette IP, et Caddy peut
> obtenir un certificat dessus.

### 2. Préparer le serveur (une seule fois)

Connecte-toi depuis PowerShell : `ssh root@IP_DU_VPS`

```bash
# Mises à jour + pare-feu (on n'ouvre que SSH, HTTP et HTTPS)
apt update && apt upgrade -y
ufw allow OpenSSH && ufw allow 80 && ufw allow 443 && ufw --force enable

# Docker (script officiel)
curl -fsSL https://get.docker.com | sh
docker compose version     # doit afficher une version
```

> Hostinger propose aussi un modèle « Ubuntu avec Docker » à l'installation du VPS : dans ce cas,
> Docker est déjà là.

### 3. Récupérer l'API et la configurer

```bash
cd /opt
git clone https://github.com/alex8776/atef-api.git    # ton dépôt privé (GitHub te demandera un jeton)
cd atef-api

cp .env.production.example .env
openssl rand -hex 24        # → copie dans MYSQL_PASSWORD
openssl rand -hex 24        # → copie dans MYSQL_ROOT_PASSWORD
openssl rand -base64 48     # → copie dans CLE_SECRETE
nano .env                   # colle les valeurs + DOMAINE_API (Ctrl+O, Entrée, Ctrl+X)
chmod 600 .env              # lisible par root seulement
```

### 4. Démarrer

```bash
docker compose up -d --build
docker compose ps                    # les 3 services doivent être "running" / "healthy"
docker compose logs -f caddy         # vérifie l'obtention du certificat (Ctrl+C pour quitter)
```

Teste dans le navigateur : `https://api.mondomaine.com/` → `{"api":"ATEF","statut":"ok"}`

### 5. Créer le compte admin de production

```bash
docker compose exec api python -m scripts.creer_admin
```

### 6. Brancher le site

Voir « Brancher le site sur l'API » plus bas.

### 7. Sauvegardes automatiques

```bash
chmod +x scripts/sauvegarde.sh
./scripts/sauvegarde.sh              # test : crée sauvegardes/atef-….sql.gz et uploads-….tar.gz
crontab -e                           # puis ajoute la ligne suivante :
0 3 * * * cd /opt/atef-api && ./scripts/sauvegarde.sh >> sauvegardes/journal.log 2>&1
```

⚠️ Ces sauvegardes sont sur le même serveur. Récupère-les régulièrement sur ton PC
(PowerShell) :

```powershell
scp -r root@IP_DU_VPS:/opt/atef-api/sauvegardes D:\ATF\sauvegardes-atef
```

(ou active en plus les « sauvegardes » / « snapshots » du VPS dans le panneau Hostinger).

**Restaurer** une sauvegarde :

```bash
gunzip -c sauvegardes/atef-AAAA-MM-JJ_HHMM.sql.gz | \
  docker compose exec -T mysql sh -c 'exec mysql -u root -p"$MYSQL_ROOT_PASSWORD" atef'
docker compose exec -T api sh -c 'tar xzf - -C /app' < sauvegardes/uploads-AAAA-MM-JJ_HHMM.tar.gz
```

### 8. Mettre à jour l'API plus tard

```bash
cd /opt/atef-api
git pull
docker compose up -d --build         # la base et les images (volumes) sont conservées
```

### Commandes utiles

| Quoi | Commande |
|---|---|
| Voir les logs de l'API | `docker compose logs -f api` |
| Redémarrer | `docker compose restart api` |
| Tout arrêter | `docker compose down` (⚠️ jamais `down -v` : ça efface la base et les images) |
| Console MySQL | `docker compose exec mysql sh -c 'mysql -u root -p"$MYSQL_ROOT_PASSWORD" atef'` |

---

## Option B — Railway

1. **railway.com** → connecte-toi avec GitHub → **New Project** → **Deploy from GitHub repo**
   → choisis `atef-api`. Railway trouve le `Dockerfile` (réglages dans `railway.json`).
2. Dans le projet : **+ Create** → **Database** → **MySQL**.
3. Service `atef-api` → onglet **Variables** → ajoute :

   | Variable | Valeur |
   |---|---|
   | `DATABASE_URL` | `${{MySQL.MYSQL_URL}}` (référence à la base ; l'API ajoute elle-même `+pymysql` et `utf8mb4`) |
   | `CLE_SECRETE` | une longue chaîne aléatoire (`python -c "import secrets; print(secrets.token_urlsafe(48))"`) |
   | `ORIGINES_AUTORISEES` | `https://alex8776.github.io` |
   | `DOSSIER_UPLOADS` | `/data/uploads` |
   | `RAILWAY_RUN_UID` | `0` (le volume Railway appartient à root : sans ça, l'API ne peut pas y écrire les images) |

4. Service `atef-api` → clic droit → **Attach volume** → chemin de montage : `/data`.
   ⚠️ Indispensable : sans volume, les images envoyées disparaissent à chaque redéploiement.
5. **Settings → Networking → Generate Domain** → tu obtiens `https://atef-api-production.up.railway.app`.
   Teste-la dans le navigateur : `{"api":"ATEF","statut":"ok"}`.
6. Compte admin : installe la CLI Railway (`npm.cmd i -g @railway/cli`), puis dans `D:\ATF\atef-api` :
   `railway login`, `railway link`, `railway ssh` → `python -m scripts.creer_admin`.
7. Sauvegardes : la base MySQL peut être sauvegardée depuis Railway (onglet de la base) ou avec
   `mysqldump` via la `MYSQL_PUBLIC_URL`. Les images du volume : penser à les télécharger de temps en temps.

---

## Brancher le site sur l'API (dans les deux cas)

1. GitHub → dépôt **ATEF** (le site) → **Settings** → **Secrets and variables** → **Actions**
   → onglet **Variables** (pas « Secrets ») → **New repository variable** :
   - Nom : `VITE_API_URL`
   - Valeur : `https://api.mondomaine.com` (ou l'adresse Railway), **sans `/` à la fin**
2. Onglet **Actions** → « Déployer sur GitHub Pages » → **Run workflow** (ou fais un `git push`).
3. Ouvre `https://alex8776.github.io/ATEF/admin` et connecte-toi avec le compte de production.

> Pourquoi une « Variable » et pas un « Secret » ? L'adresse de l'API se retrouve de toute façon
> dans le JavaScript du site, visible par tous : ce n'est pas une donnée secrète.

### À savoir

- **Articles et Google** : le build crée une vraie page HTML par article publié (titre, image et
  description pour Google, WhatsApp, Facebook). Un article publié APRÈS le dernier déploiement
  s'affiche bien sur le site, mais n'a pas encore cette page. Après avoir publié un article,
  relance le déploiement (Actions → Run workflow).
- **CORS** : si tu passes le site sur un nom de domaine, ajoute-le dans `ORIGINES_AUTORISEES`
  (séparé par une virgule) et redémarre l'API.
