"""
rendu.py — Le HTML de chaque page, écrit PAR LE SERVEUR (SEO et GEO)

Pourquoi ? Le site est une application React : sans ce module, le HTML envoyé est vide
(<div id="root"></div>) et c'est le JavaScript qui dessine la page. Google sait lancer
le JavaScript, mais la plupart des robots d'IA (ChatGPT, Claude, Perplexity…) et des
aperçus de liens (WhatsApp, Facebook…) NE le lancent PAS : ils ne verraient rien.

Pour chaque adresse, le serveur part de index.html (le site construit) et y écrit :
  - dans <head> : titre, description, canonical, hreflang, Open Graph, Twitter, JSON-LD
  - dans <div id="root"> : le texte principal de la page (titres, paragraphes, images, liens)
React remplace ce texte par le vrai site dès qu'il démarre : les visiteurs ne voient pas
de différence, les robots lisent tout sans JavaScript.

Il produit aussi : sitemap.xml, robots.txt, llms.txt et llms-full.txt (toujours à jour :
ils sont fabriqués à chaque demande à partir de la base).

Les textes viennent de :
  - dist/seo/donnees.json : textes par défaut, adresses traduites, images (scripts/exporter-seo.js)
  - la base : textes modifiés dans l'admin, articles, événements, réseaux sociaux
"""

import html
import json
import os
import re
from dataclasses import dataclass, field
from functools import lru_cache
from pathlib import Path
from urllib.parse import urlencode

from sqlalchemy import select
from sqlalchemy.orm import Session

from .models import Article, Contenu, Evenement, Parametre
from .slugs import slug_article, trouver_article

DOSSIER_SITE = Path(os.getenv("DOSSIER_SITE", "/app/site"))

# Images de l'admin : enregistrées "/uploads/xxx.webp", servies à "/api/uploads/xxx.webp"
PREFIXE_API = "/api"

# Robots d'IA autorisés explicitement dans robots.txt (GEO)
#   GPTBot / OAI-SearchBot / ChatGPT-User → ChatGPT     ClaudeBot / Claude-SearchBot / Claude-User → Claude
#   PerplexityBot / Perplexity-User → Perplexity        Google-Extended → Gemini (Google)
#   Applebot-Extended → Apple Intelligence              Bingbot → Bing et Copilot (et la recherche de ChatGPT)
ROBOTS_IA = [
    "GPTBot", "OAI-SearchBot", "ChatGPT-User",
    "ClaudeBot", "Claude-SearchBot", "Claude-User",
    "PerplexityBot", "Perplexity-User",
    "Google-Extended", "Applebot-Extended", "Bingbot",
]

# Format des langues pour Open Graph (Facebook, WhatsApp…)
LOCALES = {"fr": "fr_FR", "en": "en_GB", "pt": "pt_PT"}

# Image de partage par défaut (public/og-image.jpg, 1200 × 630)
IMAGE_PARTAGE = "/og-image.jpg"

# Grande image du haut de page à précharger (le "LCP" de Lighthouse) :
# même "sizes" que l'<img> dans le composant React
PRECHARGEMENTS = {
    "accueil": ("portraitAccueil", "(max-width: 768px) 480px, (max-width: 1024px) 600px, 640px"),
    "aPropos": ("portraitAPropos", "(max-width: 768px) 90vw, (max-width: 1024px) 300px, 400px"),
}


# =============================================================
# Les fichiers du site construit
# =============================================================

@lru_cache
def donnees_site() -> dict:
    """dist/seo/donnees.json (lu une seule fois, puis gardé en mémoire)."""
    return json.loads((DOSSIER_SITE / "seo" / "donnees.json").read_text(encoding="utf-8"))


@lru_cache
def gabarit() -> str:
    """dist/index.html : le modèle de toutes les pages."""
    return (DOSSIER_SITE / "index.html").read_text(encoding="utf-8")


def site_disponible() -> bool:
    return (DOSSIER_SITE / "index.html").is_file() and (DOSSIER_SITE / "seo" / "donnees.json").is_file()


def url_site() -> str:
    return donnees_site()["urlSite"]


def langues() -> list[str]:
    return donnees_site()["langues"]


def e(texte) -> str:
    """Échappe les caractères spéciaux HTML (< > & " ') : un texte ne peut jamais devenir du code."""
    return html.escape(str(texte if texte is not None else ""), quote=True)


# =============================================================
# Les adresses (même logique que src/data/adresses.js)
# =============================================================

def adresse(page: str, langue: str, slug: str = "") -> str:
    """adresse("aPropos", "en") → "/en/about" ; adresse("article", "pt", "x") → "/pt/noticias/x" """
    segments = donnees_site()["segments"]
    if page == "article":
        return f"/{langue}/{segments['actualites'][langue]}/{slug}"
    segment = segments.get(page, {}).get(langue, "")
    return f"/{langue}/{segment}" if segment else f"/{langue}"


def lire_adresse(chemin: str) -> dict | None:
    """"/en/news/x" → {"langue": "en", "page": "article", "slug": "x"} ; inconnue → None"""
    morceaux = chemin.strip("/").split("/")
    langue = morceaux[0]
    segment = morceaux[1] if len(morceaux) > 1 else ""
    slug = morceaux[2] if len(morceaux) > 2 else ""
    if langue not in langues() or len(morceaux) > 3:
        return None
    segments = donnees_site()["segments"]
    page = next((nom for nom, traductions in segments.items() if traductions[langue] == segment), None)
    if page is None:
        return None
    if slug:
        return {"langue": langue, "page": "article", "slug": slug} if page == "actualites" else None
    return {"langue": langue, "page": page, "slug": ""}


