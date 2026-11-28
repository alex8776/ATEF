// =============================================================
// commun.js — LES DONNÉES QUI NE SE TRADUISENT PAS
// Coordonnées, réseaux sociaux, liens… : identiques dans les 3 langues.
// On les écrit UNE seule fois ici, et chaque fichier de langue les réutilise.
// =============================================================

// Adresse publique du site (sans "/" à la fin) : sert au référencement (SEO),
// aux aperçus de liens (WhatsApp, Facebook…) et au sitemap.
// Avec un nom de domaine plus tard : mets VITE_URL_SITE=https://mondomaine.com dans .env / GitHub.
// 📘 "?." : si import.meta.env n'existe pas (script Node du build), on ne plante pas
export const URL_SITE = (import.meta.env?.VITE_URL_SITE || 'https://alex8776.github.io/ATEF').replace(/\/$/, '')

// Site web du Dr Raoul Ruben NJIONOU (bio de l'accueil + page À propos)
export const lienSiteRaoulRuben = 'https://www.raoulrubennjionou.com/'

// Adresses des pages du site ("chemin" = l'adresse dans le navigateur)
export const chemins = {
  accueil: '/',
  aPropos: '/a-propos',
  actualites: '/actualites',
  programme: '/programme',
  mentionsLegales: '/mentions-legales',
  confidentialite: '/confidentialite',
}

// ⚠️ EXEMPLES : remplace ces coordonnées par les vraies avant la mise en ligne
export const contacts = {
  email: 'contact@atef-exemple.com',
  telephone: '+243 81 000 00 00',
  whatsapp: '+243810000000', // sans espaces : utilisé dans le lien wa.me
}

// "reseau" sert à choisir la bonne icône dans PiedDePage.jsx
export const reseauxSociaux = [
  { reseau: 'facebook', url: 'https://facebook.com/' },
  { reseau: 'instagram', url: 'https://instagram.com/' },
  { reseau: 'linkedin', url: 'https://linkedin.com/' },
  { reseau: 'youtube', url: 'https://youtube.com/' },
]
