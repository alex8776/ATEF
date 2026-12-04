"""
serveur.py — Le serveur de PRODUCTION : le site React ET l'API dans un seul conteneur

    /api/...                 → l'API (app/main.py), y compris les images : /api/uploads/...
    /sitemap.xml, /robots.txt, /llms.txt, /llms-full.txt → fabriqués à la demande (app/rendu.py)
    /assets/..., /fonts/...  → les fichiers du site construit (dossier DOSSIER_SITE)
    /admin...                → le panel admin (page React vide, jamais indexée)
    /fr/..., /en/..., /pt/...→ les pages du site, avec leur HTML complet pour les robots (app/rendu.py)
    /                        → redirection vers /fr, /en ou /pt (langue du navigateur)

En local, rien ne change : on lance toujours l'API seule avec
    uvicorn app.main:app --reload
et le site avec "npm run dev".
"""

from fastapi import FastAPI, Request
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import HTMLResponse, PlainTextResponse, RedirectResponse, Response
from fastapi.staticfiles import StaticFiles
from starlette.exceptions import HTTPException as StarletteHTTPException

from . import rendu
from .database import SessionLocale
from .main import app as api

# Le HTML des pages change dès qu'on modifie un texte dans l'admin : le navigateur doit
# toujours revérifier (les fichiers /assets, eux, sont mis en cache 1 an par nginx)
CACHE_HTML = {"Cache-Control": "no-cache"}


def avec_session(fonction, *arguments):
    """Ouvre une connexion à la base le temps d'appeler fonction(session, ...)."""
    with SessionLocale() as session:
        return fonction(session, *arguments)


async def page_du_site(requete: Request) -> Response:
    chemin = requete.url.path

    # Le panel admin : la page React vide, interdite aux moteurs de recherche
    if chemin == "/admin" or chemin.startswith("/admin/"):
        return HTMLResponse(rendu.html_admin(), headers={**CACHE_HTML, "X-Robots-Tag": "noindex, nofollow"})

    # 📘 run_in_threadpool : les lectures dans la base (SQLAlchemy) sont "bloquantes" ;
    # on les fait dans un fil à part pour que le serveur continue à répondre aux autres visiteurs.
    reponse = await run_in_threadpool(
        avec_session, rendu.repondre, chemin, dict(requete.query_params), requete.headers.get("accept-language")
    )
    if reponse.redirection:
        entetes = {"Vary": "Accept-Language"} if reponse.statut == 302 else {}
        return RedirectResponse(reponse.redirection, status_code=reponse.statut, headers=entetes)
    return HTMLResponse(reponse.contenu, status_code=reponse.statut, headers=CACHE_HTML)


class SiteReact(StaticFiles):
    """
    Sert les fichiers du site construit (JS, CSS, images, polices…).
    Une adresse qui n'est PAS un fichier (ex : /fr/a-propos) → page du site (app/rendu.py).
    """

    async def get_response(self, path, scope):
        # La page d'accueil et index.html passent par le rendu (jamais le modèle brut)
        # dist/seo/ : données internes du serveur, pas pour le public
        # (Sous Windows, Starlette donne "seo\donnees.json" : on remet des "/")
        chemin_fichier = path.replace("\\", "/")
        if chemin_fichier in ("", ".", "index.html") or chemin_fichier.startswith("seo/"):
            return await page_du_site(Request(scope))
        try:
            reponse = await super().get_response(path, scope)
        except StarletteHTTPException as erreur:
            if erreur.status_code != 404:
                raise
            reponse = None
        if reponse is None or reponse.status_code == 404:
            return await page_du_site(Request(scope))
        return reponse


# Application "racine" : pas de documentation ici (celle de l'API reste sur /api/docs)
app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)

app.mount("/api", api)


@app.get("/sitemap.xml", include_in_schema=False)
async def sitemap():
    xml = await run_in_threadpool(avec_session, rendu.sitemap)
    return Response(xml, media_type="application/xml", headers={"Cache-Control": "public, max-age=3600"})


@app.get("/robots.txt", include_in_schema=False)
async def robots():
    return PlainTextResponse(rendu.robots(), headers={"Cache-Control": "public, max-age=3600"})


@app.get("/llms.txt", include_in_schema=False)
async def llms():
    texte = await run_in_threadpool(avec_session, rendu.llms, False)
    return Response(texte, media_type="text/markdown; charset=utf-8", headers={"Cache-Control": "public, max-age=3600"})


@app.get("/llms-full.txt", include_in_schema=False)
async def llms_complet():
    texte = await run_in_threadpool(avec_session, rendu.llms, True)
    return Response(texte, media_type="text/markdown; charset=utf-8", headers={"Cache-Control": "public, max-age=3600"})


app.mount("/", SiteReact(directory=rendu.DOSSIER_SITE, html=True), name="site")
