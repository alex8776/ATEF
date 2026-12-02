"""
site.py — Les textes du site (3 langues) et les paramètres communs

Fonctionnement :
- Tant que l'admin n'a rien modifié, la base est vide et le site affiche
  les textes écrits dans src/data/contenu.xx.js.
- Quand l'admin enregistre une langue, ses textes sont stockés ici
  et remplacent ceux des fichiers.
"""

from fastapi import APIRouter, Body, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..config import LANGUES
from ..database import obtenir_session
from ..models import Admin, Contenu, Parametre
from ..schemas import ParametresSite
from ..securite import admin_connecte

routeur = APIRouter(tags=["Textes et paramètres"])

CLE_PARAMETRES = "site"


@routeur.get("/site")
def lire_site(session: Session = Depends(obtenir_session)):
    """Public : tout ce que le site a besoin de charger au démarrage."""
    contenus = {langue: None for langue in LANGUES}
    for contenu in session.scalars(select(Contenu)):
        contenus[contenu.langue] = contenu.donnees

    parametre = session.get(Parametre, CLE_PARAMETRES)
    return {"contenus": contenus, "parametres": parametre.valeur if parametre else None}


def _verifier_langue(langue: str):
    if langue not in LANGUES:
        raise HTTPException(status.HTTP_404_NOT_FOUND, f"Langue inconnue : {langue}")


@routeur.put("/admin/contenus/{langue}")
def enregistrer_contenu(
    langue: str,
    donnees: dict = Body(...),
    session: Session = Depends(obtenir_session),
    _admin: Admin = Depends(admin_connecte),
):
    _verifier_langue(langue)
    contenu = session.get(Contenu, langue)
    if contenu is None:
        contenu = Contenu(langue=langue, donnees=donnees)
    else:
        contenu.donnees = donnees
    session.add(contenu)
    session.commit()
    return {"langue": langue, "donnees": contenu.donnees}


@routeur.delete("/admin/contenus/{langue}", status_code=status.HTTP_204_NO_CONTENT)
def reinitialiser_contenu(
    langue: str,
    session: Session = Depends(obtenir_session),
    _admin: Admin = Depends(admin_connecte),
):
    """Efface les textes modifiés : le site revient aux textes d'origine (fichiers)."""
    _verifier_langue(langue)
    contenu = session.get(Contenu, langue)
    if contenu is not None:
        session.delete(contenu)
        session.commit()


@routeur.put("/admin/parametres")
def enregistrer_parametres(
    parametres: ParametresSite,
    session: Session = Depends(obtenir_session),
    _admin: Admin = Depends(admin_connecte),
):
    valeur = parametres.model_dump()
    parametre = session.get(Parametre, CLE_PARAMETRES)
    if parametre is None:
        parametre = Parametre(cle=CLE_PARAMETRES, valeur=valeur)
    else:
        parametre.valeur = valeur
    session.add(parametre)
    session.commit()
    return valeur
