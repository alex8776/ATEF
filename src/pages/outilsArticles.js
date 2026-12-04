// =============================================================
// outilsArticles.js — petites fonctions partagées par les pages d'actualités
// =============================================================

import { adresse, LANGUES_SITE } from '../data/adresses'

// Le slug (fin de l'adresse) d'un article dans une langue.
// Le français est dans article.slug ; les autres langues dans leurs traductions.
export function slugArticle(article, langue) {
  return (langue !== 'fr' && article.traductions?.[langue]?.slug) || article.slug
}

// L'adresse d'un article dans une langue : '/en/news/my-article'
export function adresseArticle(article, langue) {
  return adresse('article', langue, slugArticle(article, langue))
}

// Les adresses de l'article dans les 3 langues : { fr: '/fr/actualites/…', en: '/en/news/…', pt: … }
export function adressesArticle(article) {
  return Object.fromEntries(LANGUES_SITE.map((langue) => [langue, adresseArticle(article, langue)]))
}

// Les langues dans lesquelles l'article est VRAIMENT traduit (titre rempli).
// Les autres affichent le texte français : on ne les signale pas à Google (hreflang).
export function languesTraduites(article) {
  return LANGUES_SITE.filter((langue) => langue === 'fr' || article.traductions?.[langue]?.titre)
}

// La traduction d'un article dans la langue choisie.
// Si elle n'a pas été écrite (titre vide), on prend le français.
export function traductionArticle(article, langue) {
  const traduction = article.traductions[langue]
  return traduction?.titre ? traduction : article.traductions.fr
}

// "2026-11-28" → "28 novembre 2026" / "November 28, 2026" / "28 de novembro de 2026"
export function formaterDateLongue(dateTexte, langue) {
  if (!dateTexte) return ''
  const date = new Date(`${dateTexte}T12:00:00`)
  return new Intl.DateTimeFormat(langue, { day: 'numeric', month: 'long', year: 'numeric' }).format(date)
}

// Découpe le texte d'un article en blocs (séparés par une ligne vide).
// Un bloc qui commence par "## " est un intertitre (h2), par "### " un sous-intertitre (h3) :
//   decouperBlocs("Intro", ligne vide, "## Le programme", ligne vide, "Texte") →
//   [{ balise: 'p', texte: 'Intro' }, { balise: 'h2', texte: 'Le programme' }, { balise: 'p', texte: 'Texte' }]
// (Même règle côté serveur : atef-api/app/rendu.py → blocs_article)
export function decouperBlocs(texte) {
  return decouperParagraphes(texte).map((bloc) => {
    if (bloc.startsWith('### ')) return { balise: 'h3', texte: bloc.slice(4).trim() }
    if (bloc.startsWith('## ')) return { balise: 'h2', texte: bloc.slice(3).trim() }
    return { balise: 'p', texte: bloc }
  })
}

// Découpe le texte d'un article en paragraphes (séparés par une ligne vide)
export function decouperParagraphes(texte) {
  return (texte || '')
    .split(/\n\s*\n/)
    .map((paragraphe) => paragraphe.trim())
    .filter(Boolean)
}
