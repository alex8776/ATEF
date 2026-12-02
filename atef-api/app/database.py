"""
database.py — Connexion à MySQL avec SQLAlchemy
"""

from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, sessionmaker

from .config import DATABASE_URL

# pool_pre_ping : vérifie que la connexion MySQL est encore vivante avant de l'utiliser
# (évite l'erreur "MySQL server has gone away" après une longue inactivité)
options = {"pool_pre_ping": True}
if DATABASE_URL.startswith("sqlite"):
    # SQLite (utilisé pour les tests) a besoin de cette option avec FastAPI
    options["connect_args"] = {"check_same_thread": False}

moteur = create_engine(DATABASE_URL, **options)
SessionLocale = sessionmaker(bind=moteur, autoflush=False, expire_on_commit=False)


class Base(DeclarativeBase):
    """Classe mère de tous les modèles (tables)."""


def obtenir_session():
    """Dépendance FastAPI : ouvre une session pour la requête, puis la ferme."""
    session = SessionLocale()
    try:
        yield session
    finally:
        session.close()
