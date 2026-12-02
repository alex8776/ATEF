#!/bin/sh
# =============================================================
# Au démarrage de nginx : s'il n'y a pas encore de certificat pour le domaine,
# on en crée un temporaire (auto-signé). Sans ça, nginx refuserait de démarrer,
# et Let's Encrypt ne pourrait jamais vérifier le domaine (cercle vicieux).
# Certbot le remplace ensuite par le vrai certificat.
# En local (DOMAINE_SITE=localhost), c'est ce certificat qui sert.
# =============================================================
set -e

DOSSIER="/etc/letsencrypt/live/${DOMAINE_SITE}"

if [ ! -f "$DOSSIER/fullchain.pem" ]; then
    echo "Pas encore de certificat pour ${DOMAINE_SITE} : création d'un certificat temporaire"
    mkdir -p "$DOSSIER"
    openssl req -x509 -nodes -newkey rsa:2048 -days 365 \
        -keyout "$DOSSIER/privkey.pem" \
        -out "$DOSSIER/fullchain.pem" \
        -subj "/CN=${DOMAINE_SITE}" 2>/dev/null
fi
