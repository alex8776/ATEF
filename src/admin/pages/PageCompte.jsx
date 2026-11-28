// =============================================================
// PageCompte.jsx — changer son mot de passe
// =============================================================

import { useState } from 'react'
import { useAdmin } from '../contexteAdmin'

function PageCompte() {
  const { appelerApiAdmin, notifier, email } = useAdmin()
  const [ancien, setAncien] = useState('')
  const [nouveau, setNouveau] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [envoiEnCours, setEnvoiEnCours] = useState(false)

  async function changer(e) {
    e.preventDefault()
    if (nouveau !== confirmation) {
      notifier('Les deux nouveaux mots de passe ne correspondent pas', 'erreur')
      return
    }
    setEnvoiEnCours(true)
    try {
      await appelerApiAdmin('/auth/mot-de-passe', { methode: 'PUT', corps: { ancien, nouveau } })
      notifier('Mot de passe changé ✓')
      setAncien('')
      setNouveau('')
      setConfirmation('')
    } catch (erreur) {
      notifier(erreur.message, 'erreur')
    } finally {
      setEnvoiEnCours(false)
    }
  }

  return (
    <div>
      <div className="admin-entete-page">
        <div>
          <h1>Mon compte</h1>
          <p className="admin-aide">Connecté en tant que {email}</p>
        </div>
      </div>

      <form className="admin-carte admin-carte--etroite admin-pile" onSubmit={changer}>
        <h2>Changer le mot de passe</h2>
        <label className="admin-champ">
          <span>Mot de passe actuel</span>
          <input type="password" value={ancien} onChange={(e) => setAncien(e.target.value)} autoComplete="current-password" required />
        </label>
        <label className="admin-champ">
          <span>Nouveau mot de passe (8 caractères minimum)</span>
          <input type="password" value={nouveau} onChange={(e) => setNouveau(e.target.value)} autoComplete="new-password" minLength={8} required />
        </label>
        <label className="admin-champ">
          <span>Confirme le nouveau mot de passe</span>
          <input type="password" value={confirmation} onChange={(e) => setConfirmation(e.target.value)} autoComplete="new-password" required />
        </label>
        <div className="admin-actions">
          <button type="submit" className="admin-bouton admin-bouton--plein" disabled={envoiEnCours}>
            {envoiEnCours ? 'Enregistrement…' : 'Changer le mot de passe'}
          </button>
        </div>
      </form>
    </div>
  )
}

export default PageCompte
