// =============================================================
// imagesSite.js — LES IMAGES DU SITE QU'ON PEUT CHANGER DEPUIS L'ADMIN
//
// Chaque "emplacement" a :
//   - cle       : son nom (utilisé dans le code et enregistré dans l'API)
//   - libelle   : où elle apparaît (affiché dans l'admin)
//   - conseil   : le format idéal (affiché dans l'admin)
//   - parDefaut : l'image d'origine, utilisée tant qu'on n'en a pas choisi une autre
//
// Pour rendre une nouvelle image modifiable : l'ajouter ici, puis dans le composant
// remplacer  src={monImage}  par  src={image('maCle')}  (voir useImageSite()).
// =============================================================

import fondPiece from '../assets/images/fond-piece.webp'
import portraitAccueil from '../assets/images/edith-portrait.webp'
import photoBiographie from '../assets/images/edith-conference.webp'
import fondEvenement from '../assets/images/fond-public.webp'
import photoEvenement from '../assets/images/edith-business-show.webp'
import portraitAPropos from '../assets/images/edith-a-propos.webp'
import chapitre2008 from '../assets/images/apropos-2008.webp'
import chapitreRencontre from '../assets/images/apropos-rencontre.webp'
import chapitreTransmission from '../assets/images/apropos-transmission.webp'
import bandeauCitation from '../assets/images/apropos-bandeau.webp'

// Versions plus petites (pour les téléphones) : le navigateur choisit la bonne taille (srcset)
import portraitAccueil640 from '../assets/images/edith-portrait-640.webp'
import fondEvenement800 from '../assets/images/fond-public-800.webp'
import portraitAPropos420 from '../assets/images/edith-a-propos-420.webp'
import chapitre2008_420 from '../assets/images/apropos-2008-420.webp'
import chapitreRencontre800 from '../assets/images/apropos-rencontre-800.webp'
import chapitreTransmission800 from '../assets/images/apropos-transmission-800.webp'
import bandeauCitation800 from '../assets/images/apropos-bandeau-800.webp'

// "tailles" : les versions disponibles de l'image d'origine et leur largeur en pixels
// (utilisées seulement tant que l'image n'a pas été remplacée dans l'admin)
export const IMAGES_SITE = [
  { cle: 'portraitAccueil', libelle: 'Accueil — portrait d’Edith', conseil: 'Photo détourée (fond transparent), verticale', parDefaut: portraitAccueil, tailles: [{ src: portraitAccueil640, largeur: 640 }, { src: portraitAccueil, largeur: 1024 }] },
  { cle: 'fondAccueil', libelle: 'Accueil — fond du grand bandeau', conseil: 'Horizontale, très claire', parDefaut: fondPiece },
  { cle: 'photoBiographie', libelle: 'Accueil — photo de la carte biographie', conseil: 'Verticale', parDefaut: photoBiographie },
  { cle: 'fondEvenement', libelle: 'Accueil — fond de la section événements', conseil: 'Horizontale (public, salle)', parDefaut: fondEvenement, tailles: [{ src: fondEvenement800, largeur: 800 }, { src: fondEvenement, largeur: 1440 }] },
  { cle: 'photoEvenement', libelle: 'Accueil — photo d’un événement sans image', conseil: 'Horizontale', parDefaut: photoEvenement },
  { cle: 'portraitAPropos', libelle: 'À propos — portrait du haut', conseil: 'Photo détourée, verticale', parDefaut: portraitAPropos, tailles: [{ src: portraitAPropos420, largeur: 420 }, { src: portraitAPropos, largeur: 670 }] },
  { cle: 'chapitre2008', libelle: 'À propos — chapitre « 2008 »', conseil: 'Verticale', parDefaut: chapitre2008, tailles: [{ src: chapitre2008_420, largeur: 420 }, { src: chapitre2008, largeur: 624 }] },
  { cle: 'chapitreRencontre', libelle: 'À propos — chapitre « La rencontre »', conseil: 'Horizontale', parDefaut: chapitreRencontre, tailles: [{ src: chapitreRencontre800, largeur: 800 }, { src: chapitreRencontre, largeur: 1200 }] },
  { cle: 'chapitreTransmission', libelle: 'À propos — chapitre « La transmission »', conseil: 'Horizontale', parDefaut: chapitreTransmission, tailles: [{ src: chapitreTransmission800, largeur: 800 }, { src: chapitreTransmission, largeur: 1200 }] },
  { cle: 'bandeauCitation', libelle: 'À propos — bandeau de la citation', conseil: 'Horizontale, large', parDefaut: bandeauCitation, tailles: [{ src: bandeauCitation800, largeur: 800 }, { src: bandeauCitation, largeur: 1536 }] },
]

// Même chose sous forme de "dictionnaire" : IMAGES_PAR_DEFAUT.portraitAccueil → l'image d'origine
export const IMAGES_PAR_DEFAUT = Object.fromEntries(IMAGES_SITE.map((image) => [image.cle, image.parDefaut]))

// srcset (liste des tailles) de chaque image d'origine : SRCSET_PAR_DEFAUT.chapitre2008 → "…-420.webp 420w, ….webp 624w"
export const SRCSET_PAR_DEFAUT = Object.fromEntries(
  IMAGES_SITE.filter((image) => image.tailles).map((image) => [
    image.cle,
    image.tailles.map(({ src, largeur }) => `${src} ${largeur}w`).join(', '),
  ]),
)