def localiser_chemin(chemin: str, langue: str) -> str:
    """Lien interne écrit "à l'ancienne" ("/a-propos") → adresse dans la langue ("/en/about").
    Les liens externes (https://, mailto:…) ne changent pas."""
    if not chemin or not chemin.startswith("/") or chemin.startswith("//"):
        return chemin
    base, suite = re.match(r"^([^?#]*)(.*)$", chemin).groups()
    infos = lire_adresse(base)
    if infos:
        if infos["langue"] == langue:
            return chemin
        if infos["page"] == "article":
            return adresse("article", langue, infos["slug"]) + suite
        return adresse(infos["page"], langue) + suite
    segment, slug = (base.strip("/").split("/") + [""])[:2]
    segments = donnees_site()["segments"]
    page = next((nom for nom, traductions in segments.items() if traductions["fr"] == segment), None)
    if page is None:
        return chemin
    if slug:
        return adresse("article", langue, slug) + suite if page == "actualites" else chemin
    return adresse(page, langue) + suite


def url_complete(chemin: str) -> str:
    return url_site() + chemin


def url_image(chemin: str | None, absolue: bool = False) -> str | None:
    """Image de l'admin ("/uploads/x.webp") ou du site ("/assets/x.webp") → adresse utilisable."""
    if not chemin:
        return None
    if re.match(r"^https?://", chemin):
        return chemin
    if chemin.startswith("/uploads/"):
        chemin = PREFIXE_API + chemin
    return url_complete(chemin) if absolue else chemin


# =============================================================
# Les textes : ceux du code + ceux modifiés dans l'admin
# =============================================================

def fusionner(base, remplacement):
    """Même règle que src/utils/fusion.js : l'admin remplace, le code complète les trous."""
    if remplacement is None:
        return base
    if not isinstance(base, dict) or not isinstance(remplacement, dict):
        return remplacement
    resultat = dict(base)
    for cle, valeur in remplacement.items():
        resultat[cle] = fusionner(base.get(cle), valeur)
    return resultat


def textes(session: Session, langue: str) -> dict:
    contenu = session.get(Contenu, langue)
    return fusionner(donnees_site()["contenus"][langue], contenu.donnees if contenu else None)


def parametres(session: Session) -> dict:
    parametre = session.get(Parametre, "site")
    return parametre.valeur if parametre else {}


def image_site(params: dict, cle: str) -> tuple[str | None, str]:
    """(src, srcset) d'une image du site : celle choisie dans l'admin, sinon celle d'origine."""
    choisie = (params.get("images") or {}).get(cle)
    if choisie:
        return url_image(choisie), ""
    origine = donnees_site()["images"].get(cle) or {}
    return origine.get("src"), origine.get("srcset", "")


def texte_simple(paragraphe) -> str:
    """Un paragraphe est un texte, ou une liste de morceaux ("texte" ou {"texte", "lien"})."""
    if isinstance(paragraphe, list):
        return "".join(m if isinstance(m, str) else m.get("texte", "") for m in paragraphe)
    return str(paragraphe or "")


def paragraphe_html(paragraphe, langue: str) -> str:
    if not isinstance(paragraphe, list):
        return f"<p>{e(paragraphe)}</p>"
    morceaux = []
    for morceau in paragraphe:
        if isinstance(morceau, str):
            morceaux.append(e(morceau))
        else:
            lien = localiser_chemin(morceau.get("lien", ""), langue)
            morceaux.append(f'<a href="{e(lien)}">{e(morceau.get("texte", ""))}</a>')
    return f"<p>{''.join(morceaux)}</p>"


def blocs_article(texte: str) -> list[tuple[str, str]]:
    """Texte d'un article → [("p", "…"), ("h2", "…"), ("h3", "…")]
    Paragraphes séparés par une ligne vide ; "## " = intertitre, "### " = sous-intertitre
    (même règle que src/pages/outilsArticles.js)."""
    blocs = []
    for bloc in re.split(r"\n\s*\n", texte or ""):
        bloc = bloc.strip()
        if not bloc:
            continue
        if bloc.startswith("### "):
            blocs.append(("h3", bloc[4:].strip()))
        elif bloc.startswith("## "):
            blocs.append(("h2", bloc[3:].strip()))
        else:
            blocs.append(("p", bloc))
    return blocs


def traduction(objet, langue: str) -> dict:
    """La traduction d'un article/événement ; si le titre n'est pas traduit → le français."""
    traductions = objet.traductions or {}
    texte = traductions.get(langue) or {}
    return texte if texte.get("titre") else (traductions.get("fr") or {})


def langues_traduites(article: Article) -> list[str]:
    return [l for l in langues() if l == "fr" or ((article.traductions or {}).get(l) or {}).get("titre")]


def date_iso(valeur) -> str | None:
    return valeur.isoformat() if valeur else None


# =============================================================
# Données structurées (JSON-LD, schema.org)
# =============================================================

def id_personne() -> str:
    return f"{url_site()}/#personne"


def id_site() -> str:
    return f"{url_site()}/#site"


def liens_reseaux(params: dict, textes_langue: dict) -> list[str]:
    """Profils des réseaux sociaux (sameAs) : ceux de l'admin, sinon ceux du code.
    On ignore les adresses d'exemple qui ne pointent vers aucun profil ("https://facebook.com/")."""
    reseaux = params.get("reseauxSociaux") or textes_langue["contenuPiedDePage"].get("reseauxSociaux") or []
    urls = []
    for reseau in reseaux:
        url = (reseau.get("url") or "").strip()
        if re.match(r"^https://[^/]+/.+", url):
            urls.append(url)
    return urls


def jsonld_personne(textes_langue: dict, params: dict, langue: str) -> dict:
    personne = textes_langue["contenuSEO"].get("personne") or {}
    donnees = {
        "@type": "Person",
        "@id": id_personne(),
        "name": personne.get("nomComplet"),
        "alternateName": personne.get("nomUsuel"),
        "jobTitle": personne.get("activite"),
        "description": personne.get("description"),
        "image": url_complete(IMAGE_PARTAGE),
        "url": url_complete(adresse("aPropos", langue)),
        "knowsAbout": personne.get("domaines") or None,
        "knowsLanguage": langues(),
        "sameAs": liens_reseaux(params, textes_langue) or None,
    }
    if personne.get("organisation"):
        donnees["affiliation"] = {"@type": "Organization", "name": personne["organisation"]}
    if personne.get("ville") or personne.get("pays"):
        donnees["address"] = {
            "@type": "PostalAddress",
            "addressLocality": personne.get("ville") or None,
            "addressCountry": personne.get("pays") or None,
        }
    return nettoyer(donnees)


