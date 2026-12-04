# Mettre ATEF en ligne (site + API) sur un VPS Hetzner

Tout le projet tient dans **un seul dépôt GitHub** (`alex8776/ATEF`, branche `main`) et tourne
dans **Docker** sur un VPS Hetzner (Ubuntu). Plus de GitHub Pages.

```
Internet ──► nginx (HTTPS, ports 80/443) — adresse officielle : https://DOMAINE_SITE (sans www)
               │   http://… et https://www.… → 301 vers https://DOMAINE_SITE
               └──► conteneur "api" = le site React + l'API FastAPI ──► MySQL (jamais exposé)
                      ├── /api/...                → l'API (et les images : /api/uploads/...)
                      ├── /fr, /en/about, …       → les pages, avec leur HTML complet pour Google et les IA
                      └── /sitemap.xml, /robots.txt, /llms.txt → fabriqués depuis la base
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

   📘 Ce pare-feu Hetzner est le plus important : Docker contourne `ufw` pour les ports qu'il
   publie (80 et 443 de nginx). `ufw` (étape 10) protège en plus le reste de la machine.

Note l'**adresse IPv4** du serveur.

## 2. Le domaine (DNS)

Chez ton registrar, crée deux enregistrements (l'API est sur le même domaine, sous `/api`) :

| Type | Nom | Valeur |
|---|---|---|
| A | `@` (le domaine nu : edithassona.com) | l'IPv4 du VPS |
| A | `www` | l'IPv4 du VPS |

Le certificat HTTPS couvre les deux ; `www.edithassona.com` redirige vers `edithassona.com`.
Vérifie depuis ton PC : `nslookup edithassona.com` et `nslookup www.edithassona.com`.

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
| `DOMAINE_SITE` | `edithassona.com` (sans www) |
| `ORIGINES_AUTORISEES` | `https://edithassona.com` (= `https://` + `DOMAINE_SITE`) |
| `DUREE_HSTS` | `300` au début, puis `31536000` (voir étape 10) |
| `MYSQL_PASSWORD`, `MYSQL_ROOT_PASSWORD`, `CLE_SECRETE` | les valeurs générées ci-dessus |
| `EMAIL_LETSENCRYPT` | ton e-mail (facultatif : alertes si le certificat expire) |

> `VITE_API_URL` (`https://DOMAINE_SITE/api`) et `VITE_URL_SITE` (`https://DOMAINE_SITE`)
> sont calculées toutes seules au moment du build de l'image.

## 6. Premier démarrage

```bash
cd /opt/ATEF/atef-api
docker compose up -d --build
docker compose ps                    # mysql "healthy", api, nginx et certbot "running"
docker compose logs -f certbot       # attendre « Certificat à jour ✔ » (Ctrl+C pour quitter)
```

Teste dans le navigateur :
- `https://edithassona.com/api/` → `{"api":"ATEF","statut":"ok"}`
- `https://edithassona.com/` → redirige vers `/fr` (ou `/en`, `/pt` selon la langue du navigateur)

## 7. Créer le compte admin

```bash
docker compose exec api python -m scripts.creer_admin
```

Puis connecte-toi sur `https://edithassona.com/admin`, et complète :
- **Footer & contacts** : les vrais liens des réseaux sociaux (ils deviennent les `sameAs` du JSON-LD) ;
- **Textes du site → Référencement Google (SEO) → personne** : ville, pays (dans les 3 langues).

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

## 10. HTTPS : vérifier et durcir (à faire une fois en ligne)

Le script suivant (à lancer **sur le VPS**) active le pare-feu `ufw` (22, 80, 443) puis
VÉRIFIE tout le reste sans rien modifier : ports exposés, certificat (domaines, expiration,
`certbot renew --dry-run`), redirections et en-têtes de sécurité.

```bash
cd /opt/ATEF/atef-api && bash scripts/vps-https.sh
```

