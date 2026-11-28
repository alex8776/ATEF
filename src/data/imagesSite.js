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

export const IMAGES_SITE = [
  { cle: 'portraitAccueil', libelle: 'Accueil — portrait d’Edith', conseil: 'Photo détourée (fond transparent), verticale', parDefaut: portraitAccueil },
  { cle: 'fondAccueil', libelle: 'Accueil — fond du grand bandeau', conseil: 'Horizontale, très claire', parDefaut: fondPiece },
  { cle: 'photoBiographie', libelle: 'Accueil — photo de la carte biographie', conseil: 'Verticale', parDefaut: photoBiographie },
  { cle: 'fondEvenement', libelle: 'Accueil — fond de la section événements', conseil: 'Horizontale (public, salle)', parDefaut: fondEvenement },
  { cle: 'photoEvenement', libelle: 'Accueil — photo d’un événement sans image', conseil: 'Horizontale', parDefaut: photoEvenement },
  { cle: 'portraitAPropos', libelle: 'À propos — portrait du haut', conseil: 'Photo détourée, verticale', parDefaut: portraitAPropos },
  { cle: 'chapitre2008', libelle: 'À propos — chapitre « 2008 »', conseil: 'Verticale', parDefaut: chapitre2008 },
  { cle: 'chapitreRencontre', libelle: 'À propos — chapitre « La rencontre »', conseil: 'Horizontale', parDefaut: chapitreRencontre },
  { cle: 'chapitreTransmission', libelle: 'À propos — chapitre « La transmission »', conseil: 'Horizontale', parDefaut: chapitreTransmission },
  { cle: 'bandeauCitation', libelle: 'À propos — bandeau de la citation', conseil: 'Horizontale, large', parDefaut: bandeauCitation },
]

// Même chose sous forme de "dictionnaire" : IMAGES_PAR_DEFAUT.portraitAccueil → l'image d'origine
export const IMAGES_PAR_DEFAUT = Object.fromEntries(IMAGES_SITE.map((image) => [image.cle, image.parDefaut]))