def jsonld_site(textes_langue: dict, langue: str) -> dict:
    return {
        "@type": "WebSite",
        "@id": id_site(),
        "name": textes_langue["contenuSEO"]["nomSite"],
        "url": url_complete(adresse("accueil", langue)),
        "inLanguage": langue,
        "about": {"@id": id_personne()},
        "publisher": {"@id": id_personne()},
    }


def jsonld_fil_ariane(elements: list[tuple[str, str]]) -> dict:
    """Fil d'Ariane : [("Accueil", "/fr"), ("Actualités", "/fr/actualites"), …]"""
    return {
        "@type": "BreadcrumbList",
        "itemListElement": [
            {"@type": "ListItem", "position": numero, "name": nom, "item": url_complete(chemin)}
            for numero, (nom, chemin) in enumerate(elements, start=1)
        ],
    }


def nettoyer(objet):
    """Retire les champs vides (None, "", []) : schema.org n'aime pas les valeurs vides."""
    if isinstance(objet, dict):
        return {cle: nettoyer(valeur) for cle, valeur in objet.items() if valeur not in (None, "", [], {})}
    if isinstance(objet, list):
        return [nettoyer(valeur) for valeur in objet]
    return objet


# =============================================================
# Une page
# =============================================================

@dataclass
class Page:
    langue: str
    chemin: str
    titre: str  # titre de la page (partages, Open Graph)
    description: str
    contenu: str  # HTML du texte principal (dans <div id="root">)
    titre_onglet: str = ""  # <title> (par défaut : "titre · nom du site")
    statut: int = 200
    indexer: bool = True
    type: str = "website"
    image: str | None = None  # image de partage (adresse complète)
    image_alt: str = ""
    alternatives: dict = field(default_factory=dict)  # {"fr": "/fr/…", "en": "/en/…"}
    jsonld: list = field(default_factory=list)  # objets schema.org propres à la page
    prechargement: str = ""  # <link rel="preload"> de la grande image du haut


def balises_seo(page: Page, textes_langue: dict, params: dict) -> str:
    """Le bloc <head> de la page (remplace SEO:DEBUT … SEO:FIN de index.html)."""
    seo = textes_langue["contenuSEO"]
    url = url_complete(page.chemin)
    image = page.image or url_complete(IMAGE_PARTAGE)
    lignes = [
        f"<title>{e(page.titre_onglet or page.titre)}</title>",
        f'<meta name="description" content="{e(page.description)}" />',
        f'<meta name="robots" content="{"index, follow, max-image-preview:large" if page.indexer else "noindex, follow"}" />',
        f'<meta name="author" content="{e((seo.get("personne") or {}).get("nomComplet", ""))}" />',
    ]
    if page.indexer:
        lignes.append(f'<link rel="canonical" href="{e(url)}" />')
        # Versions de la page dans les autres langues (+ x-default = le français)
        for code, chemin in page.alternatives.items():
            lignes.append(f'<link rel="alternate" hreflang="{code}" href="{e(url_complete(chemin))}" />')
        if "fr" in page.alternatives:
            lignes.append(f'<link rel="alternate" hreflang="x-default" href="{e(url_complete(page.alternatives["fr"]))}" />')
    lignes += [
        f'<meta property="og:site_name" content="{e(seo["nomSite"])}" />',
        f'<meta property="og:type" content="{e(page.type)}" />',
        f'<meta property="og:title" content="{e(page.titre)}" />',
        f'<meta property="og:description" content="{e(page.description)}" />',
        f'<meta property="og:url" content="{e(url)}" />',
        f'<meta property="og:image" content="{e(image)}" />',
    ]
    if not page.image:
        # Dimensions connues seulement pour l'image de partage par défaut
        lignes += ['<meta property="og:image:width" content="1200" />', '<meta property="og:image:height" content="630" />']
    lignes.append(f'<meta property="og:image:alt" content="{e(page.image_alt or page.titre)}" />')
    lignes.append(f'<meta property="og:locale" content="{LOCALES[page.langue]}" />')
    for code in page.alternatives:
        if code != page.langue:
            lignes.append(f'<meta property="og:locale:alternate" content="{LOCALES[code]}" />')
    lignes += [
        '<meta name="twitter:card" content="summary_large_image" />',
        f'<meta name="twitter:title" content="{e(page.titre)}" />',
        f'<meta name="twitter:description" content="{e(page.description)}" />',
        f'<meta name="twitter:image" content="{e(image)}" />',
    ]
    # Données structurées : la personne et le site sur toutes les pages, + celles de la page
    graphe = [jsonld_personne(textes_langue, params, page.langue), jsonld_site(textes_langue, page.langue), *page.jsonld]
    # "<" échappé : un texte ne peut pas fermer la balise <script>
    jsonld = json.dumps({"@context": "https://schema.org", "@graph": graphe}, ensure_ascii=False).replace("<", "\\u003c")
    lignes.append(f'<script type="application/ld+json">{jsonld}</script>')
    if page.prechargement:
        lignes.append(page.prechargement)
    return "\n    ".join(lignes)


def html_page(page: Page, textes_langue: dict, params: dict) -> str:
    modele = gabarit()
    debut, fin = "<!-- SEO:DEBUT -->", "<!-- SEO:FIN -->"
    i, j = modele.index(debut), modele.index(fin) + len(fin)
    resultat = modele[:i] + balises_seo(page, textes_langue, params) + modele[j:]
    resultat = resultat.replace('<html lang="fr">', f'<html lang="{page.langue}">', 1)
    contenu = f'<div class="rendu-serveur">{page.contenu}</div>'
    return resultat.replace("<!-- CONTENU -->", contenu, 1)


