// =============================================================
// contenu.js — LE SOMMAIRE DES TEXTES DU SITE
//
// Les textes sont rangés par langue, un fichier par langue :
//   - contenu.fr.js  → français
//   - contenu.en.js  → anglais
//   - contenu.pt.js  → portugais
//   - commun.js      → ce qui ne se traduit pas (contacts, liens…)
//
// Pour modifier un texte, on va dans le fichier de la langue concernée.
// Les composants ne lisent JAMAIS ces fichiers directement :
// ils utilisent useContenu() (voir i18n/LangueContext.jsx),
// qui donne automatiquement les textes de la langue choisie.
// =============================================================

import contenuFr from './contenu.fr'
import contenuEn from './contenu.en'
import contenuPt from './contenu.pt'

// Les langues proposées, dans l'ordre du bouton (FR → EN → PT → FR…)
//   - code    : identifiant de la langue
//   - libelle : ce qui est écrit sur le bouton
//   - nom     : nom complet (lu par les lecteurs d'écran)
export const LANGUES = [
  { code: 'fr', libelle: 'FR', nom: 'Français' },
  { code: 'en', libelle: 'EN', nom: 'English' },
  { code: 'pt', libelle: 'PT', nom: 'Português' },
]

// 📘 Un objet "dictionnaire" : contenus['en'] → tous les textes en anglais
export const contenus = {
  fr: contenuFr,
  en: contenuEn,
  pt: contenuPt,
}
