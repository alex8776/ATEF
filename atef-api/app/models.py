"""
models.py — Les tables de la base de données

- admins      : les comptes qui peuvent se connecter à l'admin
- contenus    : les textes du site, un enregistrement par langue (fr, en, pt)
- parametres  : réglages communs (contacts, réseaux sociaux, images du site)
- evenements  : les événements (section "Dernier événement" de l'accueil)
- articles    : les actualités (page /actualites)

Les textes traduits sont rangés dans une colonne JSON "traductions" :
    {"fr": {"titre": "...", ...}, "en": {...}, "pt": {...}}
"""

import json
from datetime import date, datetime, timezone

from sqlalchemy import JSON, Boolean, Date, DateTime, Integer, String, Text
from sqlalchemy.dialects.mysql import LONGTEXT
from sqlalchemy.orm import Mapped, mapped_column
from sqlalchemy.types import TypeDecorator

from .database import Base


def maintenant():
    return datetime.now(timezone.utc)


class JSONOrdonne(TypeDecorator):
    """JSON rangé comme du texte, qui GARDE L'ORDRE des champs.

    Pourquoi ? Le type JSON de MySQL trie les clés des objets ({"titre", "chemin"} → {"chemin", "titre"}).
    Pour les textes du site, l'ordre compte : c'est celui des champs dans l'éditeur de l'admin,
    et l'admin compare les textes pour savoir s'il reste des modifications non enregistrées.
    (LONGTEXT sur MySQL : jusqu'à 4 Go ; TEXT sur SQLite pour les tests)
    """

    impl = Text
    cache_ok = True

    def load_dialect_impl(self, dialect):
        return dialect.type_descriptor(LONGTEXT() if dialect.name == "mysql" else Text())

    def process_bind_param(self, valeur, dialect):
        # Python → base : ensure_ascii=False garde les accents lisibles (é au lieu de é)
        return None if valeur is None else json.dumps(valeur, ensure_ascii=False)

    def process_result_value(self, valeur, dialect):
        # base → Python
        return None if valeur is None else json.loads(valeur)


class Admin(Base):
    __tablename__ = "admins"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    email: Mapped[str] = mapped_column(String(190), unique=True, index=True)
    mot_de_passe_hash: Mapped[str] = mapped_column(String(100))
    cree_le: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=maintenant)


class Contenu(Base):
    __tablename__ = "contenus"

    # "fr", "en" ou "pt"
    langue: Mapped[str] = mapped_column(String(5), primary_key=True)
    # Tous les textes de la langue (même forme que src/data/contenu.xx.js), dans l'ordre d'origine
    donnees: Mapped[dict] = mapped_column(JSONOrdonne)
    modifie_le: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=maintenant, onupdate=maintenant)


class Parametre(Base):
    __tablename__ = "parametres"

    cle: Mapped[str] = mapped_column(String(50), primary_key=True)
    valeur: Mapped[dict] = mapped_column(JSON)
    modifie_le: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=maintenant, onupdate=maintenant)


class Evenement(Base):
    __tablename__ = "evenements"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    lieu: Mapped[str] = mapped_column(String(120), default="")
    date_evenement: Mapped[date | None] = mapped_column(Date, nullable=True)
    image: Mapped[str | None] = mapped_column(String(300), nullable=True)
    # Où mène le bouton "Consulter" (page du site ou lien externe)
    lien: Mapped[str | None] = mapped_column(String(300), nullable=True)
    publie: Mapped[bool] = mapped_column(Boolean, default=True)
    # {"fr": {"titre": "...", "description": "..."}, "en": {...}, "pt": {...}}
    traductions: Mapped[dict] = mapped_column(JSON)
    cree_le: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=maintenant)
    modifie_le: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=maintenant, onupdate=maintenant)


class Article(Base):
    __tablename__ = "articles"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    # Morceau d'adresse : /actualites/mon-article
    slug: Mapped[str] = mapped_column(String(190), unique=True, index=True)
    date_publication: Mapped[date | None] = mapped_column(Date, nullable=True)
    image: Mapped[str | None] = mapped_column(String(300), nullable=True)
    publie: Mapped[bool] = mapped_column(Boolean, default=False)
    # {"fr": {"titre": "...", "resume": "...", "contenu": "..."}, "en": {...}, "pt": {...}}
    traductions: Mapped[dict] = mapped_column(JSON)
    cree_le: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=maintenant)
    modifie_le: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=maintenant, onupdate=maintenant)