def html_admin() -> str:
    """Le panel admin : la page vide de React, jamais indexée."""
    modele = gabarit()
    i, j = modele.index("<!-- SEO:DEBUT -->"), modele.index("<!-- SEO:FIN -->") + len("<!-- SEO:FIN -->")
    return modele[:i] + '<title>Admin · A.T.E.F</title>\n    <meta name="robots" content="noindex, nofollow" />' + modele[j:]


def prechargement(params: dict, page: str) -> str:
    cle, sizes = PRECHARGEMENTS[page]
    src, srcset = image_site(params, cle)
    if not src:
        return ""
    if srcset:
        return f'<link rel="preload" as="image" href="{e(src)}" imagesrcset="{e(srcset)}" imagesizes="{e(sizes)}" fetchpriority="high" />'
    return f'<link rel="preload" as="image" href="{e(src)}" fetchpriority="high" />'


def image_html(src: str | None, alt: str, largeur: int | None = None, hauteur: int | None = None, lazy: bool = True) -> str:
    if not src:
        return ""
    dimensions = f' width="{largeur}" height="{hauteur}"' if largeur and hauteur else ""
    chargement = ' loading="lazy" decoding="async"' if lazy else ""
    return f'<img src="{e(src)}" alt="{e(alt)}"{dimensions}{chargement} />'


def nav_html(textes_langue: dict, langue: str) -> str:
    """Le menu (liens traduits) : aide les robots à découvrir toutes les pages."""
    liens = "".join(
        f'<li><a href="{e(localiser_chemin(lien["chemin"], langue))}">{e(lien["libelle"])}</a></li>'
        for lien in textes_langue.get("liensMenu", [])
    )
    autres = "".join(
        f'<li><a href="{e(adresse("accueil", code))}" hreflang="{code}" lang="{code}">{code.upper()}</a></li>'
        for code in langues()
        if code != langue
    )
    return f'<header><nav><ul>{liens}</ul><ul>{autres}</ul></nav></header>'


def pied_html(textes_langue: dict, langue: str) -> str:
    pied = textes_langue["contenuPiedDePage"]
    liens = "".join(
        f'<li><a href="{e(localiser_chemin(lien["chemin"], langue))}">{e(lien["libelle"])}</a></li>'
        for lien in pied.get("liensLegaux", [])
    )
    return f'<footer><p>{e(pied.get("slogan", ""))}</p><ul>{liens}</ul></footer>'


def habiller(contenu_principal: str, textes_langue: dict, langue: str) -> str:
    """header + main + footer : la structure sémantique de toutes les pages."""
    return f"{nav_html(textes_langue, langue)}<main>{contenu_principal}</main>{pied_html(textes_langue, langue)}"


# ---------- Les pages ----------

def alternatives_fixes(page: str) -> dict:
    return {code: adresse(page, code) for code in langues()}


def page_accueil(session: Session, langue: str, t: dict, params: dict) -> Page:
    seo = t["contenuSEO"]["pages"]["accueil"]
    accueil, bio, apropos, evenement = t["contenuAccueil"], t["contenuBiographie"], t["contenuAPropos"], t["contenuEvenement"]
    src_portrait, _ = image_site(params, "portraitAccueil")
    src_bio, _ = image_site(params, "photoBiographie")

    # Les événements publiés (comme la section "Événements" de l'accueil)
    evenements = session.scalars(
        select(Evenement)
        .where(Evenement.publie.is_(True))
        .order_by(Evenement.date_evenement.is_(None), Evenement.date_evenement.desc(), Evenement.id.desc())
    ).all()
    blocs_evenements, jsonld_evenements = [], []
    for ev in evenements[:6]:
        texte = traduction(ev, langue)
        photo = url_image(ev.image) or image_site(params, "photoEvenement")[0]
        date_txt = f' <time datetime="{ev.date_evenement.isoformat()}">{ev.date_evenement.isoformat()}</time>' if ev.date_evenement else ""
        blocs_evenements.append(
            f"<article><h3>{e(texte.get('titre'))}</h3>"
            f"<p>{e(ev.lieu)}{date_txt}</p>"
            f"{image_html(photo, texte.get('alt_image') or texte.get('titre', ''))}"
            f"<p>{e(texte.get('description'))}</p></article>"
        )
        if ev.date_evenement:
            # Événement : Google peut l'afficher dans ses résultats (date, lieu)
            jsonld_evenements.append(nettoyer({
                "@type": "Event",
                "name": texte.get("titre"),
                "description": texte.get("description"),
                "startDate": ev.date_evenement.isoformat(),
                "eventAttendanceMode": "https://schema.org/OfflineEventAttendanceMode",
                "eventStatus": "https://schema.org/EventScheduled",
                "location": {"@type": "Place", "name": ev.lieu, "address": ev.lieu} if ev.lieu else None,
                "image": url_image(photo, absolue=True),
                "organizer": {"@id": id_personne()},
                "performer": {"@id": id_personne()},
                "url": url_complete(adresse("accueil", langue)),
            }))
    if not blocs_evenements:
        blocs_evenements.append(f"<article><h3>{e(evenement['titre'])}</h3><p>{e(evenement['lieu'])}</p><p>{e(evenement['description'])}</p></article>")

    contenu = habiller(
        # Même titre principal (h1) que la page vue par les visiteurs (SectionAccueil.jsx)
        f"<section><p>{e(accueil.get('surtitre'))}</p><h1>{e(accueil.get('titre'))}</h1>"
        f"<p>{e(apropos['nom'])}</p>"
        f"{image_html(src_portrait, accueil.get('altPortrait', ''), lazy=False)}"
        f"<p>{e(accueil['description'])}</p></section>"
        f"<section><h2>{e(bio['nom'])}</h2>"
        f"{image_html(src_bio, bio.get('altPhoto', ''))}"
        + "".join(paragraphe_html(p, langue) for p in bio.get("paragraphes", []))
        + f'<p><a href="{e(adresse("aPropos", langue))}">{e(bio.get("texteBouton"))}</a></p></section>'
        f"<section><h2>{e(evenement.get('titreSection') or evenement['titre'])}</h2>{''.join(blocs_evenements)}"
        f'<p><a href="{e(adresse("actualites", langue))}">{e(t["contenuSEO"]["pages"]["actualites"]["titre"])}</a></p></section>',
        t,
        langue,
    )
    return Page(
        langue=langue,
        chemin=adresse("accueil", langue),
        titre=seo["titre"],
        titre_onglet=seo["titre"],
        description=seo.get("description") or t["contenuSEO"]["descriptionParDefaut"],
        contenu=contenu,
        alternatives=alternatives_fixes("accueil"),
        jsonld=jsonld_evenements,
        prechargement=prechargement(params, "accueil"),
    )


