"""
schemas.py — La forme des données qui entrent et sortent de l'API (Pydantic)

Pydantic vérifie automatiquement ce que l'admin envoie :
mauvais type, champ trop long, langue inconnue… → erreur 422 avec le détail.
"""

from datetime import date, datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

CodeLangue = Literal["fr", "en", "pt"]


# ---------- Connexion ----------
class Connexion(BaseModel):
    email: str = Field(max_length=190)
    mot_de_passe: str = Field(max_length=200)


class Jeton(BaseModel):
    jeton: str
    email: str


class AdminSortie(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    email: str


class ChangementMotDePasse(BaseModel):
    ancien: str
    nouveau: str = Field(min_length=8, max_length=200)


# ---------- Paramètres communs (footer, réseaux, images du site) ----------
class Contacts(BaseModel):
    email: str = Field("", max_length=190)
    telephone: str = Field("", max_length=60)
    whatsapp: str = Field("", max_length=30)  # chiffres uniquement, avec l'indicatif : 243810000000


class ReseauSocial(BaseModel):
    reseau: Literal["facebook", "instagram", "linkedin", "youtube", "tiktok", "x"]
    url: str = Field(max_length=300)


class ParametresSite(BaseModel):
    contacts: Contacts = Contacts()
    reseauxSociaux: list[ReseauSocial] = []
    # Images du site remplacées depuis l'admin : {"portraitAccueil": "/uploads/xxx.webp", ...}
    # null (None) = on garde l'image d'origine
    images: dict[str, str | None] = {}


# ---------- Événements ----------
class TexteEvenement(BaseModel):
    titre: str = Field("", max_length=200)
    description: str = Field("", max_length=3000)
    # Texte alternatif de l'image (lu par Google Images et les lecteurs d'écran)
    alt_image: str = Field("", max_length=200)


class EvenementEntree(BaseModel):
    lieu: str = Field("", max_length=120)
    date_evenement: date | None = None
    image: str | None = Field(None, max_length=300)
    lien: str | None = Field(None, max_length=300)
    publie: bool = True
    traductions: dict[CodeLangue, TexteEvenement]

    @field_validator("traductions")
    @classmethod
    def titre_francais_obligatoire(cls, valeur):
        if "fr" not in valeur or not valeur["fr"].titre.strip():
            raise ValueError("Le titre en français est obligatoire")
        return valeur


class EvenementSortie(EvenementEntree):
    model_config = ConfigDict(from_attributes=True)
    id: int
    cree_le: datetime
    modifie_le: datetime


# ---------- Articles (actualités) ----------
class TexteArticle(BaseModel):
    titre: str = Field("", max_length=200)
    resume: str = Field("", max_length=600)
    contenu: str = Field("", max_length=50000)
    # ---- Référencement (tous facultatifs : vides = valeurs automatiques) ----
    # Adresse dans cette langue : /en/news/<slug>. Vide = fabriquée à partir du titre.
    # (Pour le français, c'est le champ "slug" de l'article qui compte.)
    slug: str = Field("", max_length=190, pattern=r"^$|^[a-z0-9]+(?:-[a-z0-9]+)*$")
    # Titre et description affichés par Google. Vides = titre et résumé de l'article.
    meta_titre: str = Field("", max_length=120)
    meta_description: str = Field("", max_length=300)
    # Texte alternatif de l'image principale
    alt_image: str = Field("", max_length=200)


class ArticleEntree(BaseModel):
    # Slug FRANÇAIS — lettres minuscules, chiffres et tirets : "a21-business-show-kinshasa"
    slug: str = Field(min_length=2, max_length=190, pattern=r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
    date_publication: date | None = None
    image: str | None = Field(None, max_length=300)
    publie: bool = False
    traductions: dict[CodeLangue, TexteArticle]

    @field_validator("traductions")
    @classmethod
    def titre_francais_obligatoire(cls, valeur):
        if "fr" not in valeur or not valeur["fr"].titre.strip():
            raise ValueError("Le titre en français est obligatoire")
        return valeur


class ArticleSortie(ArticleEntree):
    model_config = ConfigDict(from_attributes=True)
    id: int
    cree_le: datetime
    modifie_le: datetime


# ---------- Images ----------
class ImageSortie(BaseModel):
    nom: str
    url: str  # chemin à enregistrer dans les événements/articles : /uploads/xxx.webp
    taille: int  # en octets
    modifie_le: datetime
