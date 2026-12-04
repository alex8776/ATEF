"""
config.py — Réglages de l'API, lus depuis le fichier .env

Copie .env.example en .env et adapte les valeurs.
Ne mets JAMAIS le fichier .env sur GitHub (il contient le mot de passe MySQL et la clé secrète).
"""

import os
from pathlib import Path

from dotenv import load_dotenv

# Dossier racine de l'API (celui qui contient app/, uploads/, .env…)
DOSSIER_RACINE = Path(__file__).resolve().parent.parent

load_dotenv(DOSSIER_RACINE / ".env")

# Connexion MySQL. Format : mysql+pymysql://UTILISATEUR:MOT_DE_PASSE@HOTE:PORT/BASE
# (WAMP/XAMPP par défaut : utilisateur "root" sans mot de passe)
DATABASE_URL = os.getenv(
    "DATABASE_URL",
    "mysql+pymysql://root:@localhost:3306/atef?charset=utf8mb4",
)
# Les hébergeurs (Railway…) donnent souvent l'adresse sous la forme "mysql://…" :
# on précise le pilote PyMySQL et l'encodage utf8mb4 (accents, émojis) s'ils manquent.
if DATABASE_URL.startswith("mysql://"):
    DATABASE_URL = "mysql+pymysql://" + DATABASE_URL[len("mysql://"):]
if DATABASE_URL.startswith("mysql+pymysql://") and "charset=" not in DATABASE_URL:
    DATABASE_URL += ("&" if "?" in DATABASE_URL else "?") + "charset=utf8mb4"

# Clé secrète qui signe les jetons de connexion (JWT).
# En production : une longue chaîne aléatoire (python -c "import secrets; print(secrets.token_urlsafe(48))")
CLE_SECRETE = os.getenv("CLE_SECRETE", "a-changer-absolument-en-production")

# Durée de validité d'une connexion à l'admin (en heures)
DUREE_JETON_HEURES = int(os.getenv("DUREE_JETON_HEURES", "12"))

# Sites autorisés à appeler l'API (CORS), séparés par des virgules.
# Production : https://edithassona.com   |   Local : http://localhost:5173,http://127.0.0.1:5173
ORIGINES_AUTORISEES = [
    origine.strip()
    for origine in os.getenv("ORIGINES_AUTORISEES", "http://localhost:5173,http://127.0.0.1:5173").split(",")
    if origine.strip()
]

# Où sont rangées les images envoyées depuis l'admin
DOSSIER_UPLOADS = Path(os.getenv("DOSSIER_UPLOADS", str(DOSSIER_RACINE / "uploads")))
DOSSIER_UPLOADS.mkdir(parents=True, exist_ok=True)

# Taille maximale d'une image envoyée (en Mo)
TAILLE_MAX_IMAGE_MO = int(os.getenv("TAILLE_MAX_IMAGE_MO", "10"))

# Langues gérées par le site
LANGUES = ("fr", "en", "pt")