def page_a_propos(session: Session, langue: str, t: dict, params: dict) -> Page:
    seo = t["contenuSEO"]["pages"]["aPropos"]
    ap = t["contenuAPropos"]
    personne = t["contenuSEO"].get("personne") or {}
    src_portrait, _ = image_site(params, "portraitAPropos")
    images_chapitres = ["chapitre2008", "chapitreRencontre", "chapitreTransmission"]

    # Fiche « En bref » (qui, quoi, où, depuis quand) : très utile aux moteurs et aux IA
    # (même contenu que dans src/pages/PageAPropos.jsx)
    libelles = ap.get("fiche") or {}
    organisation = personne.get("organisation", "")
    if organisation and personne.get("depuis"):
        organisation += f" ({libelles.get('depuis', '')} {personne['depuis']})"
    faits = [
        (libelles.get("activite"), personne.get("activite")),
        (libelles.get("organisation"), organisation),
        (libelles.get("lieu"), ", ".join(x for x in (personne.get("ville"), personne.get("pays")) if x)),
    ]
    fiche = "".join(f"<dt>{e(libelle)}</dt><dd>{e(valeur)}</dd>" for libelle, valeur in faits if valeur)

    chapitres = []
    for index, chapitre in enumerate(ap.get("chapitres", [])):
        src, _ = image_site(params, images_chapitres[index]) if index < len(images_chapitres) else (None, "")
        chapitres.append(
            f"<section><h2>{e(chapitre.get('repere'))} — {e(chapitre.get('titre'))}</h2>"
            f"{image_html(src, chapitre.get('altPhoto', ''))}"
            + "".join(paragraphe_html(p, langue) for p in chapitre.get("paragraphes", []))
            + "</section>"
        )
    valeurs = "".join(f"<li><strong>{e(v.get('titre'))}</strong> : {e(v.get('texte'))}</li>" for v in ap.get("valeurs", []))
    contenu = habiller(
        f"<article><header><h1>{e(ap['nom'])}</h1><p>{e(ap.get('sousTitre'))}</p></header>"
        f"{image_html(src_portrait, ap.get('altPortrait', ''), lazy=False)}"
        f"<p>{e(ap.get('introduction'))}</p>"
        + (f"<dl>{fiche}</dl>" if fiche else "")
        + "".join(chapitres)
        + f"<blockquote>{e(ap.get('citation'))}</blockquote>"
        f"<section><h2>{e(ap.get('titreValeurs'))}</h2><p>{e(ap.get('introValeurs'))}</p><ul>{valeurs}</ul></section>"
        f"<p>{e(ap.get('conclusion'))}</p></article>",
        t,
        langue,
    )
    chemin = adresse("aPropos", langue)
    return Page(
        langue=langue,
        chemin=chemin,
        titre=seo["titre"],
        titre_onglet=f"{seo['titre']} · {t['contenuSEO']['nomSite']}",
        description=seo.get("description") or t["contenuSEO"]["descriptionParDefaut"],
        contenu=contenu,
        type="profile",
        image=url_image(src_portrait, absolue=True),
        image_alt=ap.get("altPortrait", ""),
        alternatives=alternatives_fixes("aPropos"),
        jsonld=[
            # "Page de profil" : cette page décrit Edith Florence Assona
            {
                "@type": "ProfilePage",
                "url": url_complete(chemin),
                "name": seo["titre"],
                "inLanguage": langue,
                "mainEntity": {"@id": id_personne()},
            },
            jsonld_fil_ariane([(t["liensMenu"][0]["libelle"], adresse("accueil", langue)), (seo["titre"], chemin)]),
        ],
        prechargement=prechargement(params, "aPropos"),
    )


def articles_publies(session: Session) -> list[Article]:
    return session.scalars(
        select(Article)
        .where(Article.publie.is_(True))
        .order_by(Article.date_publication.is_(None), Article.date_publication.desc(), Article.id.desc())
    ).all()


def page_actualites(session: Session, langue: str, t: dict, params: dict) -> Page:
    seo = t["contenuSEO"]["pages"]["actualites"]
    textes_actu = t["contenuActualites"]
    articles = articles_publies(session)
    cartes = []
    for article in articles:
        texte = traduction(article, langue)
        lien = adresse("article", langue, slug_article(article, langue))
        date = f'<time datetime="{article.date_publication.isoformat()}">{article.date_publication.isoformat()}</time>' if article.date_publication else ""
        cartes.append(
            f'<article><h2><a href="{e(lien)}">{e(texte.get("titre"))}</a></h2>{date}'
            f"{image_html(url_image(article.image), texte.get('alt_image') or '')}"
            f"<p>{e(texte.get('resume'))}</p></article>"
        )
    chemin = adresse("actualites", langue)
    contenu = habiller(
        f"<header><p>{e(textes_actu.get('surtitre'))}</p><h1>{e(textes_actu.get('titre'))}</h1>"
        f"<p>{e(textes_actu.get('introduction'))}</p></header>"
        + ("".join(cartes) or f"<p>{e(textes_actu.get('aucunArticle'))}</p>"),
        t,
        langue,
    )
    return Page(
        langue=langue,
        chemin=chemin,
        titre=seo["titre"],
        titre_onglet=f"{seo['titre']} · {t['contenuSEO']['nomSite']}",
        description=seo.get("description") or t["contenuSEO"]["descriptionParDefaut"],
        contenu=contenu,
        alternatives=alternatives_fixes("actualites"),
        jsonld=[
            {
                "@type": "Blog",
                "url": url_complete(chemin),
                "name": seo["titre"],
                "inLanguage": langue,
                "author": {"@id": id_personne()},
                "blogPost": [
                    {"@type": "BlogPosting", "headline": traduction(a, langue).get("titre"), "url": url_complete(adresse("article", langue, slug_article(a, langue)))}
                    for a in articles[:20]
                ],
            },
            jsonld_fil_ariane([(t["liensMenu"][0]["libelle"], adresse("accueil", langue)), (seo["titre"], chemin)]),
        ],
    )


