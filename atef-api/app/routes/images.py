"""
images.py — La médiathèque : envoyer, lister et supprimer des images

Chaque image envoyée est :
  - vérifiée (c'est bien une image JPG, PNG ou WebP)
  - réduite à 2000 px maximum de large/haut
  - convertie en WebP (beaucoup plus léger)
  - rangée dans le dossier uploads/ et servie à l'adresse /uploads/<nom>.webp
"""

import re
import uuid
from datetime import datetime, timezone
from io import BytesIO

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from PIL import Image, ImageOps, UnidentifiedImageError

from ..config import DOSSIER_UPLOADS, TAILLE_MAX_IMAGE_MO
from ..models import Admin
from ..schemas import ImageSortie
from ..securite import admin_connecte

routeur = APIRouter(prefix="/admin/images", tags=["Images"])

TAILLE_MAX_PIXELS = 2000
FORMATS_ACCEPTES = {"JPEG", "PNG", "WEBP"}
# Noms de fichiers autorisés à la suppression (évite les "../" malveillants)
NOM_VALIDE = re.compile(r"^[a-z0-9-]+\.webp$")


def _decrire(chemin) -> ImageSortie:
    infos = chemin.stat()
    return ImageSortie(
        nom=chemin.name,
        url=f"/uploads/{chemin.name}",
        taille=infos.st_size,
        modifie_le=datetime.fromtimestamp(infos.st_mtime, tz=timezone.utc),
    )


@routeur.get("", response_model=list[ImageSortie])
def lister(_admin: Admin = Depends(admin_connecte)):
    fichiers = [f for f in DOSSIER_UPLOADS.glob("*.webp") if f.is_file()]
    fichiers.sort(key=lambda f: f.stat().st_mtime, reverse=True)  # les plus récentes d'abord
    return [_decrire(f) for f in fichiers]


def _nom_propre(nom_origine: str) -> str:
    """'Photo Édith 2024.JPG' → 'photo-edith-2024-3f9a1c.webp'"""
    base = nom_origine.rsplit(".", 1)[0].lower()
    base = (
        base.replace("é", "e").replace("è", "e").replace("ê", "e").replace("à", "a")
        .replace("ç", "c").replace("ô", "o").replace("î", "i").replace("ù", "u")
    )
    base = re.sub(r"[^a-z0-9]+", "-", base).strip("-")[:50] or "image"
    return f"{base}-{uuid.uuid4().hex[:6]}.webp"


@routeur.post("", response_model=ImageSortie, status_code=status.HTTP_201_CREATED)
async def envoyer(fichier: UploadFile = File(...), _admin: Admin = Depends(admin_connecte)):
    octets = await fichier.read(TAILLE_MAX_IMAGE_MO * 1024 * 1024 + 1)
    if len(octets) > TAILLE_MAX_IMAGE_MO * 1024 * 1024:
        raise HTTPException(status.HTTP_413_REQUEST_ENTITY_TOO_LARGE, f"Image trop lourde (max {TAILLE_MAX_IMAGE_MO} Mo)")

    try:
        image = Image.open(BytesIO(octets))
        format_image = image.format
        image.load()
    except (UnidentifiedImageError, OSError):
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Ce fichier n'est pas une image valide")
    if format_image not in FORMATS_ACCEPTES:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Formats acceptés : JPG, PNG, WebP")

    # Remet la photo dans le bon sens (photos de téléphone) puis la réduit
    image = ImageOps.exif_transpose(image)
    image.thumbnail((TAILLE_MAX_PIXELS, TAILLE_MAX_PIXELS))
    # Garde la transparence si l'image en a une (PNG détouré…)
    image = image.convert("RGBA" if image.mode in ("RGBA", "LA", "P") else "RGB")

    chemin = DOSSIER_UPLOADS / _nom_propre(fichier.filename or "image")
    image.save(chemin, "WEBP", quality=82, method=6)
    return _decrire(chemin)


@routeur.delete("/{nom}", status_code=status.HTTP_204_NO_CONTENT)
def supprimer(nom: str, _admin: Admin = Depends(admin_connecte)):
    if not NOM_VALIDE.match(nom):
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Nom de fichier invalide")
    chemin = DOSSIER_UPLOADS / nom
    if not chemin.is_file():
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Image introuvable")
    chemin.unlink()
