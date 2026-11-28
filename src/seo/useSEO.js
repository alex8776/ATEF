// =============================================================
// useSEO.js — LE RÉFÉRENCEMENT (SEO) DE CHAQUE PAGE
//
// À appeler en haut de chaque page :
//   useSEO({ page: 'aPropos' })                         → textes de contenuSEO.pages.aPropos
//   useSEO({ titre, description, image, type: 'article' }) → valeurs données directement
//   useSEO({ titre, indexer: false })                   → page à ne pas mettre dans Google
//
// Il met à jour, dans le <head> de la page :
//   - le titre de l'onglet et la description (ce que Google affiche)
//   - les balises Open Graph / Twitter (aperçus WhatsApp, Facebook, LinkedIn…)
//   - l'adresse "canonique" et les versions dans les autres langues (hreflang)
//   - les données structurées (JSON-LD) pour les articles
//
// Ces balises sont aussi écrites "en dur" dans les pages générées au build
// (scripts/pages-statiques.js) pour les robots qui n'exécutent pas JavaScript.
// =============================================================

import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { useContenu, useLangue } from '../i18n/LangueContext'
import { LANGUES } from '../data/contenu'
import { URL_SITE } from '../data/commun'

// Code de langue au format attendu par Facebook (og:locale)
export const LOCALES = { fr: 'fr_FR', en: 'en_GB', pt: 'pt_PT' }

// "/a-propos" → "https://…/ATEF/a-propos/" (+ "?lang=en" pour l'anglais et le portugais)
// Le "/" final évite une redirection de GitHub Pages (a-propos → a-propos/)
export function urlComplete(chemin, langue = 'fr') {
  const cheminPropre = chemin === '/' ? '/' : `${chemin.replace(/\/+$/, '')}/`
  return URL_SITE + cheminPropre + (langue === 'fr' ? '' : `?lang=${langue}`)
}

// Image relative ("/ATEF/assets/x.webp") → adresse complète (obligatoire pour Open Graph)
function imageComplete(image) {
  if (!image) return `${URL_SITE}/og-image.jpg`
  if (/^https?:\/\//.test(image)) return image
  return new URL(image, `${URL_SITE}/`).href
}

// Crée la balise si elle n'existe pas, puis met à jour son contenu
function balise(selecteur, creer, attribut, valeur) {
  let element = document.head.querySelector(selecteur)
  if (!element) {
    element = creer()
    document.head.appendChild(element)
  }
  element.setAttribute(attribut, valeur)
}

function meta(attributCle, cle, valeur) {
  balise(
    `meta[${attributCle}="${cle}"]`,
    () => {
      const element = document.createElement('meta')
      element.setAttribute(attributCle, cle)
      return element
    },
    'content',
    valeur,
  )
}

function lien(rel, valeur, hreflang) {
  const selecteur = hreflang ? `link[rel="${rel}"][hreflang="${hreflang}"]` : `link[rel="${rel}"]:not([hreflang])`
  balise(
    selecteur,
    () => {
      const element = document.createElement('link')
      element.setAttribute('rel', rel)
      if (hreflang) element.setAttribute('hreflang', hreflang)
      return element
    },
    'href',
    valeur,
  )
}

export function useSEO({ page, titre, description, image, type = 'website', indexer = true, donneesStructurees } = {}) {
  const { langue } = useLangue()
  const { contenuSEO } = useContenu()
  const { pathname } = useLocation()

  // Textes de la page (contenuSEO.pages.xxx) si on a donné "page"
  const textesPage = page ? contenuSEO.pages[page] || {} : {}
  const titreFinal = titre || textesPage.titre
  const descriptionFinale = description || textesPage.description || contenuSEO.descriptionParDefaut
  // Titre de l'onglet : "Actualités · A.T.E.F — Edith Assona" (l'accueil a déjà un titre complet)
  const titreOnglet = page === 'accueil' || !titreFinal ? titreFinal || contenuSEO.nomSite : `${titreFinal} · ${contenuSEO.nomSite}`
  const urlPage = urlComplete(pathname, langue)
  const urlImage = imageComplete(image)
  // 📘 JSON.stringify : on compare les données structurées par leur texte,
  // sinon l'effet se relancerait à chaque affichage (nouvel objet à chaque fois)
  const jsonLd = donneesStructurees ? JSON.stringify(donneesStructurees) : ''

  useEffect(() => {
    document.title = titreOnglet

    meta('name', 'description', descriptionFinale)
    meta('name', 'robots', indexer ? 'index, follow, max-image-preview:large' : 'noindex, follow')

    meta('property', 'og:site_name', contenuSEO.nomSite)
    meta('property', 'og:type', type)
    meta('property', 'og:title', titreFinal || contenuSEO.nomSite)
    meta('property', 'og:description', descriptionFinale)
    meta('property', 'og:url', urlPage)
    meta('property', 'og:image', urlImage)
    meta('property', 'og:locale', LOCALES[langue])

    meta('name', 'twitter:card', 'summary_large_image')
    meta('name', 'twitter:title', titreFinal || contenuSEO.nomSite)
    meta('name', 'twitter:description', descriptionFinale)
    meta('name', 'twitter:image', urlImage)

    // Adresse officielle de la page + ses versions dans les autres langues
    lien('canonical', urlPage)
    LANGUES.forEach(({ code }) => lien('alternate', urlComplete(pathname, code), code))
    lien('alternate', urlComplete(pathname, 'fr'), 'x-default')

    // Données structurées propres à la page (ex : un article)
    let script = document.getElementById('seo-donnees-page')
    if (jsonLd) {
      if (!script) {
        script = document.createElement('script')
        script.type = 'application/ld+json'
        script.id = 'seo-donnees-page'
        document.head.appendChild(script)
      }
      script.textContent = jsonLd
    } else if (script) {
      script.remove()
    }
  }, [titreOnglet, titreFinal, descriptionFinale, urlPage, urlImage, type, indexer, langue, pathname, contenuSEO.nomSite, jsonLd])
}
