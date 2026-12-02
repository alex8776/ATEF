#!/bin/sh
# =============================================================
# Tourne en arrière-plan : vérifie chaque minute si le certificat a changé
# (1re obtention par certbot, ou renouvellement tous les ~60 jours)
# et recharge nginx pour qu'il l'utilise, sans coupure.
# =============================================================
CERTIFICAT="/etc/letsencrypt/live/${DOMAINE_SITE}/fullchain.pem"

(
    AVANT=$(stat -L -c %Y "$CERTIFICAT" 2>/dev/null || echo 0)
    while :; do
        sleep 60
        MAINTENANT=$(stat -L -c %Y "$CERTIFICAT" 2>/dev/null || echo 0)
        if [ "$MAINTENANT" != "$AVANT" ] && [ "$MAINTENANT" != "0" ]; then
            if nginx -s reload; then
                echo "Nouveau certificat détecté : nginx rechargé"
                AVANT=$MAINTENANT
            fi
        fi
    done
) &
