# =============================================================
# Dockerfile — l'image de l'API ATEF (utilisée sur le VPS et sur Railway)
#
# Construire et tester en local (si Docker est installé) :
#   docker build -t atef-api .
# =============================================================

FROM python:3.13-slim

# Pas de fichiers .pyc, et les logs s'affichent tout de suite
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    DOSSIER_UPLOADS=/app/uploads

WORKDIR /app

# 1) Les dépendances d'abord : Docker les garde en cache tant que requirements.txt ne change pas
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# 2) Le code
COPY app ./app
COPY scripts ./scripts

# 3) Un utilisateur sans droits d'administrateur (sécurité) + le dossier des images
RUN useradd --create-home --uid 1000 atef \
    && mkdir -p /app/uploads \
    && chown -R atef:atef /app/uploads
USER atef

EXPOSE 8000

# --proxy-headers : l'API est derrière Caddy (ou le proxy de Railway). Sans cette option,
#   toutes les requêtes sembleraient venir du proxy, et la limite "5 essais de connexion"
#   bloquerait TOUT LE MONDE dès qu'une personne se trompe 5 fois.
# --forwarded-allow-ips="*" : on fait confiance au proxy (l'API n'est pas joignable directement).
# ${PORT:-8000} : Railway impose son port via la variable PORT ; sinon 8000.
# Un seul processus : largement suffisant pour ce site, et la limite d'essais de connexion
# (gardée en mémoire) reste exacte.
CMD ["sh", "-c", "uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000} --proxy-headers --forwarded-allow-ips='*'"]
