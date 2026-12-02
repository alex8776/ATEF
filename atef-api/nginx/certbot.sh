#!/bin/sh
# =============================================================
# certbot.sh — obtient puis renouvelle le certificat HTTPS (Let's Encrypt)
# Lancé par le service "certbot" de docker-compose.yml
#
# 1. Au 1er lancement : supprime le certificat temporaire créé par nginx
#    et demande le vrai à Let's Encrypt (vérification via le port 80)
# 2. Ensuite : tente un renouvellement 2 fois par jour
#    (certbot ne renouvelle que si le certificat expire dans moins de 30 jours)
# =============================================================

DOMAINE="$DOMAINE_SITE"

# En local : pas de Let's Encrypt possible, nginx garde son certificat auto-signé
if [ "$DOMAINE" = "localhost" ]; then
    echo "DOMAINE_SITE=localhost : pas de Let's Encrypt (certificat auto-signé de nginx)"
    while :; do sleep 86400; done
fi

# E-mail facultatif : Let's Encrypt y envoie les alertes d'expiration
if [ -n "$EMAIL_LETSENCRYPT" ]; then
    COMPTE="--email $EMAIL_LETSENCRYPT --no-eff-email"
else
    COMPTE="--register-unsafely-without-email"
fi

if [ ! -f "/etc/letsencrypt/renewal/$DOMAINE.conf" ]; then
    echo "Demande du certificat pour $DOMAINE…"
    sleep 10   # laisse à nginx le temps de démarrer
    rm -rf "/etc/letsencrypt/live/$DOMAINE" "/etc/letsencrypt/archive/$DOMAINE"
    # shellcheck disable=SC2086
    if ! certbot certonly --webroot -w /var/www/certbot -d "$DOMAINE" \
            $COMPTE --agree-tos --non-interactive; then
        # Échec (DNS pas encore prêt, port 80 fermé…) : on attend avant de réessayer,
        # pour ne pas dépasser les limites de Let's Encrypt
        echo "Échec : vérifie le DNS (A → IP du VPS) et le port 80. Nouvel essai dans 10 min."
        sleep 600
        exit 1
    fi
    echo "Certificat obtenu ✔ (nginx le prendra d'ici 1 minute)"
fi

while :; do
    certbot renew --webroot -w /var/www/certbot --quiet
    sleep 43200   # 12 h
done
