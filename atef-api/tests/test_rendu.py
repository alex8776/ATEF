"""
Tests du rendu serveur (SEO / GEO) : HTML des pages, redirections, sitemap, robots, llms.txt.

Ils utilisent le site construit (dossier dist/ à la racine du dépôt) :
    npm run build      (à la racine)   puis   pytest -q   (dans atef-api)
Sans dist/, ces tests sont ignorés.
"""
import json
import os
import re
from pathlib import Path

import pytest

DIST = Path(__file__).resolve().parents[2] / "dist"
os.environ.setdefault("DOSSIER_SITE", str(DIST))

pytestmark = pytest.mark.skipif(not (DIST / "seo" / "donnees.json").is_file(), reason="lancer d'abord npm run build")

# test_api.py prépare la base de test (SQLite) et le compte admin
from tests.test_api import SessionLocale  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app.models import Admin  # noqa: E402
from app.securite import creer_jeton  # noqa: E402
from app.serveur import app  # noqa: E402

client = TestClient(app, follow_redirects=False)


def entetes():
    # Jeton fabriqué directement : test_api.py a bloqué les connexions (test de la limite d'essais)
    with SessionLocale() as session:
        admin = session.query(Admin).first()
        return {"Authorization": f"Bearer {creer_jeton(admin)}"}


def jsonld(page_html: str) -> list:
    bloc = re.search(r'<script type="application/ld\+json">(.*?)</script>', page_html).group(1)
    return json.loads(bloc)["@graph"]


@pytest.fixture(scope="module")
def article():
    corps = {
        "slug": "business-show-kinshasa",
        "publie": True,
        "date_publication": "2026-10-12",
        "image": "/uploads/show.webp",
        "traductions": {
            "fr": {"titre": "Business Show à Kinshasa", "resume": "Résumé FR", "contenu": "Intro.\n\n## Le programme\n\nTexte <b>gras</b>.", "alt_image": "Edith sur scène"},
            "en": {"titre": "Business Show in Kinshasa", "resume": "EN summary", "contenu": "Intro EN.", "meta_titre": "Kinshasa Business Show recap"},
        },
    }
    a = client.post("/api/admin/articles", json=corps, headers=entetes()).json()
    yield a
    client.delete(f"/api/admin/articles/{a['id']}", headers=entetes())


def test_racine_redirige_vers_la_langue_du_navigateur():
    r = client.get("/", headers={"Accept-Language": "pt-BR,pt;q=0.9,en;q=0.8"})
    assert r.status_code == 302 and r.headers["location"] == "/pt"
    assert client.get("/", headers={"Accept-Language": "de-DE"}).headers["location"] == "/fr"
    assert client.get("/").headers["location"] == "/fr"  # robot sans langue → français


def test_anciennes_adresses_et_slash_final():
    assert client.get("/a-propos?lang=en").headers["location"] == "/en/about"
    assert client.get("/a-propos").headers["location"] == "/fr/a-propos"
    assert client.get("/actualites").status_code == 301
    assert client.get("/fr/a-propos/").headers["location"] == "/fr/a-propos"


def test_anciennes_adresses_une_seule_redirection(article):
    """Chaque ancienne adresse va DIRECTEMENT à l'adresse finale (une seule 301, pas de chaîne)."""
    attendus = {
        "/a-propos": "/fr/a-propos",
        "/a-propos/": "/fr/a-propos",
        "/a-propos/?lang=en": "/en/about",
        "/a-propos/?lang=pt": "/pt/sobre",
        "/actualites/": "/fr/actualites",
        "/actualites/?lang=en": "/en/news",
        "/?lang=en": "/en",
        "/en/": "/en",
        # Articles : ancien lien avec le slug français → slug traduit directement
        "/actualites/business-show-kinshasa/?lang=en": "/en/news/business-show-in-kinshasa",
        "/en/news/business-show-kinshasa/": "/en/news/business-show-in-kinshasa",
        # Les autres paramètres (campagnes) sont gardés, "lang" est retiré
        "/a-propos/?lang=en&utm_source=whatsapp": "/en/about?utm_source=whatsapp",
    }
    for demandee, finale in attendus.items():
        r = client.get(demandee)
        assert (r.status_code, r.headers.get("location")) == (301, finale), demandee
        # L'adresse finale répond directement 200 (pas de 2e redirection)
        assert client.get(finale).status_code == 200, finale
    assert client.get("/page-inconnue/").status_code == 404


