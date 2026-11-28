// =============================================================
// App.jsx — LE COMPOSANT PRINCIPAL
// Il contient ce qui est commun à toutes les pages
// (barre de navigation, pied de page, écran de chargement)
// et décide quelle page afficher selon l'adresse (le "routing").
// =============================================================

import { lazy, Suspense, useCallback, useState } from 'react'
import { Routes, Route, useLocation } from 'react-router-dom'

import EcranChargement from './components/EcranChargement'
import BarreNavigation from './components/BarreNavigation'
import PiedDePage from './components/PiedDePage'
import RemonterEnHaut from './components/RemonterEnHaut'

import PageAccueil from './pages/PageAccueil'
import PageAPropos from './pages/PageAPropos'
import PageEnConstruction from './pages/PageEnConstruction'
import PageActualites from './pages/PageActualites'
import PageArticle from './pages/PageArticle'

// 📘 lazy() : le code de l'admin n'est téléchargé QUE si on va sur /admin.
// Les visiteurs du site ne le chargent jamais → site plus léger.
const AdminApp = lazy(() => import('./admin/AdminApp'))

// L'animation du logo (4 à 5 secondes) ne se joue qu'UNE fois par visite :
// en revenant sur le site dans le même onglet, ou après un rechargement,
// le contenu s'affiche tout de suite. (sessionStorage = oublié à la fermeture de l'onglet)
const CLE_INTRO_VUE = 'atef-intro-vue'

function introDejaVue() {
  try {
    return sessionStorage.getItem(CLE_INTRO_VUE) === '1'
  } catch {
    return false
  }
}

function App() {
  // Au démarrage : écran de chargement affiché, sauf si l'intro a déjà été vue
  const [chargementTermine, setChargementTermine] = useState(introDejaVue)
  // passe à true dès que le logo commence à s'effacer → le site s'anime
  const [siteVisible, setSiteVisible] = useState(introDejaVue)

  // 📘 useCallback : "mémorise" une fonction pour qu'elle reste LA MÊME
  // d'un affichage à l'autre. Sans ça, à chaque fois qu'App se ré-affiche,
  // une nouvelle fonction serait créée → EcranChargement croirait qu'elle a
  // changé (elle est dans ses dépendances) et relancerait ses minuteurs.
  const afficherSite = useCallback(() => setSiteVisible(true), [])
  const terminerChargement = useCallback(() => {
    setChargementTermine(true)
    try {
      sessionStorage.setItem(CLE_INTRO_VUE, '1')
    } catch {
      // stockage indisponible : l'intro se rejouera, pas grave
    }
  }, [])

  // Sur l'accueil, le footer fait partie des "cartes" de la page (voir PageAccueil.jsx).
  // On ne l'affiche donc ici que pour les autres pages.
  const { pathname } = useLocation()
  const estAccueil = pathname === '/'

  // Le panel admin a sa propre mise en page (pas de menu ni de footer du site)
  if (pathname === '/admin' || pathname.startsWith('/admin/')) {
    return (
      <Suspense fallback={<p className="admin-chargement">Chargement de l’admin…</p>}>
        <AdminApp />
      </Suspense>
    )
  }

  return (
    // 📘 <> ... </> s'appelle un "Fragment" : un conteneur invisible.
    // Un composant doit toujours retourner UN SEUL élément parent.
    <>
      {/* 📘 Affichage conditionnel avec "&&" :
          si chargementTermine est false → on affiche l'écran de chargement
          si chargementTermine est true  → on n'affiche rien */}
      {!chargementTermine && (
        <EcranChargement
          quandFonduCommence={afficherSite}
          quandTermine={terminerChargement}
        />
      )}

      <RemonterEnHaut />
      {/* estVisible : la barre descend du haut quand le chargement est fini */}
      <BarreNavigation estVisible={siteVisible} />

      {/* 📘 CONCEPT REACT ROUTER : les routes
          Chaque <Route> associe une adresse (path) à une page (element).
          Ajouter une page = ajouter une ligne ici + un lien dans data/contenu.js */}
      <Routes>
        {/* On transmet l'info à la page d'accueil : son hero attend la fin
            du chargement pour lancer ses animations */}
        <Route path="/" element={<PageAccueil estPret={siteVisible} />} />
        <Route path="/a-propos" element={<PageAPropos />} />
        {/* page = le nom du titre à afficher (traduit dans data/contenu.xx.js → contenuEnConstruction) */}
        <Route path="/actualites" element={<PageActualites />} />
        {/* ":slug" = partie variable de l'adresse (le nom de l'article) */}
        <Route path="/actualites/:slug" element={<PageArticle />} />
        <Route path="/programme" element={<PageEnConstruction page="programme" />} />
        <Route path="/mentions-legales" element={<PageEnConstruction page="mentionsLegales" />} />
        <Route path="/confidentialite" element={<PageEnConstruction page="confidentialite" />} />
        {/* "*" = n'importe quelle autre adresse → page 404 */}
        <Route path="*" element={<PageEnConstruction page="introuvable" />} />
      </Routes>

      {!estAccueil && <PiedDePage />}
    </>
  )
}

export default App
