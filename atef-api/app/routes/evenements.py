"""
evenements.py — Les événements (section "Dernier événement" de l'accueil)
"""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..database import obtenir_session
from ..models import Admin, Evenement
from ..schemas import EvenementEntree, EvenementSortie
from ..securite import admin_connecte

routeur = APIRouter(tags=["Événements"])

# Les plus récents d'abord ; ceux sans date à la fin
ORDRE = (Evenement.date_evenement.is_(None), Evenement.date_evenement.desc(), Evenement.id.desc())


@routeur.get("/evenements", response_model=list[EvenementSortie])
def liste_publique(session: Session = Depends(obtenir_session)):
    """Public : seulement les événements publiés."""
    return session.scalars(select(Evenement).where(Evenement.publie.is_(True)).order_by(*ORDRE)).all()


@routeur.get("/admin/evenements", response_model=list[EvenementSortie])
def liste_admin(session: Session = Depends(obtenir_session), _admin: Admin = Depends(admin_connecte)):
    return session.scalars(select(Evenement).order_by(*ORDRE)).all()


@routeur.post("/admin/evenements", response_model=EvenementSortie, status_code=status.HTTP_201_CREATED)
def creer(donnees: EvenementEntree, session: Session = Depends(obtenir_session), _admin: Admin = Depends(admin_connecte)):
    evenement = Evenement(**donnees.model_dump(mode="json", exclude={"date_evenement"}), date_evenement=donnees.date_evenement)
    session.add(evenement)
    session.commit()
    return evenement


def _trouver(session: Session, evenement_id: int) -> Evenement:
    evenement = session.get(Evenement, evenement_id)
    if evenement is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Événement introuvable")
    return evenement


@routeur.put("/admin/evenements/{evenement_id}", response_model=EvenementSortie)
def modifier(
    evenement_id: int,
    donnees: EvenementEntree,
    session: Session = Depends(obtenir_session),
    _admin: Admin = Depends(admin_connecte),
):
    evenement = _trouver(session, evenement_id)
    for champ, valeur in donnees.model_dump(mode="json", exclude={"date_evenement"}).items():
        setattr(evenement, champ, valeur)
    evenement.date_evenement = donnees.date_evenement
    session.commit()
    return evenement


@routeur.delete("/admin/evenements/{evenement_id}", status_code=status.HTTP_204_NO_CONTENT)
def supprimer(evenement_id: int, session: Session = Depends(obtenir_session), _admin: Admin = Depends(admin_connecte)):
    session.delete(_trouver(session, evenement_id))
    session.commit()
