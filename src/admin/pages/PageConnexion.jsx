// =============================================================
// PageConnexion.jsx — formulaire email + mot de passe
// =============================================================

import { useState } from 'react'
import { appelerApi, enregistrerJeton } from '../../api/client'
import logoAtef from '../../assets/images/logo-atef.webp'

function PageConnexion({ quandConnecte }) {
  const [email, setEmail] = useState('')
  const [motDePasse, setMotDePasse] = useState('')
  const [erreur, setErreur] = useState('')
  const [envoiEnCours, setEnvoiEnCours] = useState(false)

  async function seConnecter(evenement) {
    // 📘 empêche le navigateur de recharger la page (comportement normal d'un formulaire)
    evenement.preventDefault()
    setErreur('')
    setEnvoiEnCours(true)
    try {
      const reponse = await appelerApi('/auth/connexion', {
        methode: 'POST',
        corps: { email, mot_de_passe: motDePasse },
      })
      enregistrerJeton(reponse.jeton)
      quandConnecte(reponse.email)
    } catch (e) {
      setErreur(e.message)
    } finally {
      setEnvoiEnCours(false)
    }
  }

  return (
    <div className="admin-ecran-centre admin-ecran-connexion">
      <form className="admin-carte admin-carte--etroite admin-connexion" onSubmit={seConnecter}>
        <img src={logoAtef} alt="A.T.E.F" className="admin-connexion__logo" />
        <h1>Espace administrateur</h1>

        <label className="admin-champ">
          <span>Email</span>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" required autoFocus />
        </label>

        <label className="admin-champ">
          <span>Mot de passe</span>
          <input
            type="password"
            value={motDePasse}
            onChange={(e) => setMotDePasse(e.target.value)}
            autoComplete="current-password"
            required
          />
        </label>

        {erreur && <p className="admin-erreur">{erreur}</p>}

        <button type="submit" className="admin-bouton admin-bouton--plein" disabled={envoiEnCours}>
          {envoiEnCours ? 'Connexion…' : 'Se connecter'}
        </button>
      </form>
    </div>
  )
}

export default PageConnexion