Le renouvellement du certificat est automatique : le conteneur `certbot` tente un
`certbot renew` toutes les 12 h (pas de timer systemd sur l'hôte, tout est dans Docker),
et nginx recharge le nouveau certificat tout seul.

**HSTS** (le navigateur n'utilise plus que HTTPS) : on commence à 5 minutes. Quand tout
fonctionne en HTTPS (site, admin, images) depuis quelques jours :

```bash
nano .env                     # DUREE_HSTS=31536000   (1 an)
docker compose up -d nginx    # applique la nouvelle valeur
```

**CSP** (liste de ce que les pages ont le droit de charger) : elle est en mode
« Report-Only » : rien n'est bloqué, les infractions sont seulement signalées.

```bash
docker compose logs api | grep "CSP :"     # ce qui AURAIT été bloqué
```

Quand plus rien n'apparaît après quelques jours de visites et d'utilisation de l'admin, dans
`atef-api/nginx/securite.conf`, remplace `Content-Security-Policy-Report-Only` par
`Content-Security-Policy`, puis commit + push (le déploiement reconstruit nginx).

## 11. Référencement (SEO) et IA (GEO)

Ce qui est en place :
- Adresses par langue : `/fr/a-propos`, `/en/about`, `/pt/sobre`, `/fr/actualites/<slug>`…
  Les anciennes adresses (`/a-propos?lang=en`) redirigent (301) vers les nouvelles.
- Chaque page arrive avec son HTML complet (titre, description, canonical, hreflang, Open Graph,
  JSON-LD et texte principal) : `curl https://edithassona.com/fr/a-propos` montre tout le contenu,
  sans JavaScript. Un nouvel article est visible par Google et les IA **dès sa publication**.
- `/sitemap.xml`, `/robots.txt` (robots d'IA autorisés), `/llms.txt`, `/llms-full.txt` :
  fabriqués à chaque demande à partir de la base.

Une fois en ligne :
1. **Google Search Console** (search.google.com/search-console) → ajouter la propriété
   « Domaine » `edithassona.com` (vérification par enregistrement DNS TXT) → **Sitemaps** →
   `https://edithassona.com/sitemap.xml`.
2. **Bing Webmaster Tools** (bing.com/webmasters) → « Importer depuis Google Search Console »
   (le plus simple) ou ajout du site + sitemap. Bing alimente aussi Copilot et la recherche de ChatGPT.

## 12. Checklist de vérification

À faire après chaque grosse mise à jour (depuis ton PC ou le VPS) :

```bash
# 1. Redirections : attendu 301 → https://edithassona.com/…
curl -sI http://edithassona.com/        | grep -iE "^(HTTP|location)"
curl -sI http://www.edithassona.com/    | grep -iE "^(HTTP|location)"
curl -sI https://www.edithassona.com/fr | grep -iE "^(HTTP|location)"
curl -sI https://edithassona.com/       | grep -iE "^(HTTP|location|vary)"     # 302 → /fr, /en ou /pt
curl -sI "https://edithassona.com/a-propos?lang=en" | grep -i location          # → /en/about

# 2. En-têtes de sécurité : HSTS, CSP (Report-Only), X-Frame-Options, nosniff, Referrer-Policy, Permissions-Policy
curl -sI https://edithassona.com/fr

# 3. Contenu visible SANS JavaScript (ce que lisent les robots d'IA)
curl -s https://edithassona.com/fr/a-propos | grep -o "<h1>[^<]*</h1>"
curl -s https://edithassona.com/en/news/<slug-anglais> | grep -oE "<h1>[^<]*</h1>|BlogPosting|datePublished"

# 4. Fichiers pour les robots
curl -s https://edithassona.com/robots.txt
curl -s https://edithassona.com/sitemap.xml | head -20
curl -s https://edithassona.com/llms.txt | head -30
```

| Outil | Objectif |
|---|---|
| [SSL Labs](https://www.ssllabs.com/ssltest/analyze.html?d=edithassona.com) | **A+** (le « + » demande HSTS long : `DUREE_HSTS=31536000`) |
| [securityheaders.com](https://securityheaders.com/?q=edithassona.com) | A (A+ quand la CSP n'est plus en Report-Only) |
| [Google Rich Results Test](https://search.google.com/test/rich-results) | une page d'article : BlogPosting + Breadcrumb sans erreur ; l'accueil : Event |
| [Schema Markup Validator](https://validator.schema.org/) | `/fr/a-propos` : Person, WebSite, ProfilePage, BreadcrumbList |
| Lighthouse (Chrome → F12 → Lighthouse) | SEO = 100 (l'accessibilité peut signaler le contraste du doré : choix assumé) |
| Search Console + Bing Webmaster Tools | sitemap envoyé et « Réussite » |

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

- **Articles et Google** : un article publié dans l'admin a tout de suite sa page complète
  pour Google, WhatsApp, Facebook et les IA, et apparaît dans le sitemap : pas besoin de redéployer.
- **Un seul domaine** : le site et l'API sont sur la même adresse (`/api`), donc pas de souci
  de CORS en production (`ORIGINES_AUTORISEES` le limite quand même à `https://DOMAINE_SITE`).
- **Config nginx** : `atef-api/nginx/` (versionnée dans le dépôt). `site.conf.template` pour les
  redirections et le TLS, `securite.conf` pour les en-têtes (HSTS, CSP…).
- **MySQL** n'a aucun port publié : il n'est joignable que par l'API, à l'intérieur de Docker.
