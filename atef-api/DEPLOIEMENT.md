# Mettre ATEF en ligne (site + API) sur un VPS Hetzner

Tout le projet tient dans **un seul dépôt GitHub** (`alex8776/ATEF`, branche `main`) et tourne
dans **Docker** sur un VPS Hetzner (Ubuntu). Plus de GitHub Pages.

```
Internet ──► nginx (reverse proxy HTTPS, ports 80/443) — un seul domaine : DOMAINE_SITE
               └──► conteneur "api" = le site React + l'API FastAPI ──► MySQL (jamais exposé)
                      ├── /api/...  → l'API (et les images : /api/uploads/...)
                      └── /...      → le site
```

- Le `Dockerfile` à la racine du dépôt construit le site (`npm run build`), puis crée l'image
  de l'API avec le site dedans (`/app/site`). `atef-api/app/serveur.py` sert les deux.
- `atef-api/docker-compose.yml` lance 4 conteneurs : `mysql`, `api` (site + API), `nginx`
  (reverse proxy, config dans `atef-api/nginx/`) et `certbot` (certificat Let's Encrypt,
  obtenu puis renouvelé tout seul).
- À chaque `git push` sur `main`, le workflow `.github/workflows/deploy.yml` se connecte au VPS
  en SSH et fait : `git pull` → `docker compose up -d --build`.

---

## 1. Créer le serveur (console Hetzner Cloud)

1. **console.hetzner.cloud** → ton projet → **Add Server**.
2. Emplacement : au choix (ex : Nuremberg, Falkenstein, Helsinki).
3. Image : **Ubuntu 24.04** (ou onglet **Apps → Docker CE** : Docker est alors déjà installé).
4. Type : un petit serveur partagé (2 vCPU / 4 Go de RAM) suffit largement.
5. **SSH keys** : ajoute ta clé publique perso (`C:\Users\<toi>\.ssh\id_ed25519.pub` ;
   pas de clé ? `ssh-keygen -t ed25519` dans PowerShell).
6. **Firewalls** → crée un pare-feu avec ces règles entrantes, et attache-le au serveur :

   | Protocole | Port | Pourquoi |
   |---|---|---|
   | TCP | 22 | SSH |
   | TCP | 80 | HTTP (certificats + redirection vers HTTPS) |
   | TCP | 443 | HTTPS |
   | UDP | 443 | HTTP/3 |

Note l'**adresse IPv4** du serveur.

## 2. Le domaine (DNS)

