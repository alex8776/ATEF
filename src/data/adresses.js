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

// La langue au début d'une adresse : '/en/about' → 'en' ; '/admin' → null
export function langueDuChemin(chemin) {
  const premier = chemin.split('/')[1]
  return LANGUES_SITE.includes(premier) ? premier : null
}

// Traduit un lien interne dans la langue voulue.
// Les liens du menu et du pied de page sont écrits "à l'ancienne", en français et sans langue
// ('/a-propos', '/actualites/mon-article'), y compris dans les textes modifiés par l'admin :
//   localiserChemin('/a-propos', 'en')                → '/en/about'
//   localiserChemin('/actualites/mon-article', 'pt')  → '/pt/noticias/mon-article'
//   localiserChemin('/en/about', 'pt')                → '/pt/sobre'
//   localiserChemin('https://…' ou 'mailto:…', 'en')  → inchangé (lien externe)
export function localiserChemin(chemin, langue) {
  if (!chemin || !chemin.startsWith('/') || chemin.startsWith('//')) return chemin
  // On met de côté "?…" et "#…" pour les remettre à la fin
  const [, base, suite = ''] = chemin.match(/^([^?#]*)(.*)$/)

  const infos = lireAdresse(base)
  if (infos) {
    // Déjà une adresse avec langue : on change seulement la langue (sauf un article,
    // dont le slug est différent dans chaque langue : il est corrigé par sa page)
    if (infos.langue === langue) return chemin
    return (infos.page === 'article' ? adresse('article', langue, infos.slug) : adresse(infos.page, langue)) + suite
  }

  // Ancienne adresse française sans langue : '/', '/a-propos', '/actualites/xxx'…
  const [segment = '', slug = ''] = base.replace(/^\/+|\/+$/g, '').split('/')
  const page = Object.keys(SEGMENTS).find((nom) => SEGMENTS[nom].fr === segment)
  if (!page) return chemin
  if (slug) return page === 'actualites' ? adresse('article', langue, slug) + suite : chemin
  return adresse(page, langue) + suite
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
