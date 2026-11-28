// =============================================================
// fusion.js — Mélange deux objets de textes
//
// fusionner(textesDuCode, textesDeLAdmin) :
//   - ce que l'admin a modifié REMPLACE le texte du code
//   - ce que l'admin n'a pas (ex : un nouveau texte ajouté plus tard dans le code)
//     reste celui du code → le site n'affiche jamais de "trou"
//   - les tableaux (paragraphes, chapitres…) sont remplacés en entier
// =============================================================

function estObjet(valeur) {
  return valeur !== null && typeof valeur === 'object' && !Array.isArray(valeur)
}

export function fusionner(base, remplacement) {
  if (remplacement === undefined || remplacement === null) return base
  if (!estObjet(base) || !estObjet(remplacement)) return remplacement

  const resultat = { ...base }
  for (const cle of Object.keys(remplacement)) {
    resultat[cle] = fusionner(base[cle], remplacement[cle])
  }
  return resultat
}
