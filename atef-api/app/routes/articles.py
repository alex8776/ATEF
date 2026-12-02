"""
articles.py — Les actualités (page /actualites)
"""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from ..database import obtenir_session
from ..models import Admin, Article
from ..schemas import ArticleEntree, ArticleSortie
from ..securite import admin_connecte

routeur = APIRouter(tags=["Actualités"])

ORDRE = (Article.date_publication.is_(None), Article.date_publication.desc(), Article.id.desc())


@routeur.get("/articles", response_model=list[ArticleSortie])
def liste_publique(session: Session = Depends(obtenir_session)):
    return session.scalars(select(Article).where(Article.publie.is_(True)).order_by(*ORDRE)).all()


@routeur.get("/articles/{slug}", response_model=ArticleSortie)
def lire_article(slug: str, session: Session = Depends(obtenir_session)):
    article = session.scalar(select(Article).where(Article.slug == slug, Article.publie.is_(True)))
    if article is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Article introuvable")
    return article


@routeur.get("/admin/articles", response_model=list[ArticleSortie])
def liste_admin(session: Session = Depends(obtenir_session), _admin: Admin = Depends(admin_connecte)):
    return session.scalars(select(Article).order_by(*ORDRE)).all()


def _enregistrer(session: Session, article: Article):
    try:
        session.commit()
    except IntegrityError:
        session.rollback()
        raise HTTPException(status.HTTP_409_CONFLICT, "Un autre article utilise déjà cette adresse (slug)")
    return article


@routeur.post("/admin/articles", response_model=ArticleSortie, status_code=status.HTTP_201_CREATED)
def creer(donnees: ArticleEntree, session: Session = Depends(obtenir_session), _admin: Admin = Depends(admin_connecte)):
    article = Article(**donnees.model_dump(mode="json", exclude={"date_publication"}), date_publication=donnees.date_publication)
    session.add(article)
    return _enregistrer(session, article)


def _trouver(session: Session, article_id: int) -> Article:
    article = session.get(Article, article_id)
    if article is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Article introuvable")
    return article


@routeur.put("/admin/articles/{article_id}", response_model=ArticleSortie)
def modifier(
    article_id: int,
    donnees: ArticleEntree,
    session: Session = Depends(obtenir_session),
    _admin: Admin = Depends(admin_connecte),
):
    article = _trouver(session, article_id)
    for champ, valeur in donnees.model_dump(mode="json", exclude={"date_publication"}).items():
        setattr(article, champ, valeur)
    article.date_publication = donnees.date_publication
    return _enregistrer(session, article)


@routeur.delete("/admin/articles/{article_id}", status_code=status.HTTP_204_NO_CONTENT)
def supprimer(article_id: int, session: Session = Depends(obtenir_session), _admin: Admin = Depends(admin_connecte)):
    session.delete(_trouver(session, article_id))
    session.commit()
