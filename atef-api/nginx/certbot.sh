#!/bin/sh
# =============================================================
# certbot.sh — obtient puis renouvelle le certificat HTTPS (Let's Encrypt)
# Lancé par le service "certbot" de docker-compose.yml
#
# Un seul certificat (nommé comme le domaine) couvre le domaine nu ET www :
#   edithassona.com + www.edithassona.com
#
# 1. Au démarrage : demande le certificat s'il n'existe pas, ou l'ÉTEND s'il
#    existe déjà sans www (--expand). S'il est déjà bon, certbot ne fait rien
#    (--keep-until-expiring). Vérification via le port 80 (dossier "webroot").
# 2. Ensuite : tente un renouvellement 2 fois par jour
#    (certbot ne renouvelle que si le certificat expire dans moins de 30 jours)
#
# Tester le renouvellement sans rien changer (sur le VPS) :
#   docker compose run --rm --entrypoint certbot certbot renew --dry-run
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

sleep 10   # laisse à nginx le temps de démarrer

# Tout premier lancement : le dossier live/ contient le certificat TEMPORAIRE créé par nginx
# (pas géré par certbot) → on le retire pour que certbot puisse écrire le vrai.
if [ ! -f "/etc/letsencrypt/renewal/$DOMAINE.conf" ]; then
    echo "Première demande du certificat pour $DOMAINE et www.$DOMAINE…"
    rm -rf "/etc/letsencrypt/live/$DOMAINE" "/etc/letsencrypt/archive/$DOMAINE"
fi

# shellcheck disable=SC2086
if certbot certonly --webroot -w /var/www/certbot \
        --cert-name "$DOMAINE" -d "$DOMAINE" -d "www.$DOMAINE" \
        --expand --keep-until-expiring \
        $COMPTE --agree-tos --non-interactive; then
    echo "Certificat à jour ✔ ($DOMAINE + www.$DOMAINE ; nginx le prend d'ici 1 minute s'il a changé)"
elif [ -f "/etc/letsencrypt/renewal/$DOMAINE.conf" ]; then
    # Un vrai certificat existe déjà (ex : sans www) : le site reste en HTTPS.
    # On continue les renouvellements, et on réessaiera www au prochain redémarrage.
    echo "⚠️ Impossible d'ajouter www.$DOMAINE : vérifie son enregistrement DNS (A → IP du VPS)."
else
    # Aucun certificat : on attend avant de réessayer, pour ne pas dépasser les limites de Let's Encrypt
    echo "Échec : vérifie le DNS ($DOMAINE ET www.$DOMAINE → IP du VPS) et le port 80. Nouvel essai dans 10 min."
    sleep 600
    exit 1
fi

while :; do
    certbot renew --webroot -w /var/www/certbot --quiet
    sleep 43200   # 12 h
done
