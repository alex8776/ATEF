"""
securite.py — Mots de passe (bcrypt) et jetons de connexion (JWT)
"""

from datetime import datetime, timedelta, timezone

import bcrypt
import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from .config import CLE_SECRETE, DUREE_JETON_HEURES
from .database import obtenir_session
from .models import Admin

ALGORITHME = "HS256"

# Lit l'en-tête "Authorization: Bearer <jeton>" envoyé par l'admin
lecteur_jeton = HTTPBearer(auto_error=False)


def hacher_mot_de_passe(mot_de_passe: str) -> str:
    return bcrypt.hashpw(mot_de_passe.encode(), bcrypt.gensalt()).decode()


def verifier_mot_de_passe(mot_de_passe: str, hash_enregistre: str) -> bool:
    try:
        return bcrypt.checkpw(mot_de_passe.encode(), hash_enregistre.encode())
    except ValueError:
        return False


def creer_jeton(admin: Admin) -> str:
    expiration = datetime.now(timezone.utc) + timedelta(hours=DUREE_JETON_HEURES)
    contenu = {"sub": str(admin.id), "email": admin.email, "exp": expiration}
    return jwt.encode(contenu, CLE_SECRETE, algorithm=ALGORITHME)


def admin_connecte(
    identifiants: HTTPAuthorizationCredentials | None = Depends(lecteur_jeton),
    session: Session = Depends(obtenir_session),
) -> Admin:
    """Dépendance à mettre sur toutes les routes réservées à l'admin."""
    erreur = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Connexion requise",
        headers={"WWW-Authenticate": "Bearer"},
    )
    if identifiants is None:
        raise erreur
    try:
        contenu = jwt.decode(identifiants.credentials, CLE_SECRETE, algorithms=[ALGORITHME])
        admin_id = int(contenu["sub"])
    except (jwt.PyJWTError, KeyError, ValueError):
        raise erreur

    admin = session.get(Admin, admin_id)
    if admin is None:
        raise erreur
    return admin
