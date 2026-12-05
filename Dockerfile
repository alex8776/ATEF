# =============================================================
# Dockerfile — ATEF dans UN SEUL conteneur : le site React + l'API FastAPI
#
# Étape 1 (node)   : construit le site React → dossier dist/
# Étape 2 (python) : l'API FastAPI + le site construit (copié dans /app/site)
#
# Dans le conteneur, uvicorn lance app/serveur.py qui sert :
#   /api/...  → l'API (et les images envoyées : /api/uploads/...)
#   /...      → le site React
#
# Construit par atef-api/docker-compose.yml (service "api"), qui passe :
#   VITE_API_URL  : https://<DOMAINE_SITE>/api  (adresse de l'API, mise dans le JavaScript)
#   VITE_URL_SITE : https://<DOMAINE_SITE>      (adresse du site, pour le SEO et le sitemap)
# =============================================================

# ---------- Étape 1 : build du site ----------
# node:22-slim (Debian) et pas Alpine : le module natif de rolldown (Vite 8) plante sous Alpine/musl
FROM node:22-slim AS site
WORKDIR /front

# D'abord les dépendances seules : Docker les garde en cache tant que
# package.json / package-lock.json ne changent pas
COPY package.json package-lock.json ./
RUN npm ci

ARG VITE_API_URL
ARG VITE_URL_SITE
ENV VITE_API_URL=$VITE_API_URL \
    VITE_URL_SITE=$VITE_URL_SITE

# Seulement les fichiers du front : modifier l'API ne relance pas le build du site
COPY index.html vite.config.js ./
COPY public ./public
COPY src ./src
COPY scripts ./scripts
RUN npm run build

# ---------- Étape 2 : l'API + le site ----------
FROM python:3.13-slim

# Pas de fichiers .pyc, et les logs s'affichent tout de suite
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    DOSSIER_UPLOADS=/app/uploads \
    DOSSIER_SITE=/app/site

WORKDIR /app

# 1) Les dépendances Python (en cache tant que requirements.txt ne change pas)
COPY atef-api/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# 2) Le code de l'API
COPY atef-api/app ./app
COPY atef-api/scripts ./scripts

# 3) Le site construit à l'étape 1
COPY --from=site /front/dist ./site

# 4) Un utilisateur sans droits d'administrateur (sécurité) + le dossier des images
RUN useradd --create-home --uid 1000 atef \
    && mkdir -p /app/uploads \
    && chown -R atef:atef /app/uploads
USER atef

EXPOSE 8000

# --proxy-headers : derrière nginx, sinon toutes les requêtes sembleraient venir de nginx
#   (et la limite "5 essais de connexion" bloquerait tout le monde).
# --forwarded-allow-ips=* : sans danger ici, car le conteneur n'a AUCUN port publié :
#   seul nginx (dans le réseau Docker) peut lui parler, donc seul nginx fournit ces en-têtes.
# Un seul processus : suffisant pour ce site, et la limite d'essais (en mémoire) reste exacte.
CMD ["uvicorn", "app.serveur:app", "--host", "0.0.0.0", "--port", "8000", "--proxy-headers", "--forwarded-allow-ips=*"]
