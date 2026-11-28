// =============================================================
// PageTextes.jsx — modifier tous les textes du site, langue par langue
//
// À gauche : la liste des sections (Accueil, À propos, Pied de page…)
// À droite : le formulaire de la section choisie, dans la langue choisie
//
// "Enregistrer" envoie TOUS les textes de la langue à l'API.
// "Revenir aux textes d'origine" efface les modifs de cette langue
// (le site réaffiche les textes écrits dans src/data/contenu.xx.js).
// =============================================================

import { useEffect, useMemo, useRef, useState } from 'react'
import { contenus } from '../../data/contenu'
import { useLangue } from '../../i18n/LangueContext'
import { fusionner } from '../../utils/fusion'
import { useAdmin } from '../contexteAdmin'
import OngletsLangues from '../composants/OngletsLangues'
import { EditeurValeur } from '../composants/EditeurTextes'

// Les sections, dans l'ordre du menu de gauche
const SECTIONS = [
  { cle: 'contenuAccueil', libelle: 'Accueil — grand bandeau' },
  { cle: 'contenuBiographie', libelle: 'Accueil — biographie' },
  { cle: 'contenuEvenement', libelle: 'Accueil — événements (textes fixes)' },
  { cle: 'contenuAPropos', libelle: 'Page À propos' },
  { cle: 'contenuActualites', libelle: 'Page Actualités' },
  { cle: 'contenuPiedDePage', libelle: 'Pied de page' },
  { cle: 'contenuSEO', libelle: 'Référencement Google (SEO)' },
  { cle: 'liensMenu', libelle: 'Menu (noms des pages)' },
  { cle: 'contenuNavigation', libelle: 'Menu (textes des boutons)' },
  { cle: 'contenuDefilement', libelle: 'Accueil — navigation entre sections' },
  { cle: 'contenuEnConstruction', libelle: 'Pages « bientôt disponible »' },
]

// Les textes d'une langue, prêts à être modifiés :
// textes du code + modifs déjà enregistrées, SANS les contacts et réseaux
// (ceux-là se gèrent dans "Footer & contacts")
function textesModifiables(langue, donneesSite) {
  const textes = structuredClone(fusionner(contenus[langue], donneesSite.contenus?.[langue]))
  const piedDePage = textes.contenuPiedDePage
  delete piedDePage.reseauxSociaux
  delete piedDePage.contacts.email
  delete piedDePage.contacts.telephone
  delete piedDePage.contacts.whatsapp
  return textes
}

