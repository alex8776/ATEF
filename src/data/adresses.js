// =============================================================
// adresses.js — LES ADRESSES (URL) DU SITE, DANS LES 3 LANGUES
//
// La langue fait partie de l'adresse, et chaque page a un nom traduit :
//   /fr/a-propos        /en/about        /pt/sobre
//   /fr/actualites/…    /en/news/…       /pt/noticias/…
//
// ⚠️ C'est LE fichier de référence : le site (React), le serveur (FastAPI, qui le lit
// au build via dist/seo/adresses.json) et le sitemap s'en servent tous.
// Changer un nom ici change l'adresse de la page partout (pense aux anciens liens partagés !).
//
// Utilisation :
//   adresse('aPropos', 'en')                  → '/en/about'
//   adresse('article', 'pt', 'o-meu-artigo')  → '/pt/noticias/o-meu-artigo'
//   adresse('accueil', 'fr')                  → '/fr'
// =============================================================

export const LANGUES_SITE = ['fr', 'en', 'pt']
export const LANGUE_PAR_DEFAUT = 'fr'

// Le morceau d'adresse de chaque page, par langue ('' = l'accueil de la langue)
export const SEGMENTS = {
  accueil: { fr: '', en: '', pt: '' },
  aPropos: { fr: 'a-propos', en: 'about', pt: 'sobre' },
  actualites: { fr: 'actualites', en: 'news', pt: 'noticias' },
  programme: { fr: 'programme', en: 'program', pt: 'programa' },
  mentionsLegales: { fr: 'mentions-legales', en: 'legal-notice', pt: 'aviso-legal' },
  confidentialite: { fr: 'confidentialite', en: 'privacy', pt: 'privacidade' },
}

// Construit l'adresse d'une page. "article" = une actualité (page "actualites" + son slug).
export function adresse(page, langue, slug = '') {
  if (page === 'article') return `/${langue}/${SEGMENTS.actualites[langue]}/${slug}`
  const segment = SEGMENTS[page]?.[langue]
  return segment ? `/${langue}/${segment}` : `/${langue}`
}

// Lit une adresse et dit de quelle page il s'agit :
//   '/en/news/my-article' → { langue: 'en', page: 'article', slug: 'my-article' }
//   '/pt/sobre'           → { langue: 'pt', page: 'aPropos', slug: '' }
// Renvoie null si l'adresse ne correspond à aucune page.
export function lireAdresse(chemin) {
  const [langue, segment = '', slug = '', ...reste] = chemin.replace(/^\/+|\/+$/g, '').split('/')
  if (!LANGUES_SITE.includes(langue) || reste.length) return null
  const page = Object.keys(SEGMENTS).find((nom) => SEGMENTS[nom][langue] === segment)
  if (!page) return null
  if (slug) return page === 'actualites' ? { langue, page: 'article', slug } : null
  return { langue, page, slug: '' }
}