Chez ton registrar, crée un enregistrement (l'API est sur le même domaine, sous `/api`) :

| Type | Nom | Valeur |
|---|---|---|
| A | `@` (le domaine nu) | l'IPv4 du VPS |

Vérifie depuis ton PC : `nslookup mondomaine.com`.

> Pas encore de domaine ? Solution provisoire : `<IP-avec-des-tirets>.sslip.io`
> (ex : `203-0-113-10.sslip.io`) pointe tout seul vers cette IP, et Let's Encrypt peut
> délivrer un certificat dessus.

## 3. Préparer le serveur (une seule fois)

Connecte-toi depuis PowerShell : `ssh root@IP_DU_VPS`

```bash
apt update && apt upgrade -y

# Docker (inutile si tu as choisi l'image "Docker CE")
curl -fsSL https://get.docker.com | sh
docker compose version     # doit afficher une version
```

## 4. Récupérer le dépôt sur le VPS (deploy key)

Le dépôt est privé : le VPS a besoin de sa propre clé, en **lecture seule**, pour faire `git pull`.

```bash
# Sur le VPS : une clé pour lire le dépôt GitHub (Entrée à chaque question)
ssh-keygen -t ed25519 -C "vps-atef" -f ~/.ssh/id_ed25519 -N ""
cat ~/.ssh/id_ed25519.pub        # copie cette ligne
```

GitHub → dépôt **ATEF** → **Settings → Deploy keys → Add deploy key** :
titre `VPS Hetzner`, colle la ligne, **ne coche pas** « Allow write access ».

```bash
ssh -T git@github.com            # réponds "yes" : message "Hi alex8776/ATEF! …"
git clone git@github.com:alex8776/ATEF.git /opt/ATEF
```

## 5. Configurer (`/opt/ATEF/atef-api/.env`)

```bash
cd /opt/ATEF/atef-api
cp .env.production.example .env
openssl rand -hex 24        # → copie dans MYSQL_PASSWORD
openssl rand -hex 24        # → copie dans MYSQL_ROOT_PASSWORD
openssl rand -base64 48     # → copie dans CLE_SECRETE
nano .env                   # colle les valeurs + les domaines (Ctrl+O, Entrée, Ctrl+X)
chmod 600 .env              # lisible par root seulement
```

À remplir dans `.env` :

| Variable | Exemple |
|---|---|
| `DOMAINE_SITE` | `mondomaine.com` |
| `ORIGINES_AUTORISEES` | `https://mondomaine.com` (= `https://` + `DOMAINE_SITE`) |
| `MYSQL_PASSWORD`, `MYSQL_ROOT_PASSWORD`, `CLE_SECRETE` | les valeurs générées ci-dessus |
| `EMAIL_LETSENCRYPT` | ton e-mail (facultatif : alertes si le certificat expire) |

> `VITE_API_URL` (`https://DOMAINE_SITE/api`) et `VITE_URL_SITE` (`https://DOMAINE_SITE`)
> sont calculées toutes seules au moment du build de l'image.

## 6. Premier démarrage

```bash
cd /opt/ATEF/atef-api
docker compose up -d --build
docker compose ps                    # mysql "healthy", api, nginx et certbot "running"
docker compose logs -f certbot       # attendre « Certificat obtenu ✔ » (Ctrl+C pour quitter)
```

Teste dans le navigateur :
- `https://mondomaine.com/api/` → `{"api":"ATEF","statut":"ok"}`
- `https://mondomaine.com/` → le site

## 7. Créer le compte admin

```bash
docker compose exec api python -m scripts.creer_admin
```

Puis connecte-toi sur `https://mondomaine.com/admin`.

> Les pages HTML des articles (pour Google, WhatsApp…) sont créées au **build** de l'image,
> en lisant l'API en ligne. Lors du tout premier build, l'API n'existait pas encore : après avoir
> publié tes premiers articles, relance un déploiement (voir étape 8, « Run workflow »).

## 8. Déploiement automatique depuis GitHub

GitHub Actions a besoin d'une clé pour se connecter au VPS. Sur **ton PC** (PowerShell) :

```powershell
ssh-keygen -t ed25519 -C "github-actions-atef" -f $HOME\.ssh\atef_deploiement
# (Entrée deux fois : pas de phrase de passe)
type $HOME\.ssh\atef_deploiement.pub | ssh root@IP_DU_VPS "cat >> ~/.ssh/authorized_keys"
```

GitHub → dépôt **ATEF** → **Settings → Secrets and variables → Actions → onglet Secrets** :

| Secret | Valeur |
|---|---|
| `SSH_KEY` | tout le contenu de `$HOME\.ssh\atef_deploiement` (la clé **privée**, BEGIN … END compris) |
| `VPS_HOST` | l'IPv4 du VPS |

Désormais, chaque `git push` sur `main` met à jour le site et l'API.
Pour relancer à la main : onglet **Actions → « Déployer sur le VPS » → Run workflow**.

> Ancien réglage GitHub Pages : dans **Settings → Pages**, passe « Source » sur **None**
> (ou désactive Pages) pour ne plus publier l'ancienne version.

## 9. Sauvegardes automatiques

```bash
cd /opt/ATEF/atef-api
chmod +x scripts/sauvegarde.sh
./scripts/sauvegarde.sh              # test : crée sauvegardes/atef-….sql.gz et uploads-….tar.gz
crontab -e                           # puis ajoute la ligne suivante :
0 3 * * * cd /opt/ATEF/atef-api && ./scripts/sauvegarde.sh >> sauvegardes/journal.log 2>&1
```

⚠️ Ces sauvegardes sont sur le même serveur. Récupère-les régulièrement sur ton PC
(PowerShell) :

```powershell
scp -r root@IP_DU_VPS:/opt/ATEF/atef-api/sauvegardes D:\ATF\sauvegardes-atef
```

Tu peux aussi activer les **Backups** du serveur dans la console Hetzner (copie complète
quotidienne du disque, payante en plus du serveur).

**Restaurer** une sauvegarde :

```bash
cd /opt/ATEF/atef-api
gunzip -c sauvegardes/atef-AAAA-MM-JJ_HHMM.sql.gz | \
  docker compose exec -T mysql sh -c 'exec mysql -u root -p"$MYSQL_ROOT_PASSWORD" atef'
docker compose exec -T api sh -c 'tar xzf - -C /app' < sauvegardes/uploads-AAAA-MM-JJ_HHMM.tar.gz
```

## Commandes utiles (dans `/opt/ATEF/atef-api`)

| Quoi | Commande |
|---|---|
| Voir les logs du site + API | `docker compose logs -f api` |
| Voir les logs de nginx | `docker compose logs -f nginx` |
| Voir les logs du certificat | `docker compose logs -f certbot` |
| Mettre à jour à la main | `cd /opt/ATEF && git pull && cd atef-api && docker compose up -d --build` |
| Redémarrer le site + API | `docker compose restart api` |
| Tout arrêter | `docker compose down` (⚠️ jamais `down -v` : ça efface la base et les images) |
| Console MySQL | `docker compose exec mysql sh -c 'mysql -u root -p"$MYSQL_ROOT_PASSWORD" atef'` |

## À savoir

- **Articles et Google** : un article publié APRÈS le dernier déploiement s'affiche bien sur le
  site, mais n'a pas encore sa page HTML dédiée (titre/image pour Google, WhatsApp, Facebook).
  Après avoir publié un article, relance le déploiement (Actions → Run workflow).
- **Un seul domaine** : le site et l'API sont sur la même adresse (`/api`), donc pas de souci
  de CORS en production. Pour ajouter `www.mondomaine.com`, ajoute son enregistrement DNS, un
  `-d www.…` dans `nginx/certbot.sh` et un `server` de redirection dans `nginx/site.conf.template`.
- **MySQL** n'a aucun port publié : il n'est joignable que par l'API, à l'intérieur de Docker.