function PageTextes() {
  const { donneesSite, rechargerSite } = useLangue()
  const { appelerApiAdmin, notifier } = useAdmin()

  const [langue, setLangue] = useState('fr')
  const [section, setSection] = useState(SECTIONS[0].cle)
  const [enregistrementEnCours, setEnregistrementEnCours] = useState(false)

  // Version enregistrée de chaque langue (pour savoir s'il y a des modifs non enregistrées)
  const versionsEnregistrees = useMemo(
    () => Object.fromEntries(Object.keys(contenus).map((code) => [code, textesModifiables(code, donneesSite)])),
    [donneesSite],
  )
  // Les brouillons en cours de modification : { fr: {...}, en: {...}, pt: {...} }
  const [brouillons, setBrouillons] = useState(versionsEnregistrees)

  // Si les données du site arrivent/changent pendant qu'on est sur la page,
  // on met à jour les langues qu'on n'a PAS encore modifiées (on ne perd jamais un brouillon)
  const versionsPrecedentes = useRef(versionsEnregistrees)
  useEffect(() => {
    const anciennes = versionsPrecedentes.current
    versionsPrecedentes.current = versionsEnregistrees
    setBrouillons((actuels) =>
      Object.fromEntries(
        Object.entries(actuels).map(([code, texte]) => [
          code,
          JSON.stringify(texte) === JSON.stringify(anciennes[code]) ? versionsEnregistrees[code] : texte,
        ]),
      ),
    )
  }, [versionsEnregistrees])

  const brouillon = brouillons[langue]
  // 📘 Comparer deux objets : on compare leur version texte (JSON)
  const modifie = (code) => JSON.stringify(brouillons[code]) !== JSON.stringify(versionsEnregistrees[code])
  const alertes = Object.fromEntries(Object.keys(contenus).map((code) => [code, modifie(code)]))
  const estPersonnalise = Boolean(donneesSite.contenus?.[langue])

  function modifierSection(nouvelleValeur) {
    setBrouillons((anciens) => ({ ...anciens, [langue]: { ...anciens[langue], [section]: nouvelleValeur } }))
  }

  async function enregistrer() {
    setEnregistrementEnCours(true)
    try {
      await appelerApiAdmin(`/admin/contenus/${langue}`, { methode: 'PUT', corps: brouillon })
      await rechargerSite()
      notifier(`Textes (${langue.toUpperCase()}) enregistrés ✓`)
    } catch (e) {
      notifier(e.message, 'erreur')
    } finally {
      setEnregistrementEnCours(false)
    }
  }

  function annulerModifs() {
    setBrouillons((anciens) => ({ ...anciens, [langue]: versionsEnregistrees[langue] }))
  }

  async function revenirAuxOriginaux() {
    if (!window.confirm(`Effacer TOUTES les modifications des textes en ${langue.toUpperCase()} et revenir aux textes d'origine ?`)) return
    try {
      await appelerApiAdmin(`/admin/contenus/${langue}`, { methode: 'DELETE' })
      await rechargerSite()
      setBrouillons((anciens) => ({ ...anciens, [langue]: textesModifiables(langue, { contenus: {} }) }))
      notifier('Textes d’origine rétablis')
    } catch (e) {
      notifier(e.message, 'erreur')
    }
  }

  const libelleSection = SECTIONS.find((s) => s.cle === section).libelle

  return (
    <div>
      <div className="admin-entete-page">
        <div>
          <h1>Textes du site</h1>
          <p className="admin-aide">Choisis la langue et la section, modifie, puis enregistre. Un point orange = modifs non enregistrées.</p>
        </div>
      </div>

      <OngletsLangues langue={langue} onChange={setLangue} alertes={alertes} />

      <div className="admin-textes">
        <nav className="admin-textes__sections" aria-label="Sections">
          {SECTIONS.map(({ cle, libelle }) => (
            <button key={cle} className={`admin-textes__section ${section === cle ? 'est-actif' : ''}`} onClick={() => setSection(cle)}>
              {libelle}
            </button>
          ))}
        </nav>

        <div className="admin-carte admin-textes__formulaire">
          <h2>{libelleSection}</h2>
          {/* key : on repart d'un formulaire neuf quand on change de section ou de langue */}
          <EditeurValeur
            key={`${langue}-${section}`}
            cle={section}
            libelle={libelleSection}
            valeur={brouillon[section]}
            onChange={modifierSection}
            sansTitre
          />
        </div>
      </div>

      {/* Barre d'actions collée en bas de l'écran */}
      <div className="admin-barre-actions">
        <span className="admin-aide">
          {alertes[langue] ? '● Modifications non enregistrées' : estPersonnalise ? 'Textes personnalisés' : 'Textes d’origine'}
        </span>
        <div className="admin-barre-actions__boutons">
          {estPersonnalise && (
            <button className="admin-bouton admin-bouton--discret" onClick={revenirAuxOriginaux}>
              Revenir aux textes d’origine
            </button>
          )}
          <button className="admin-bouton" onClick={annulerModifs} disabled={!alertes[langue]}>
            Annuler
          </button>
          <button className="admin-bouton admin-bouton--plein" onClick={enregistrer} disabled={!alertes[langue] || enregistrementEnCours}>
            {enregistrementEnCours ? 'Enregistrement…' : `Enregistrer (${langue.toUpperCase()})`}
          </button>
        </div>
      </div>
    </div>
  )
}

export default PageTextes