def page_article(langue: str, t: dict, params: dict, article: Article) -> Page:
    texte = traduction(article, langue)
    textes_actu = t["contenuActualites"]
    personne = t["contenuSEO"].get("personne") or {}
    chemin = adresse("article", langue, slug_article(article, langue))
    image = url_image(article.image, absolue=True)
    titre = texte.get("meta_titre") or texte.get("titre", "")
    description = texte.get("meta_description") or texte.get("resume") or t["contenuSEO"]["descriptionParDefaut"]
    publication = date_iso(article.date_publication)
    mise_a_jour = date_iso(article.modifie_le)

    corps = "".join(f"<{balise}>{e(valeur)}</{balise}>" for balise, valeur in blocs_article(texte.get("contenu", "")))
    dates = f'<time datetime="{publication}">{publication}</time> · ' if publication else ""
    if mise_a_jour and publication and mise_a_jour[:10] > publication:
        dates += f'{e(textes_actu.get("misAJour"))} <time datetime="{mise_a_jour[:10]}">{mise_a_jour[:10]}</time> · '
    contenu = habiller(
        f'<article><header><p><a href="{e(adresse("actualites", langue))}">{e(textes_actu.get("retour"))}</a></p>'
        f"<h1>{e(texte.get('titre'))}</h1>"
        f"<p>{dates}{e(textes_actu.get('parAuteur'))}</p>"
        + (f"<p><strong>{e(texte.get('resume'))}</strong></p>" if texte.get("resume") else "")
        + "</header>"
        + image_html(url_image(article.image), texte.get("alt_image") or "", lazy=False)
        + corps
        + "</article>",
        t,
        langue,
    )
    titre_actualites = t["contenuSEO"]["pages"]["actualites"]["titre"]
    return Page(
        langue=langue,
        chemin=chemin,
        titre=titre,
        titre_onglet=f"{titre} · {t['contenuSEO']['nomSite']}",
        description=description,
        contenu=contenu,
        type="article",
        image=image,
        image_alt=texte.get("alt_image", ""),
        alternatives={code: adresse("article", code, slug_article(article, code)) for code in langues_traduites(article)},
        jsonld=[
            nettoyer({
                "@type": "BlogPosting",
                "headline": texte.get("titre"),
                "description": texte.get("resume"),
                "image": image,
                "datePublished": publication,
                "dateModified": mise_a_jour,
                "inLanguage": langue,
                "url": url_complete(chemin),
                "mainEntityOfPage": url_complete(chemin),
                "author": {"@type": "Person", "@id": id_personne(), "name": personne.get("nomComplet")},
                "publisher": {"@id": id_personne()},
            }),
            jsonld_fil_ariane([
                (t["liensMenu"][0]["libelle"], adresse("accueil", langue)),
                (titre_actualites, adresse("actualites", langue)),
                (texte.get("titre", ""), chemin),
            ]),
        ],
    )


def page_simple(langue: str, t: dict, page: str, statut: int = 200) -> Page:
    """Pages « bientôt disponible » (programme, mentions légales…) et page introuvable : jamais indexées."""
    construction = t["contenuEnConstruction"]
    titre = construction["titres"].get(page, "")
    contenu = habiller(
        f"<h1>{e(titre)}</h1><p>{e(construction.get('texte'))}</p>"
        f'<p><a href="{e(adresse("accueil", langue))}">{e(construction.get("retour"))}</a></p>',
        t,
        langue,
    )
    chemin = adresse(page, langue) if page != "introuvable" else adresse("accueil", langue)
    return Page(
        langue=langue,
        chemin=chemin,
        titre=titre,
        titre_onglet=f"{titre} · {t['contenuSEO']['nomSite']}",
        description=t["contenuSEO"]["descriptionParDefaut"],
        contenu=contenu,
        statut=statut,
        indexer=False,
    )


# =============================================================
# Le point d'entrée : une adresse → une réponse
# =============================================================

@dataclass
class Reponse:
    statut: int
    contenu: str = ""
    redirection: str | None = None


def langue_du_navigateur(accept_language: str | None) -> str:
    """En-tête "Accept-Language: pt-BR,pt;q=0.9,en;q=0.8" → "pt" (défaut : français)."""
    choix = []
    for morceau in (accept_language or "").split(","):
        code, _, poids = morceau.strip().partition(";q=")
        try:
            choix.append((float(poids or 1), code[:2].lower()))
        except ValueError:
            continue
    for _, code in sorted(choix, reverse=True):
        if code in langues():
            return code
    return "fr"


@dataclass
class AdresseFinale:
    """Résultat de trouver_adresse_finale() : l'adresse officielle d'une page et ce qu'elle contient."""
    chemin: str  # ex : "/en/about" (sans slash final, avec la langue)
    langue: str  # "fr", "en" ou "pt"
    page: str  # "accueil", "aPropos", "actualites", "article", "mentionsLegales"…
    article: Article | None = None  # l'article trouvé (seulement si page == "article")


