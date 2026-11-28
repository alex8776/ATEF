// =============================================================
// TexteEnrichi.jsx — affiche un texte qui peut contenir des liens
//
// Dans data/contenu.js, un paragraphe peut être :
//   - un simple texte :  "Bonjour tout le monde"
//   - un tableau de morceaux, pour y glisser un lien :
//       [
//         "Sa rencontre avec le ",
//         { texte: 'Dr Raoul Ruben NJIONOU', lien: 'https://...' },
//         " est déterminante.",
//       ]
//     → les textes sont affichés tels quels,
//       les objets { texte, lien } deviennent des liens cliquables.
//
// Utilisation :  <p><TexteEnrichi contenu={paragraphe} /></p>
// =============================================================

function TexteEnrichi({ contenu }) {
  // Cas simple : c'est juste du texte → on l'affiche directement
  if (typeof contenu === 'string') {
    return contenu
  }

  // Sinon c'est un tableau : on affiche chaque morceau à la suite
  return contenu.map((morceau, index) => {
    if (typeof morceau === 'string') {
      return morceau
    }

    // Un objet { texte, lien } → un lien vers un autre site.
    // target="_blank" : s'ouvre dans un nouvel onglet
    // rel="noopener noreferrer" : sécurité pour les liens externes
    return (
      <a
        key={index}
        href={morceau.lien}
        target="_blank"
        rel="noopener noreferrer"
        className="lien-texte"
      >
        {morceau.texte}
      </a>
    )
  })
}

export default TexteEnrichi
