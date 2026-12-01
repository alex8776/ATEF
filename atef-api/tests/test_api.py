"""
Tests de l'API (base SQLite temporaire, pas besoin de MySQL).
Lancer :  pytest -q
"""
import io
import os
import tempfile

DOSSIER_TEST = tempfile.mkdtemp()
os.environ["DATABASE_URL"] = os.getenv("TEST_DATABASE_URL", f"sqlite:///{DOSSIER_TEST}/test.db")
os.environ["DOSSIER_UPLOADS"] = f"{DOSSIER_TEST}/uploads"
os.environ["CLE_SECRETE"] = "cle-de-test-suffisamment-longue-pour-hs256-0123456789"

from fastapi.testclient import TestClient  # noqa: E402
from PIL import Image  # noqa: E402

from app.database import SessionLocale  # noqa: E402
from app.main import app  # noqa: E402
from app.models import Admin  # noqa: E402
from app.securite import hacher_mot_de_passe  # noqa: E402

client = TestClient(app)

with SessionLocale() as s:
    s.add(Admin(email="admin@atef.com", mot_de_passe_hash=hacher_mot_de_passe("motdepasse123")))
    s.commit()


def entetes():
    r = client.post("/auth/connexion", json={"email": "admin@atef.com", "mot_de_passe": "motdepasse123"})
    assert r.status_code == 200, r.text
    return {"Authorization": f"Bearer {r.json()['jeton']}"}


def test_connexion_refusee_et_routes_protegees():
    assert client.post("/auth/connexion", json={"email": "admin@atef.com", "mot_de_passe": "faux"}).status_code == 401
    assert client.put("/admin/contenus/fr", json={"a": 1}).status_code == 401
    assert client.get("/admin/evenements", headers={"Authorization": "Bearer nimportequoi"}).status_code == 401
    assert client.get("/auth/moi", headers=entetes()).json()["email"] == "admin@atef.com"


def test_contenus_et_parametres():
    h = entetes()
    r = client.get("/site").json()
    assert r == {"contenus": {"fr": None, "en": None, "pt": None}, "parametres": None}
    assert client.put("/admin/contenus/fr", json={"contenuAccueil": {"titre": "Nouveau"}}, headers=h).status_code == 200
    assert client.put("/admin/contenus/de", json={}, headers=h).status_code == 404
    p = {"contacts": {"email": "a@b.c", "telephone": "+243", "whatsapp": "243"}, "reseauxSociaux": [{"reseau": "instagram", "url": "https://i.com"}], "images": {"portraitAccueil": "/uploads/x.webp"}}
    assert client.put("/admin/parametres", json=p, headers=h).status_code == 200
    r = client.get("/site").json()
    assert r["contenus"]["fr"]["contenuAccueil"]["titre"] == "Nouveau"
    assert r["parametres"]["images"]["portraitAccueil"] == "/uploads/x.webp"
    assert client.delete("/admin/contenus/fr", headers=h).status_code == 204
    assert client.get("/site").json()["contenus"]["fr"] is None


def test_contenus_gardent_l_ordre_des_champs():
    # L'admin compare les textes champ par champ : l'ordre doit revenir identique
    h = entetes()
    textes = {"zzz": "1", "liensMenu": [{"libelle": "Accueil", "chemin": "/"}], "aaa": "Édith"}
    assert client.put("/admin/contenus/pt", json=textes, headers=h).status_code == 200
    relu = client.get("/site").json()["contenus"]["pt"]
    assert list(relu) == ["zzz", "liensMenu", "aaa"]
    assert list(relu["liensMenu"][0]) == ["libelle", "chemin"]
    client.delete("/admin/contenus/pt", headers=h)


def test_evenements_crud():
    h = entetes()
    corps = {"lieu": "Kinshasa", "date_evenement": "2026-10-12", "publie": True, "traductions": {"fr": {"titre": "Show", "description": "d"}}}
    assert client.post("/admin/evenements", json={**corps, "traductions": {"fr": {"titre": ""}}}, headers=h).status_code == 422
    e = client.post("/admin/evenements", json=corps, headers=h).json()
    brouillon = client.post("/admin/evenements", json={**corps, "publie": False}, headers=h).json()
    assert [x["id"] for x in client.get("/evenements").json()] == [e["id"]]
    assert len(client.get("/admin/evenements", headers=h).json()) == 2
    r = client.put(f"/admin/evenements/{e['id']}", json={**corps, "lieu": "Luanda"}, headers=h)
    assert r.json()["lieu"] == "Luanda" and r.json()["date_evenement"] == "2026-10-12"
    assert client.delete(f"/admin/evenements/{brouillon['id']}", headers=h).status_code == 204
    assert client.delete("/admin/evenements/9999", headers=h).status_code == 404


def test_articles_crud():
    h = entetes()
    corps = {"slug": "premier-article", "publie": True, "date_publication": "2026-11-01", "traductions": {"fr": {"titre": "Titre", "resume": "r", "contenu": "Para 1\n\nPara 2"}}}
    assert client.post("/admin/articles", json={**corps, "slug": "Pas Bon"}, headers=h).status_code == 422
    a = client.post("/admin/articles", json=corps, headers=h).json()
    assert client.post("/admin/articles", json=corps, headers=h).status_code == 409
    assert client.get("/articles/premier-article").json()["id"] == a["id"]
    client.put(f"/admin/articles/{a['id']}", json={**corps, "publie": False}, headers=h)
    assert client.get("/articles/premier-article").status_code == 404
    assert client.get("/articles").json() == []


def test_images():
    h = entetes()
    tampon = io.BytesIO()
    Image.new("RGB", (3000, 1500), "gold").save(tampon, "JPEG")
    r = client.post("/admin/images", files={"fichier": ("Photo Édith.JPG", tampon.getvalue(), "image/jpeg")}, headers=h)
    assert r.status_code == 201, r.text
    image = r.json()
    assert image["nom"].startswith("photo-edith-") and image["nom"].endswith(".webp")
    fichier = client.get(image["url"])
    assert fichier.status_code == 200
    assert Image.open(io.BytesIO(fichier.content)).size == (2000, 1000)
    assert client.post("/admin/images", files={"fichier": ("x.jpg", b"pas une image", "image/jpeg")}, headers=h).status_code == 400
    assert len(client.get("/admin/images", headers=h).json()) == 1
    assert client.delete("/admin/images/..%2F..%2Fetc", headers=h).status_code in (400, 404)
    assert client.delete(f"/admin/images/{image['nom']}", headers=h).status_code == 204
    assert client.get("/admin/images", headers=h).json() == []


def test_limite_essais_connexion():
    for _ in range(5):
        client.post("/auth/connexion", json={"email": "x@x.x", "mot_de_passe": "faux"})
    assert client.post("/auth/connexion", json={"email": "admin@atef.com", "mot_de_passe": "motdepasse123"}).status_code == 429
