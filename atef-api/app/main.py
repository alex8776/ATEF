"""
main.py — Point d'entrée de l'API ATEF

Lancer en local :
    uvicorn app.main:app --reload
Documentation interactive (pour tester les routes) :
    http://localhost:8000/docs
"""

import logging

from fastapi import FastAPI, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from .config import DOSSIER_UPLOADS, ORIGINES_AUTORISEES
from .database import Base, SessionLocale, moteur
from .routes import articles, auth, evenements, images, site
from .slugs import migrer_slugs

# Crée les tables dans MySQL si elles n'existent pas encore
# (la base elle-même, "atef", doit avoir été créée avant — voir README)
Base.metadata.create_all(moteur)

# Migration des données (sans changer la structure des tables) : slugs anglais/portugais
# des articles créés avant la version "SEO". Ne fait rien si tout est déjà à jour.
with SessionLocale() as session_migration:
    nombre = migrer_slugs(session_migration)
    if nombre:
        logging.getLogger("atef").warning("Migration SEO : slugs traduits ajoutés à %s article(s)", nombre)

app = FastAPI(title="API ATEF", description="API du site et du panel admin ATEF", version="1.0.0")

# CORS : en production, le site et l'API sont sur le MÊME domaine (https://edithassona.com/api),
# donc le CORS ne sert presque pas. On le limite quand même à ORIGINES_AUTORISEES
# (https://edithassona.com en production, http://localhost:5173 en local).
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


# Rapports CSP : le navigateur signale ici ce que la "Content-Security-Policy" (nginx/securite.conf)
# aurait bloqué. Pendant la phase "Report-Only", on lit ces lignes avec :
#     docker compose logs api | grep "CSP :"
# Quand plus rien n'est signalé, la CSP peut passer en mode "bloquant".
journal_csp = logging.getLogger("atef.csp")


@app.post("/csp-rapport", status_code=204, include_in_schema=False)
async def rapport_csp(requete: Request):
    corps = await requete.body()
    # On ne garde que le début : un rapport fait quelques centaines d'octets
    journal_csp.warning("CSP : %s", corps[:2000].decode("utf-8", errors="replace"))
    return Response(status_code=204)
