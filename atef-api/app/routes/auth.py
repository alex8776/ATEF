"""
auth.py — Connexion à l'admin
"""

import time
from collections import defaultdict

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..database import obtenir_session
from ..models import Admin
from ..schemas import AdminSortie, ChangementMotDePasse, Connexion, Jeton
from ..securite import admin_connecte, creer_jeton, hacher_mot_de_passe, verifier_mot_de_passe

routeur = APIRouter(prefix="/auth", tags=["Connexion"])

# Protection simple contre les essais de mots de passe en rafale :
# 5 échecs maximum par adresse IP sur 15 minutes.
ESSAIS_MAX = 5
FENETRE_SECONDES = 15 * 60
_echecs: dict[str, list[float]] = defaultdict(list)


def _trop_d_essais(ip: str) -> bool:
    limite = time.time() - FENETRE_SECONDES
    _echecs[ip] = [moment for moment in _echecs[ip] if moment > limite]
    return len(_echecs[ip]) >= ESSAIS_MAX


@routeur.post("/connexion", response_model=Jeton)
def connexion(donnees: Connexion, requete: Request, session: Session = Depends(obtenir_session)):
    ip = requete.client.host if requete.client else "inconnue"
    if _trop_d_essais(ip):
        raise HTTPException(status.HTTP_429_TOO_MANY_REQUESTS, "Trop d'essais. Réessaie dans 15 minutes.")

    admin = session.scalar(select(Admin).where(Admin.email == donnees.email.strip().lower()))
    if admin is None or not verifier_mot_de_passe(donnees.mot_de_passe, admin.mot_de_passe_hash):
        _echecs[ip].append(time.time())
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Email ou mot de passe incorrect")

    _echecs.pop(ip, None)
    return Jeton(jeton=creer_jeton(admin), email=admin.email)


@routeur.get("/moi", response_model=AdminSortie)
def moi(admin: Admin = Depends(admin_connecte)):
    """Permet à l'admin de vérifier que sa connexion est toujours valide."""
    return admin


@routeur.put("/mot-de-passe", status_code=status.HTTP_204_NO_CONTENT)
def changer_mot_de_passe(
    donnees: ChangementMotDePasse,
    admin: Admin = Depends(admin_connecte),
    session: Session = Depends(obtenir_session),
):
    if not verifier_mot_de_passe(donnees.ancien, admin.mot_de_passe_hash):
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "L'ancien mot de passe est incorrect")
    admin.mot_de_passe_hash = hacher_mot_de_passe(donnees.nouveau)
    session.add(admin)
    session.commit()
