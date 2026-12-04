// =============================================================
// LangueContext.jsx — LA LANGUE DU SITE + LES DONNÉES DE L'ADMIN
//
// 📘 CONCEPT REACT : le "Context"
// Normalement, une info passe d'un composant à l'autre par les props.
// Mais la langue (et les textes) sont utilisés PARTOUT (menu, sections, footer…).
// Le Context est une "boîte" placée tout en haut de l'application :
// n'importe quel composant peut y lire, sans passer par les props.
//
// LA LANGUE EST DANS L'ADRESSE : /fr/a-propos, /en/about, /pt/sobre.
// C'est l'adresse qui décide de la langue affichée (pas un simple "state") :
// chaque langue a ainsi sa propre adresse, que Google peut indexer et qu'on peut partager.
// Changer de langue = aller à l'adresse de la même page dans l'autre langue.
//
// Cette boîte contient :
//   - la langue affichée (fr / en / pt) et la fonction pour en changer
//   - les textes et réglages modifiés dans le panel admin (chargés depuis l'API)
//
// Utilisation dans un composant :
//   const { langue, changerLangue } = useLangue()  → la langue + la fonction pour la changer
//   const contenu = useContenu()                   → tous les textes dans la bonne langue
//   const image = useImageSite()                   → les images remplacées depuis l'admin
//   const lien = useLien()                         → lien('/a-propos') → '/en/about' (langue actuelle)
// =============================================================

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { contenus } from '../data/contenu'
import { adresse, LANGUE_PAR_DEFAUT, LANGUES_SITE, langueDuChemin, lireAdresse, localiserChemin } from '../data/adresses'
import { apiDisponible, appelerApi, urlImage } from '../api/client'
import { fusionner } from '../utils/fusion'
import { IMAGES_PAR_DEFAUT, SRCSET_PAR_DEFAUT } from '../data/imagesSite'

// Noms sous lesquels on retient des infos dans le navigateur
const CLE_STOCKAGE = 'atef-langue'
const CLE_CACHE_SITE = 'atef-site-cache'

// Données de l'admin "vides" : rien n'a été modifié → on affiche les textes du code
const DONNEES_VIDES = { contenus: {}, parametres: null }

// La langue "préférée" du visiteur, utilisée quand l'adresse n'en contient pas
// (adresse "/" → on l'envoie vers /fr, /en ou /pt ; panel admin) :
//   1. celle qu'il a choisie la dernière fois (gardée dans le navigateur)
//   2. sinon, la langue de son navigateur si on la propose (ex : un téléphone en anglais → 'en')
//   3. sinon, le français
export function languePreferee() {
  // 📘 try/catch : certains navigateurs (navigation privée…) bloquent le stockage.
  try {
    const langueRetenue = localStorage.getItem(CLE_STOCKAGE)
    if (LANGUES_SITE.includes(langueRetenue)) return langueRetenue
  } catch {
    // stockage indisponible : on continue
  }
  // navigator.language vaut par exemple "pt-BR" → on garde "pt"
  const langueNavigateur = (navigator.language || '').slice(0, 2).toLowerCase()
  if (LANGUES_SITE.includes(langueNavigateur)) return langueNavigateur
  return LANGUE_PAR_DEFAUT
}

function retenirLangue(langue) {
  try {
    localStorage.setItem(CLE_STOCKAGE, langue)
  } catch {
    // stockage indisponible : pas grave, le choix ne sera juste pas retenu
  }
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
  const location = useLocation()
  const naviguer = useNavigate()

  // La langue de l'adresse (/en/... → 'en'), sinon la langue préférée (pages sans langue : /admin)
  // 📘 useState(fonction) : la fonction n'est appelée qu'une fois, au démarrage
  const [langueSansAdresse, setLangueSansAdresse] = useState(languePreferee)
  const langue = langueDuChemin(location.pathname) || langueSansAdresse

  const [donneesSite, setDonneesSite] = useState(donneesEnCache)

  // Adresses de la page actuelle dans chaque langue, quand la page les connaît mieux que nous.
  // Ex : un article a un slug différent par langue → PageArticle les donne ici.
  // On retient aussi le "chemin" pour lequel elles valent (ignorées sur une autre page).
  const [adressesTraduites, setAdressesTraduites] = useState({ chemin: null, adresses: null })
  const enregistrerAdressesTraduites = useCallback(
    (adresses) => setAdressesTraduites({ chemin: adresses ? window.location.pathname : null, adresses }),
    [],
  )

  // À chaque changement de langue :
  //  - on met à jour <html lang="…"> (utile pour Google et les lecteurs d'écran)
  //  - on retient le choix pour la prochaine visite (adresse "/")
  useEffect(() => {
    document.documentElement.lang = langue
    retenirLangue(langue)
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

  // L'adresse de la page actuelle dans une autre langue
  function adresseDansLaLangue(nouvelleLangue) {
    const { pathname } = location
    if (adressesTraduites.chemin === pathname && adressesTraduites.adresses?.[nouvelleLangue]) {
      return adressesTraduites.adresses[nouvelleLangue]
    }
    const infos = lireAdresse(pathname)
    if (!infos) return adresse('accueil', nouvelleLangue) // page introuvable → accueil de la langue
    // Article dont on ne connaît pas encore le slug traduit → liste des actualités
    if (infos.page === 'article') return adresse('actualites', nouvelleLangue)
    return adresse(infos.page, nouvelleLangue)
  }

  function changerLangue(nouvelleLangue) {
    if (!LANGUES_SITE.includes(nouvelleLangue) || nouvelleLangue === langue) return
    // Pages sans langue dans l'adresse (panel admin) : on change seulement la langue préférée
    if (!langueDuChemin(location.pathname)) {
      setLangueSansAdresse(nouvelleLangue)
      return
    }
    // Sinon : on va à la même page, dans l'autre langue (le "#section" est gardé)
    naviguer(adresseDansLaLangue(nouvelleLangue) + location.hash)
  }

  // Passe à la langue suivante de la liste : FR → EN → PT → FR…
  function langueSuivante() {
    const position = LANGUES_SITE.indexOf(langue)
    // % (modulo) : après la dernière langue, on revient à la première
    changerLangue(LANGUES_SITE[(position + 1) % LANGUES_SITE.length])
  }

  return (
    <LangueContext.Provider
      value={{ langue, changerLangue, langueSuivante, donneesSite, rechargerSite, adresseDansLaLangue, enregistrerAdressesTraduites }}
    >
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

// Renvoie une fonction qui traduit un lien interne dans la langue affichée :
//   const lien = useLien()
//   <Link to={lien('/a-propos')}>  → '/en/about' si le site est en anglais
// Les liens externes ('https://…', 'mailto:…') ne sont pas modifiés.
export function useLien() {
  const { langue } = useLangue()
  return useCallback((chemin) => localiserChemin(chemin, langue), [langue])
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
