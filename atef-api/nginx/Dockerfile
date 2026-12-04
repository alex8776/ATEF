# =============================================================
# nginx/Dockerfile — le reverse proxy public d'ATEF (HTTPS)
#
# Image officielle nginx + :
#   - openssl : pour créer un certificat temporaire au tout premier démarrage
#   - la config du site (modèle : les ${VARIABLES} sont remplacées au démarrage)
#   - les en-têtes de sécurité (snippets/securite.conf)
#   - 2 scripts lancés au démarrage (dossier /docker-entrypoint.d)
# =============================================================
FROM nginx:alpine

RUN apk add --no-cache openssl \
    && rm -f /etc/nginx/conf.d/default.conf

# Modèle de config : ${DOMAINE_SITE} est remplacé au démarrage → /etc/nginx/conf.d/site.conf
COPY site.conf.template /etc/nginx/templates/site.conf.template

# En-têtes de sécurité (HSTS, CSP…), inclus dans chaque bloc "location"
COPY securite.conf /etc/nginx/snippets/securite.conf

# 15 : certificat temporaire si Let's Encrypt n'a pas encore fourni le vrai
# 40 : recharge nginx quand le certificat change (1re obtention, renouvellements)
COPY 15-certificat-temporaire.sh 40-recharger-certificat.sh /docker-entrypoint.d/
RUN chmod +x /docker-entrypoint.d/15-certificat-temporaire.sh /docker-entrypoint.d/40-recharger-certificat.sh
