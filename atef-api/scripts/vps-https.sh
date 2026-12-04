#!/usr/bin/env bash
# =============================================================
# vps-https.sh — à lancer SUR LE VPS (en root), après le déploiement
#
#   cd /opt/ATEF/atef-api && bash scripts/vps-https.sh
#
# Il ne modifie que le pare-feu (ufw) ; tout le reste ne fait que VÉRIFIER :
#   1. pare-feu ufw : seulement SSH (22), HTTP (80) et HTTPS (443)
#   2. aucun port de MySQL ou de l'application n'est publié
#   3. certificat : domaines couverts, date d'expiration, test de renouvellement (--dry-run)
#   4. redirections et en-têtes de sécurité (curl)
#
# Prérequis DNS : edithassona.com ET www.edithassona.com → IP du VPS (enregistrements A).
# =============================================================
set -euo pipefail

cd "$(dirname "$0")/.."
DOMAINE="$(grep -E '^DOMAINE_SITE=' .env | cut -d= -f2-)"
echo "Domaine : $DOMAINE"

echo
echo "===== 1. Pare-feu ufw ====="
# ⚠️ On autorise SSH AVANT d'activer ufw, sinon on se coupe soi-même l'accès.
ufw allow 22/tcp
ufw allow 80/tcp
ufw allow 443/tcp
ufw --force enable
ufw status verbose
# 📘 Important : Docker écrit ses propres règles iptables, et les ports PUBLIÉS par un
# conteneur (ici 80 et 443 de nginx) passent AVANT ufw. ufw protège donc le reste de la
# machine, mais le vrai filet pour les conteneurs est le pare-feu Hetzner Cloud
# (console Hetzner → Firewalls : TCP 22, 80, 443 en entrée, rien d'autre).

echo
echo "===== 2. Ports publiés par Docker (seul nginx doit apparaître, sur 80 et 443) ====="
docker compose ps --format 'table {{.Service}}\t{{.Ports}}'
if docker compose ps --format '{{.Ports}}' | grep -E '0\.0\.0\.0:(3306|8000)|:::(3306|8000)'; then
    echo "❌ MySQL ou l'application est exposé sur Internet : vérifie docker-compose.yml"
    exit 1
fi
echo "✔ MySQL (3306) et l'application (8000) ne sont pas exposés"

echo
echo "===== 3. Certificat Let's Encrypt ====="
# Domaines couverts + date d'expiration
docker compose run --rm --entrypoint certbot certbot certificates
# Test du renouvellement : ne change rien, vérifie seulement que ça marcherait
docker compose run --rm --entrypoint certbot certbot renew --dry-run
# 📘 Le renouvellement automatique est fait par le conteneur "certbot" lui-même
# (boucle toutes les 12 h, voir nginx/certbot.sh) : pas de timer systemd sur l'hôte.
docker compose ps certbot

echo
echo "===== 4. Redirections (attendu : 301 vers https://$DOMAINE/) ====="
for adresse in "http://$DOMAINE/" "http://www.$DOMAINE/" "https://www.$DOMAINE/"; do
    printf '%-32s → ' "$adresse"
    curl -s -o /dev/null -w '%{http_code} %{redirect_url}\n' "$adresse"
done

echo
echo "===== En-têtes de sécurité de https://$DOMAINE/ ====="
curl -sI "https://$DOMAINE/" | grep -iE '^(HTTP|strict-transport|content-security|x-frame|x-content-type|referrer-policy|permissions-policy)'

echo
echo "✔ Terminé. Ensuite : https://www.ssllabs.com/ssltest/analyze.html?d=$DOMAINE"
