// =============================================================
// LangueContext.jsx — LA LANGUE DU SITE + LES DONNÉES DE L'ADMIN
//
// 📘 CONCEPT REACT : le "Context"
// Normalement, une info passe d'un composant à l'autre par les props.
// Mais la langue (et les textes) sont utilisés PARTOUT (menu, sections, footer…).
// Le Context est une "boîte" placée tout en haut de l'application :
// n'importe quel composant peut y lire, sans passer par les props.
//
// Cette boîte contient :
//   - la langue choisie (fr / en / pt)
//   - les textes et réglages modifiés dans le panel admin (chargés depuis l'API)
//
// Utilisation dans un composant :
//   const { langue, changerLangue } = useLangue()  → la langue + la fonction pour la changer
//   const contenu = useContenu()                   → tous les textes dans la bonne langue
//   const image = useImageSite()                   → les images remplacées depuis l'admin
// =============================================================

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { contenus, LANGUES } from '../data/contenu'
import { apiDisponible, appelerApi, urlImage } from '../api/client'
import { fusionner } from '../utils/fusion'
import { IMAGES_PAR_DEFAUT, SRCSET_PAR_DEFAUT } from '../data/imagesSite'

// Langue utilisée si on ne sait pas quoi choisir
const LANGUE_PAR_DEFAUT = 'fr'

// Noms sous lesquels on retient des infos dans le navigateur
const CLE_STOCKAGE = 'atef-langue'
const CLE_CACHE_SITE = 'atef-site-cache'

// Liste des codes disponibles : ['fr', 'en', 'pt']
const CODES_LANGUES = LANGUES.map((langue) => langue.code)

// Données de l'admin "vides" : rien n'a été modifié → on affiche les textes du code
const DONNEES_VIDES = { contenus: {}, parametres: null }

// Robots (Google, Facebook, WhatsApp…) : ils doivent voir la version française
// par défaut, comme les balises écrites dans index.html
const EST_ROBOT = /bot|crawler|spider|crawling|facebookexternalhit|whatsapp|slurp|lighthouse/i.test(navigator.userAgent)

// Choisit la langue au premier chargement du site :
//   1. celle de l'adresse : ?lang=en ou ?lang=pt (liens partagés, Google)
//   2. celle que le visiteur a choisie la dernière fois (gardée dans le navigateur)
//   3. sinon, la langue de son navigateur si on la propose (ex: un téléphone en anglais → 'en')
//   4. sinon, le français
function langueDeDepart() {
  const langueAdresse = new URLSearchParams(window.location.search).get('lang')
  if (CODES_LANGUES.includes(langueAdresse)) return langueAdresse
  if (EST_ROBOT) return LANGUE_PAR_DEFAUT

  // 📘 try/catch : certains navigateurs (navigation privée…) bloquent le stockage.
  // Si ça plante, on ignore simplement l'étape 1.
  try {
    const langueRetenue = localStorage.getItem(CLE_STOCKAGE)
    if (CODES_LANGUES.includes(langueRetenue)) return langueRetenue
  } catch {
    // stockage indisponible : on continue
  }

  // navigator.language vaut par exemple "pt-BR" → on garde "pt"
  const langueNavigateur = (navigator.language || '').slice(0, 2).toLowerCase()
  if (CODES_LANGUES.includes(langueNavigateur)) return langueNavigateur

  return LANGUE_PAR_DEFAUT
}

// Les données de l'admin gardées de la dernière visite :
// le site s'affiche tout de suite avec les bons textes, sans attendre l'API
function donneesEnCache() {
  if (!apiDisponible) return DONNEES_VIDES
  try {
    return JSON.parse(localStorage.getItem(CLE_CACHE_SITE)) || DONNEES_VIDES
  } catch {
    return DONNEES_VIDES
  }
}

// 1) On crée la "boîte"
const LangueContext = createContext(null)

