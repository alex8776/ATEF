// =============================================================
// AdminApp.jsx — LE PANEL ADMIN (adresse "/admin")
//
// 1. Si l'API n'est pas configurée → message d'explication
// 2. Si on n'est pas connecté       → page de connexion
// 3. Sinon                           → menu à gauche + la page choisie
//
// Pages : Tableau de bord, Textes du site, Événements, Actualités,
//         Images, Footer & contacts, Mon compte
// =============================================================

import { useCallback, useEffect, useState } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import './admin.css'
import { apiDisponible, appelerApi, enregistrerJeton, lireJeton } from '../api/client'
import { ContexteAdmin } from './contexteAdmin'
import MiseEnPage from './composants/MiseEnPage'
import PageConnexion from './pages/PageConnexion'
import TableauDeBord from './pages/TableauDeBord'
import PageTextes from './pages/PageTextes'
import PageEvenements from './pages/PageEvenements'
import PageArticles from './pages/PageArticles'
import PageImages from './pages/PageImages'
import PageContacts from './pages/PageContacts'
import PageCompte from './pages/PageCompte'

function AdminApp() {
  // "verification" (au démarrage) → "connecte" ou "deconnecte"
  const [etat, setEtat] = useState(lireJeton() ? 'verification' : 'deconnecte')
  const [email, setEmail] = useState('')
  // Petit message en bas de l'écran ("Enregistré ✓", erreurs…)
  const [notification, setNotification] = useState(null)

  // Au démarrage : le jeton gardé dans le navigateur est-il encore valide ?
  useEffect(() => {
    if (etat !== 'verification') return
    appelerApi('/auth/moi')
      .then((admin) => {
        setEmail(admin.email)
        setEtat('connecte')
      })
      .catch(() => setEtat('deconnecte'))
  }, [etat])

  // Le titre de l'onglet du navigateur
  useEffect(() => {
    const ancienTitre = document.title
    document.title = 'Admin · A.T.E.F'
    // L'admin ne doit jamais apparaître dans Google
    let robots = document.head.querySelector('meta[name="robots"]')
    if (!robots) {
      robots = document.createElement('meta')
      robots.name = 'robots'
      document.head.appendChild(robots)
    }
    robots.content = 'noindex, nofollow'
    return () => {
      document.title = ancienTitre
    }
  }, [])

  const notifier = useCallback((message, type = 'succes') => {
    setNotification({ message, type, id: Date.now() })
  }, [])

  // La notification disparaît toute seule après 4 secondes
  useEffect(() => {
    if (!notification) return
    const minuteur = setTimeout(() => setNotification(null), 4000)
    return () => clearTimeout(minuteur)
  }, [notification])

  function quandConnecte(emailAdmin) {
    setEmail(emailAdmin)
    setEtat('connecte')
  }

  const deconnecter = useCallback(() => {
    enregistrerJeton(null)
    setEtat('deconnecte')
  }, [])

  // Appel à l'API qui gère tout seul l'erreur "connexion expirée"
  const appelerApiAdmin = useCallback(
    async (chemin, options) => {
      try {
        return await appelerApi(chemin, options)
      } catch (erreur) {
        if (erreur.statut === 401) {
          setEtat('deconnecte')
          notifier('Ta session a expiré, reconnecte-toi.', 'erreur')
        }
        throw erreur
      }
    },
    [notifier],
  )

  let contenu
  if (!apiDisponible) {
    contenu = (
      <div className="admin-ecran-centre">
        <div className="admin-carte admin-carte--etroite">
          <h1>API non configurée</h1>
          <p>
            Le panel admin a besoin de l’API. Crée un fichier <code>.env.local</code> à la racine du projet avec :
          </p>
          <pre>VITE_API_URL=http://localhost:8000</pre>
          <p>puis relance <code>npm run dev</code>.</p>
        </div>
      </div>
    )
  } else if (etat === 'verification') {
    contenu = <p className="admin-chargement">Vérification de la connexion…</p>
  } else if (etat === 'deconnecte') {
    contenu = <PageConnexion quandConnecte={quandConnecte} />
  } else {
    contenu = (
      <MiseEnPage email={email} deconnecter={deconnecter}>
        <Routes>
          <Route path="/admin" element={<TableauDeBord />} />
          <Route path="/admin/textes" element={<PageTextes />} />
          <Route path="/admin/evenements" element={<PageEvenements />} />
          <Route path="/admin/actualites" element={<PageArticles />} />
          <Route path="/admin/images" element={<PageImages />} />
          <Route path="/admin/contacts" element={<PageContacts />} />
          <Route path="/admin/compte" element={<PageCompte />} />
          {/* Adresse inconnue dans l'admin → retour au tableau de bord */}
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Routes>
      </MiseEnPage>
    )
  }

  return (
    <ContexteAdmin.Provider value={{ appelerApiAdmin, notifier, email }}>
      <div className="admin">
        {contenu}
        {notification && (
          <div key={notification.id} className={`admin-notification admin-notification--${notification.type}`} role="status">
            {notification.message}
          </div>
        )}
      </div>
    </ContexteAdmin.Provider>
  )
}

export default AdminApp
