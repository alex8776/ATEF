"""
articles.py — Les actualités (pages /fr/actualites, /en/news, /pt/noticias)

Chaque article a une adresse (slug) par langue : voir app/slugs.py
"""

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from ..config import LANGUES
from ..database import obtenir_session
from ..models import Admin, Article
from ..schemas import ArticleEntree, ArticleSortie, CodeLangue
from ..securite import admin_connecte
from ..slugs import slug_deja_pris, traductions_completees, trouver_article

routeur = APIRouter(tags=["Actualités"])

ORDRE = (Article.date_publication.is_(None), Article.date_publication.desc(), Article.id.desc())


@routeur.get("/articles", response_model=list[ArticleSortie])
def liste_publique(session: Session = Depends(obtenir_session)):
    return session.scalars(select(Article).where(Article.publie.is_(True)).order_by(*ORDRE)).all()


@routeur.get("/articles/{slug}", response_model=ArticleSortie)
def lire_article(slug: str, langue: CodeLangue = Query("fr"), session: Session = Depends(obtenir_session)):
    """Un article publié, à partir de son slug DANS LA LANGUE indiquée (?langue=en).
    Si ce slug est celui d'une AUTRE langue (ancien lien, slug changé…), on renvoie quand même
    l'article : la page du site corrige alors l'adresse."""
    article = trouver_article(session, langue, slug)
    for autre_langue in LANGUES:
        if article is None:
            article = trouver_article(session, autre_langue, slug)
    if article is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Article introuvable")
    return article


@routeur.get("/admin/articles", response_model=list[ArticleSortie])
def liste_admin(session: Session = Depends(obtenir_session), _admin: Admin = Depends(admin_connecte)):
    return session.scalars(select(Article).order_by(*ORDRE)).all()


def _enregistrer(session: Session, article: Article):
    # Slugs anglais/portugais vides → fabriqués à partir des titres traduits
    article.traductions = traductions_completees(article)
    langue = slug_deja_pris(session, article)
    if langue:
        session.rollback()
        raise HTTPException(
            status.HTTP_409_CONFLICT,
            f"Un autre article utilise déjà cette adresse en {langue.upper()} : change le slug de cette langue",
        )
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