def chercher_article_toutes_langues(session: Session, langue_preferee: str, slug: str) -> Article | None:
    """L'article dont le slug est "slug" : d'abord dans la langue demandée, puis dans les autres
    (un ancien lien peut contenir le slug français alors qu'on demande la page anglaise)."""
    for langue_essayee in [langue_preferee] + [code for code in langues() if code != langue_preferee]:
        article = trouver_article(session, langue_essayee, slug)
        if article is not None:
            return article
    return None


def trouver_adresse_finale(session: Session, chemin: str, parametres_url: dict) -> AdresseFinale | None:
    """
    Calcule EN UNE FOIS l'adresse officielle d'une adresse demandée, quelle que soit sa forme :
        "/fr/a-propos"                 → "/fr/a-propos"        (déjà la bonne adresse)
        "/fr/a-propos/"                → "/fr/a-propos"        (slash final retiré)
        "/a-propos/?lang=en"           → "/en/about"           (ancienne adresse + langue)
        "/actualites/mon-article?lang=en" → "/en/news/my-article" (slug traduit)
        "/en/news/mon-article"         → "/en/news/my-article" (slug d'une autre langue)
    Renvoie None si l'adresse ne correspond à aucune page (→ 404).
    Ainsi, repondre() ne fait jamais qu'UNE seule redirection 301 (pas de chaîne de redirections).
    """
    # 1) On enlève le slash final : "/a-propos/" et "/a-propos" désignent la même page
    chemin_sans_slash = chemin.rstrip("/") or "/"

    # 2) Adresse déjà au bon format ("/en/about") ?
    infos = lire_adresse(chemin_sans_slash)

    # 3) Sinon : ancienne adresse sans langue ("/a-propos", "/actualites/xxx").
    #    La langue vient de "?lang=en" (anciens liens et ancien sitemap), sinon le français.
    if infos is None:
        langue_demandee = parametres_url.get("lang")
        langue_ancienne_adresse = langue_demandee if langue_demandee in langues() else "fr"
        chemin_traduit = localiser_chemin(chemin_sans_slash, langue_ancienne_adresse)
        infos = lire_adresse(chemin_traduit)
        if infos is None:
            return None  # adresse inconnue

    langue = infos["langue"]

    # 4) Article : on retrouve l'article (même si le slug est celui d'une autre langue)
    #    et on prend son slug dans la bonne langue
    if infos["page"] == "article":
        article = chercher_article_toutes_langues(session, langue, infos["slug"])
        if article is None:
            return None  # article inexistant ou non publié
        return AdresseFinale(adresse("article", langue, slug_article(article, langue)), langue, "article", article)

    return AdresseFinale(adresse(infos["page"], langue), langue, infos["page"])


def parametres_a_garder(parametres_url: dict) -> str:
    """Paramètres de l'adresse à recopier dans la redirection ("?utm_source=…" des campagnes),
    SAUF "lang" : la langue est maintenant dans le chemin (/en/…)."""
    autres_parametres = {cle: valeur for cle, valeur in parametres_url.items() if cle != "lang"}
    return ("?" + urlencode(autres_parametres)) if autres_parametres else ""


def repondre(session: Session, chemin: str, parametres_url: dict, accept_language: str | None) -> Reponse:
    """Décide quoi renvoyer pour une adresse du site (hors fichiers, API et admin)."""
    if chemin in ("", "/"):
        # "/?lang=en" (ancien lien) → "/en" : 301, la cible ne dépend pas du visiteur
        langue_demandee = parametres_url.get("lang")
        if langue_demandee in langues():
            return Reponse(301, redirection=adresse("accueil", langue_demandee) + parametres_a_garder(parametres_url))
        # "/" → accueil de la langue du visiteur (302 : la cible dépend du visiteur ;
        # sans en-tête Accept-Language, comme Googlebot → "/fr")
        return Reponse(302, redirection=adresse("accueil", langue_du_navigateur(accept_language)))

    finale = trouver_adresse_finale(session, chemin, parametres_url)

    # Adresse demandée ≠ adresse officielle → UNE SEULE redirection 301, directement vers la bonne page
    if finale is not None and finale.chemin != chemin:
        return Reponse(301, redirection=finale.chemin + parametres_a_garder(parametres_url))

    # Langue de la page (ou de la page 404) : celle de l'adresse, sinon le français
    premier_segment = chemin.split("/")[1]
    langue = finale.langue if finale else (premier_segment if premier_segment in langues() else "fr")
    t = textes(session, langue)
    params = parametres(session)

    if finale is None:
        page = page_simple(langue, t, "introuvable", statut=404)
    elif finale.page == "accueil":
        page = page_accueil(session, langue, t, params)
    elif finale.page == "aPropos":
        page = page_a_propos(session, langue, t, params)
    elif finale.page == "actualites":
        page = page_actualites(session, langue, t, params)
    elif finale.page == "article":
        page = page_article(langue, t, params, finale.article)
    else:
        # Pages « bientôt disponible » (programme, mentions légales, confidentialité)
        page = page_simple(langue, t, finale.page)

    return Reponse(page.statut, html_page(page, t, params))


# =============================================================
# sitemap.xml, robots.txt, llms.txt
# =============================================================

