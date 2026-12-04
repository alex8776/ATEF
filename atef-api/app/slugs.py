"""
slugs.py — Les adresses lisibles des articles, une par langue

    /fr/actualites/mon-article
    /en/news/my-article
    /pt/noticias/o-meu-artigo

Où sont rangés les slugs ?
  - français : colonne "slug" de la table articles (comme avant : rien ne change pour les anciens articles)
  - anglais / portugais : dans le JSON "traductions" → traductions["en"]["slug"]
    S'il est vide, on le fabrique à partir du titre de la langue, sinon on reprend le slug français.
"""

import re
import unicodedata

from sqlalchemy import select, update
from sqlalchemy.orm import Session

from .config import LANGUES
from .models import Article


def creer_slug(texte: str) -> str:
    """'A21 Business Show à Kinshasa !' → 'a21-business-show-a-kinshasa'"""
    # NFKD sépare les lettres de leurs accents ("é" → "e" + accent), puis on enlève les accents
    sans_accents = unicodedata.normalize("NFKD", texte or "").encode("ascii", "ignore").decode("ascii")
    slug = re.sub(r"[^a-z0-9]+", "-", sans_accents.lower()).strip("-")
    return slug[:80].strip("-")


def slug_article(article: Article, langue: str) -> str:
    """Le slug d'un article dans une langue (français par défaut)."""
    if langue != "fr":
        slug = ((article.traductions or {}).get(langue) or {}).get("slug") or ""
        if slug:
            return slug
    return article.slug


def traductions_completees(article: Article) -> dict:
    """Renvoie une COPIE des traductions où les slugs anglais et portugais vides sont remplis
    (titre traduit, sinon slug français). Le slug français est recopié dans
    traductions["fr"]["slug"] pour que tout soit au même endroit."""
    traductions = {langue: dict(texte or {}) for langue, texte in (article.traductions or {}).items()}
    for langue in LANGUES:
        texte = traductions.setdefault(langue, {})
        if langue == "fr":
            texte["slug"] = article.slug
        elif not texte.get("slug"):
            texte["slug"] = creer_slug(texte.get("titre", "")) or article.slug
    return traductions


def slug_deja_pris(session: Session, article: Article) -> str | None:
    """Renvoie la langue où un AUTRE article utilise déjà le même slug (sinon None)."""
    autres = session.scalars(select(Article).where(Article.id != article.id) if article.id else select(Article)).all()
    for langue in LANGUES:
        slug = slug_article(article, langue)
        if any(slug_article(autre, langue) == slug for autre in autres):
            return langue
    return None


def trouver_article(session: Session, langue: str, slug: str, publie_seulement: bool = True) -> Article | None:
    """L'article dont le slug, dans cette langue, est "slug"."""
    requete = select(Article)
    if publie_seulement:
        requete = requete.where(Article.publie.is_(True))
    # Il y a peu d'articles : on les parcourt simplement (le slug anglais/portugais est dans le JSON)
    for article in session.scalars(requete):
        if slug_article(article, langue) == slug:
            return article
    return None


def migrer_slugs(session: Session) -> int:
    """Migration des données, lancée au démarrage de l'API : donne des slugs anglais et
    portugais aux articles qui n'en ont pas encore (articles créés avant cette version).
    Sans danger : ne touche pas aux slugs déjà remplis, et peut tourner autant de fois qu'on veut.
    La date "modifié le" de l'article est conservée (sinon tous paraîtraient "mis à jour aujourd'hui")."""
    articles = session.scalars(select(Article).order_by(Article.id)).all()
    # Slugs déjà utilisés, par langue (pour éviter que deux articles aient la même adresse)
    pris = {langue: set() for langue in LANGUES}
    a_migrer = []
    for article in articles:
        complet = all(((article.traductions or {}).get(langue) or {}).get("slug") for langue in LANGUES)
        if complet:
            for langue in LANGUES:
                pris[langue].add(slug_article(article, langue))
        else:
            a_migrer.append(article)

    for article in a_migrer:
        # Copie : on ne modifie pas l'objet "article" lui-même (sinon SQLAlchemy l'enregistrerait
        # à son tour, en changeant la date de modification)
        traductions = traductions_completees(article)
        for langue in LANGUES:
            if langue != "fr" and traductions[langue]["slug"] in pris[langue]:
                traductions[langue]["slug"] = f"{traductions[langue]['slug']}-{article.id}"
            pris[langue].add(traductions[langue]["slug"])
        # UPDATE direct : modifie_le = lui-même → la date de modification ne bouge pas
        session.execute(
            update(Article)
            .where(Article.id == article.id)
            .values(traductions=traductions, modifie_le=Article.modifie_le)
            .execution_options(synchronize_session=False)
        )
    if a_migrer:
        session.commit()
    return len(a_migrer)