// 2) Le "fournisseur" : il entoure toute l'application (voir main.jsx)
export function LangueProvider({ children }) {
  // 📘 useState(fonction) : la fonction n'est appelée qu'une fois, au démarrage
  const [langue, setLangue] = useState(langueDeDepart)
  const [donneesSite, setDonneesSite] = useState(donneesEnCache)
  const location = useLocation()
  const naviguer = useNavigate()

  // L'adresse indique toujours la langue affichée : /a-propos?lang=en
  // (pas de ?lang pour le français). Chaque langue a ainsi sa propre adresse,
  // que Google peut indexer et qu'on peut partager.
  useEffect(() => {
    if (location.pathname.startsWith('/admin')) return
    const parametres = new URLSearchParams(location.search)
    if (langue === LANGUE_PAR_DEFAUT) parametres.delete('lang')
    else parametres.set('lang', langue)
    const recherche = parametres.toString() ? `?${parametres}` : ''
    if (recherche !== location.search) {
      // replace : on ne crée pas une nouvelle entrée dans l'historique (bouton Retour)
      naviguer({ pathname: location.pathname, search: recherche, hash: location.hash }, { replace: true })
    }
  }, [langue, location.pathname, location.search, location.hash, naviguer])

  // À chaque changement de langue :
  //  - on met à jour <html lang="…"> (utile pour Google et les lecteurs d'écran)
  //  - on retient le choix pour la prochaine visite
  useEffect(() => {
    document.documentElement.lang = langue
    try {
      localStorage.setItem(CLE_STOCKAGE, langue)
    } catch {
      // stockage indisponible : pas grave, le choix ne sera juste pas retenu
    }
  }, [langue])

  // Charge (ou recharge, après une modif dans l'admin) les données de l'API
  const rechargerSite = useCallback(async () => {
    if (!apiDisponible) return
    try {
      const donnees = await appelerApi('/site')
      setDonneesSite(donnees)
      try {
        localStorage.setItem(CLE_CACHE_SITE, JSON.stringify(donnees))
      } catch {
        // pas de cache possible : pas grave
      }
    } catch {
      // API injoignable : on garde ce qu'on a (cache ou textes du code)
    }
  }, [])

  // Au démarrage du site
  useEffect(() => {
    rechargerSite()
  }, [rechargerSite])

  function changerLangue(nouvelleLangue) {
    if (CODES_LANGUES.includes(nouvelleLangue)) setLangue(nouvelleLangue)
  }

  // Passe à la langue suivante de la liste : FR → EN → PT → FR…
  function langueSuivante() {
    const position = CODES_LANGUES.indexOf(langue)
    // % (modulo) : après la dernière langue, on revient à la première
    setLangue(CODES_LANGUES[(position + 1) % CODES_LANGUES.length])
  }

  return (
    <LangueContext.Provider value={{ langue, changerLangue, langueSuivante, donneesSite, rechargerSite }}>
      {children}
    </LangueContext.Provider>
  )
}

// 3) Les "hooks" pour lire la boîte depuis n'importe quel composant
export function useLangue() {
  const valeur = useContext(LangueContext)
  if (!valeur) {
    throw new Error('useLangue() doit être utilisé à l’intérieur de <LangueProvider>')
  }
  return valeur
}

// Assemble les textes d'une langue :
//   textes du code (contenu.xx.js)
//   + textes modifiés dans l'admin
//   + contacts et réseaux sociaux réglés dans l'admin
export function assemblerContenu(langue, donneesSite) {
  const contenu = fusionner(contenus[langue], donneesSite.contenus?.[langue])
  const parametres = donneesSite.parametres
  if (!parametres) return contenu

  const piedDePage = contenu.contenuPiedDePage
  return {
    ...contenu,
    contenuPiedDePage: {
      ...piedDePage,
      contacts: { ...piedDePage.contacts, ...parametres.contacts },
      reseauxSociaux: parametres.reseauxSociaux?.length ? parametres.reseauxSociaux : piedDePage.reseauxSociaux,
    },
  }
}

// Renvoie tous les textes du site dans la langue choisie
export function useContenu() {
  const { langue, donneesSite } = useLangue()
  // 📘 useMemo : ne refait l'assemblage que si la langue ou les données changent
  return useMemo(() => assemblerContenu(langue, donneesSite), [langue, donneesSite])
}

// Renvoie une fonction pour choisir une image du site :
//   const image = useImageSite()
//   <img src={image('portraitAccueil')} />
// → l'image choisie dans l'admin si elle existe, sinon celle d'origine (data/imagesSite.js)
export function useImageSite() {
  const { donneesSite } = useLangue()
  const images = donneesSite.parametres?.images || {}
  return (cle) => urlImage(images[cle]) || IMAGES_PAR_DEFAUT[cle]
}

// Renvoie une fonction qui donne le "srcset" d'une image du site :
//   const srcset = useSrcSetSite()
//   <img src={image('chapitre2008')} srcSet={srcset('chapitre2008')} sizes="…" />
// 📘 srcset = plusieurs tailles de la même image ; le navigateur télécharge
// la plus petite qui suffit (un téléphone ne prend pas la version ordinateur).
// → undefined si l'image a été remplacée dans l'admin (une seule taille dans ce cas)
export function useSrcSetSite() {
  const { donneesSite } = useLangue()
  const images = donneesSite.parametres?.images || {}
  return (cle) => (images[cle] ? undefined : SRCSET_PAR_DEFAUT[cle])
}