def sitemap(session: Session) -> str:
    """Toutes les pages indexables × leurs langues, avec hreflang et date de modification."""
    entrees = []  # (alternatives {langue: chemin}, lastmod)
    contenus = {c.langue: c.modifie_le for c in session.scalars(select(Contenu))}
    articles = articles_publies(session)
    dernier_article = max((a.modifie_le for a in articles if a.modifie_le), default=None)
    for page in ("accueil", "aPropos"):
        entrees.append((alternatives_fixes(page), contenus))
    entrees.append((alternatives_fixes("actualites"), {code: dernier_article for code in langues()}))
    for article in articles:
        alternatives = {code: adresse("article", code, slug_article(article, code)) for code in langues_traduites(article)}
        entrees.append((alternatives, {code: article.modifie_le for code in alternatives}))

    lignes = ['<?xml version="1.0" encoding="UTF-8"?>',
              '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">']
    for alternatives, dates in entrees:
        for code, chemin in alternatives.items():
            lignes.append("  <url>")
            lignes.append(f"    <loc>{e(url_complete(chemin))}</loc>")
            if dates.get(code):
                lignes.append(f"    <lastmod>{dates[code].date().isoformat()}</lastmod>")
            for autre, chemin_autre in alternatives.items():
                lignes.append(f'    <xhtml:link rel="alternate" hreflang="{autre}" href="{e(url_complete(chemin_autre))}" />')
            if "fr" in alternatives:
                lignes.append(f'    <xhtml:link rel="alternate" hreflang="x-default" href="{e(url_complete(alternatives["fr"]))}" />')
            lignes.append("  </url>")
    lignes.append("</urlset>")
    return "\n".join(lignes) + "\n"


def robots() -> str:
    """Tout est autorisé sauf l'admin et l'API (mais les images de l'API restent visibles par Google Images).
    Les robots d'IA sont cités un par un (GEO) : ils sont explicitement les bienvenus."""
    regles = ["Allow: /", "Disallow: /admin", "Disallow: /api/", "Allow: /api/uploads/"]
    return "\n".join([
        "User-agent: *", *regles, "",
        "# Robots des moteurs de recherche et de réponse IA : bienvenus (sauf l'admin et l'API)",
        *[f"User-agent: {robot}" for robot in ROBOTS_IA], *regles, "",
        f"Sitemap: {url_site()}/sitemap.xml", "",
    ])


def llms(session: Session, complet: bool = False) -> str:
    """llms.txt : la "carte de visite" du site pour les IA (format proposé sur llmstxt.org), en Markdown.
    llms-full.txt (complet=True) : en plus, le texte complet de la biographie et des articles."""
    t = textes(session, "fr")
    params = parametres(session)
    seo, ap, bio = t["contenuSEO"], t["contenuAPropos"], t["contenuBiographie"]
    personne = seo.get("personne") or {}
    articles = articles_publies(session)
    lieu = ", ".join(x for x in (personne.get("ville"), personne.get("pays")) if x)

    lignes = [
        f"# {personne.get('nomComplet') or ap['nom']} ({personne.get('nomUsuel', '')})",
        "",
        f"> {seo['descriptionParDefaut']}",
        "",
        f"Site officiel d'{personne.get('nomComplet') or ap['nom']}. Disponible en français (/fr), en anglais (/en) et en portugais (/pt).",
        "",
        "## En bref",
        "",
        f"- Activité : {personne.get('activite', '')}",
    ]
    if personne.get("organisation"):
        lignes.append(f"- Organisation : {personne['organisation']}" + (f" (depuis {personne['depuis']})" if personne.get("depuis") else ""))
    if lieu:
        lignes.append(f"- Lieu : {lieu}")
    if personne.get("domaines"):
        lignes.append(f"- Domaines : {', '.join(personne['domaines'])}")
    for url in liens_reseaux(params, t):
        lignes.append(f"- Profil : {url}")
    lignes += ["", t["contenuAccueil"]["description"], ""]
    lignes += [texte_simple(p) + "\n" for p in bio.get("paragraphes", [])]

    if complet:
        lignes += [f"## {ap.get('sousTitre', '')}", "", ap.get("introduction", ""), ""]
        for chapitre in ap.get("chapitres", []):
            lignes += [f"### {chapitre.get('repere')} — {chapitre.get('titre')}", ""]
            lignes += [texte_simple(p) + "\n" for p in chapitre.get("paragraphes", [])]
        lignes += [f"## {ap.get('titreValeurs', '')}", "", ap.get("introValeurs", ""), ""]
        lignes += [f"- **{v.get('titre')}** : {v.get('texte')}" for v in ap.get("valeurs", [])]
        lignes += ["", ap.get("conclusion", ""), ""]

    lignes += ["## Pages principales", ""]
    for page, nom in (("accueil", "Accueil"), ("aPropos", seo["pages"]["aPropos"]["titre"]), ("actualites", seo["pages"]["actualites"]["titre"])):
        description = seo["pages"][page].get("description", "")
        lignes.append(f"- [{nom}]({url_complete(adresse(page, 'fr'))}) : {description}")
    lignes += ["", "## Other languages / Outras línguas", ""]
    for code, nom in (("en", "English"), ("pt", "Português")):
        lignes.append(f"- {nom} : [{adresse('accueil', code)}]({url_complete(adresse('accueil', code))}), "
                      f"[{adresse('aPropos', code)}]({url_complete(adresse('aPropos', code))}), "
                      f"[{adresse('actualites', code)}]({url_complete(adresse('actualites', code))})")
    lignes.append("")

    if articles:
        lignes += ["## Derniers articles", ""]
        for article in articles[: (None if complet else 20)]:
            texte = traduction(article, "fr")
            date = f" ({article.date_publication.isoformat()})" if article.date_publication else ""
            resume = f" : {texte.get('resume')}" if texte.get("resume") else ""
            lignes.append(f"- [{texte.get('titre')}]({url_complete(adresse('article', 'fr', article.slug))}){date}{resume}")
        lignes.append("")
        if complet:
            for article in articles:
                texte = traduction(article, "fr")
                lignes += [f"### {texte.get('titre')}", ""]
                if article.date_publication:
                    lignes += [f"Publié le {article.date_publication.isoformat()} par {personne.get('nomComplet', '')}.", ""]
                if texte.get("resume"):
                    lignes += [texte["resume"], ""]
                for balise, valeur in blocs_article(texte.get("contenu", "")):
                    lignes += [("#### " if balise in ("h2", "h3") else "") + valeur, ""]
    if not complet:
        lignes += [f"Version complète (biographie et articles en entier) : {url_site()}/llms-full.txt", ""]
    return "\n".join(lignes)
