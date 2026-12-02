#!/usr/bin/env bash
# =============================================================
# sauvegarde.sh — sauvegarde la base MySQL + les images envoyées (VPS)
#
# À lancer depuis le dossier atef-api du serveur :
#   ./scripts/sauvegarde.sh
# Tous les jours à 3h du matin (crontab -e) :
#   0 3 * * * cd /opt/ATEF/atef-api && ./scripts/sauvegarde.sh >> sauvegardes/journal.log 2>&1
#
# Résultat dans sauvegardes/ :
#   atef-AAAA-MM-JJ_HHMM.sql.gz       → la base (textes, événements, articles, admins…)
#   uploads-AAAA-MM-JJ_HHMM.tar.gz    → les images
# Les sauvegardes de plus de JOURS_A_GARDER jours sont supprimées.
#
# ⚠️ Une sauvegarde qui reste sur le même serveur ne protège pas d'une panne du serveur :
#    copie régulièrement le dossier sauvegardes/ ailleurs (voir DEPLOIEMENT.md).
# =============================================================

# -e : arrêter à la 1re erreur ; -u : erreur si variable inconnue ; pipefail : erreur dans un "|"
set -euo pipefail

JOURS_A_GARDER=14
DOSSIER="$(cd "$(dirname "$0")/.." && pwd)"
DESTINATION="$DOSSIER/sauvegardes"
HORODATAGE="$(date +%F_%H%M)"

cd "$DOSSIER"
mkdir -p "$DESTINATION"
# Les sauvegardes contiennent des données privées : lisibles par toi seul
chmod 700 "$DESTINATION"

echo "[$(date '+%F %T')] Sauvegarde…"

# 1) La base : mysqldump est lancé DANS le conteneur mysql (le mot de passe y est déjà)
#    --single-transaction : copie cohérente sans bloquer le site
docker compose exec -T mysql sh -c \
  'exec mysqldump -u root -p"$MYSQL_ROOT_PASSWORD" --single-transaction --routines --default-character-set=utf8mb4 atef' \
  | gzip > "$DESTINATION/atef-$HORODATAGE.sql.gz"

# 2) Les images : archive du dossier /app/uploads du conteneur api
docker compose exec -T api tar czf - -C /app uploads > "$DESTINATION/uploads-$HORODATAGE.tar.gz"

# 3) Ménage : on supprime les vieilles sauvegardes
find "$DESTINATION" -name '*.gz' -mtime +"$JOURS_A_GARDER" -delete

echo "[$(date '+%F %T')] OK : $(du -h "$DESTINATION/atef-$HORODATAGE.sql.gz" | cut -f1) (base), $(du -h "$DESTINATION/uploads-$HORODATAGE.tar.gz" | cut -f1) (images)"