def test_page_a_propos_lisible_sans_javascript():
    r = client.get("/en/about")
    assert r.status_code == 200
    page = r.text
    assert '<html lang="en">' in page
    assert '<link rel="canonical" href="https://edithassona.com/en/about" />' in page
    assert 'hreflang="pt" href="https://edithassona.com/pt/sobre"' in page
    assert 'hreflang="x-default" href="https://edithassona.com/fr/a-propos"' in page
    # Le texte est dans le HTML (robots d'IA sans JavaScript), avec un seul h1
    assert page.count("<h1>") == 1 and "<main>" in page and "<footer>" in page
    types = [bloc["@type"] for bloc in jsonld(page)]
    assert {"Person", "WebSite", "ProfilePage", "BreadcrumbList"} <= set(types)
    assert page.count("<!-- SEO:DEBUT -->") == 0 and "<!-- CONTENU -->" not in page


def test_article_slugs_traduits_et_blogposting(article):
    r = client.get("/en/news/business-show-in-kinshasa")
    assert r.status_code == 200
    assert "<title>Kinshasa Business Show recap · " in r.text  # meta_titre utilisé
    assert "<h1>Business Show in Kinshasa</h1>" in r.text
    # Pas de version portugaise traduite → pas de hreflang "pt"
    assert '<link rel="alternate" hreflang="pt"' not in r.text and '<link rel="alternate" hreflang="fr"' in r.text
    billet = next(b for b in jsonld(r.text) if b["@type"] == "BlogPosting")
    assert billet["datePublished"] == "2026-10-12" and billet["author"]["name"] == "Edith Florence Assona"
    assert billet["image"] == "https://edithassona.com/api/uploads/show.webp"
    # Texte de l'admin échappé, intertitre "## " → <h2>
    fr = client.get("/fr/actualites/business-show-kinshasa").text
    assert "<h2>Le programme</h2>" in fr and "&lt;b&gt;gras&lt;/b&gt;" in fr and 'alt="Edith sur scène"' in fr
    # Slug français sous /en → redirection vers le slug anglais
    r = client.get("/en/news/business-show-kinshasa")
    assert r.status_code == 301 and r.headers["location"] == "/en/news/business-show-in-kinshasa"
    assert client.get("/fr/actualites/inexistant").status_code == 404


def test_pages_non_indexables():
    r = client.get("/fr/inconnue")
    assert r.status_code == 404 and "noindex" in r.text
    assert "noindex" in client.get("/pt/programa").text
    admin = client.get("/admin")
    assert admin.status_code == 200 and admin.headers["x-robots-tag"].startswith("noindex")
    assert client.get("/seo/donnees.json").status_code == 404


def test_sitemap_robots_llms(article):
    xml = client.get("/sitemap.xml").text
    assert "<loc>https://edithassona.com/pt/sobre</loc>" in xml
    assert "<loc>https://edithassona.com/en/news/business-show-in-kinshasa</loc>" in xml
    assert "/pt/noticias/business-show-kinshasa" not in xml  # pas traduit en portugais
    assert "<lastmod>" in xml and 'hreflang="x-default"' in xml
    robots = client.get("/robots.txt").text
    assert "User-agent: GPTBot" in robots and "User-agent: ClaudeBot" in robots
    assert "Disallow: /admin" in robots and "Sitemap: https://edithassona.com/sitemap.xml" in robots
    llms = client.get("/llms.txt")
    assert llms.headers["content-type"].startswith("text/markdown")
    assert "# Edith Florence Assona" in llms.text and "Business Show à Kinshasa" in llms.text
    assert "Le programme" in client.get("/llms-full.txt").text


def test_fichiers_du_site_toujours_servis():
    fichier = next((DIST / "assets").glob("index-*.js")).name
    r = client.get(f"/assets/{fichier}")
    assert r.status_code == 200 and "javascript" in r.headers["content-type"]
    assert client.get("/api/").json()["statut"] == "ok"
