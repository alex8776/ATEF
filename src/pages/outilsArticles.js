// =============================================================
// outilsArticles.js — petites fonctions partagées par les pages d'actualités
// =============================================================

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

// Découpe le texte d'un article en paragraphes (séparés par une ligne vide)
export function decouperParagraphes(texte) {
  return (texte || '')
    .split(/\n\s*\n/)
    .map((paragraphe) => paragraphe.trim())
    .filter(Boolean)
}
