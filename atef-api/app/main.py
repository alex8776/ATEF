"""
main.py — Point d'entrée de l'API ATEF

Lancer en local :
    uvicorn app.main:app --reload
Documentation interactive (pour tester les routes) :
    http://localhost:8000/docs
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from .config import DOSSIER_UPLOADS, ORIGINES_AUTORISEES
from .database import Base, moteur
from .routes import articles, auth, evenements, images, site

# Crée les tables dans MySQL si elles n'existent pas encore
# (la base elle-même, "atef", doit avoir été créée avant — voir README)
Base.metadata.create_all(moteur)

app = FastAPI(title="API ATEF", description="API du site et du panel admin ATEF", version="1.0.0")

# CORS : autorise le site (GitHub Pages, localhost…) à appeler l'API
app.add_middleware(
    CORSMiddleware,
    allow_origins=ORIGINES_AUTORISEES,
    allow_credentials=False,
    allow_methods=["GET", "POST", "PUT", "DELETE"],
    allow_headers=["Authorization", "Content-Type"],
)

app.include_router(auth.routeur)
app.include_router(site.routeur)
app.include_router(evenements.routeur)
app.include_router(articles.routeur)
app.include_router(images.routeur)

# Les images envoyées depuis l'admin sont servies à l'adresse /uploads/...
app.mount("/uploads", StaticFiles(directory=DOSSIER_UPLOADS), name="uploads")


@app.get("/", tags=["Santé"])
def accueil():
    return {"api": "ATEF", "statut": "ok"}
