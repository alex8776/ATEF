"""
serveur.py — Le serveur de PRODUCTION : le site React ET l'API dans un seul conteneur

    /api/...   → l'API (app/main.py), y compris les images : /api/uploads/...
    /...       → le site React construit (dossier DOSSIER_SITE, /app/site dans Docker)

En local, rien ne change : on lance toujours l'API seule avec
    uvicorn app.main:app --reload
et le site avec "npm run dev".
"""

import os
from pathlib import Path

from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from starlette.exceptions import HTTPException as StarletteHTTPException

from .main import app as api

DOSSIER_SITE = Path(os.getenv("DOSSIER_SITE", "/app/site"))


class SiteReact(StaticFiles):
    """
    Sert les fichiers du site :
      1. le fichier demandé s'il existe (JS, CSS, images…)
      2. la page HTML créée au build (a-propos/index.html, actualites/<article>/index.html…)
      3. sinon index.html : React Router affiche la bonne page (ex : /admin)
    """

    async def get_response(self, path, scope):
        try:
            reponse = await super().get_response(path, scope)
        except StarletteHTTPException as erreur:
            if erreur.status_code != 404:
                raise
            reponse = None
        if reponse is None or reponse.status_code == 404:
            return await super().get_response("index.html", scope)
        return reponse


# Application "racine" : pas de documentation ici (celle de l'API reste sur /api/docs)
app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)

app.mount("/api", api)
app.mount("/", SiteReact(directory=DOSSIER_SITE, html=True), name="site")
