// =============================================================
// PageEnConstruction.jsx — page temporaire pour About, News, Programme
// en attendant leur maquette. Un seul composant pour 3 pages :
// on lui passe juste le titre à afficher en prop.
// =============================================================

import { Link } from 'react-router-dom'
import './PageEnConstruction.css'
import { useContenu, useLangue } from '../i18n/LangueContext'
import { adresse } from '../data/adresses'
import { useSEO } from '../seo/useSEO'

// page : quelle page afficher ("actualites", "programme"…) → sert à choisir le bon titre traduit
function PageEnConstruction({ page }) {
  const { titres, texte, retour } = useContenu().contenuEnConstruction
  const titre = titres[page]
  const { langue } = useLangue()
  // indexer: false → Google ne garde pas ces pages vides (ni la page introuvable)
  useSEO({ titre, indexer: false })

  return (
    <main className="page-en-construction">
      <h1 className="texte-manuscrit page-en-construction__titre">{titre}</h1>
      <p>{texte}</p>
      {/* Link (React Router) change de page SANS recharger le site.
          Pour les liens internes, on utilise Link plutôt que <a>. */}
      <Link to={adresse('accueil', langue)} className="page-en-construction__retour">
        {retour}
      </Link>
    </main>
  )
}

export default PageEnConstruction
