// =============================================================
// PageEvenements.jsx — ajouter, modifier, supprimer les événements
// Ils s'affichent dans la section "Dernier événement" de l'accueil
// (les plus récents d'abord, flèches pour passer de l'un à l'autre).
// =============================================================

import { useCallback, useEffect, useState } from 'react'
import { FaPlus, FaPen, FaTrash } from 'react-icons/fa6'
import { urlImage } from '../../api/client'
import { useAdmin } from '../contexteAdmin'
import OngletsLangues from '../composants/OngletsLangues'
import ChampImage from '../composants/ChampImage'
import ZoneTexte from '../composants/ZoneTexte'

// alt_image : texte qui décrit la photo (Google Images, lecteurs d'écran pour malvoyants)
const TRADUCTION_VIDE = { titre: '', description: '', alt_image: '' }

const EVENEMENT_VIDE = {
  lieu: '',
  date_evenement: '',
  image: null,
  lien: '',
  publie: true,
  traductions: { fr: { ...TRADUCTION_VIDE }, en: { ...TRADUCTION_VIDE }, pt: { ...TRADUCTION_VIDE } },
}

// ---------- Le formulaire (création ou modification) ----------
function FormulaireEvenement({ evenement, quandEnregistre, annuler }) {
  const { appelerApiAdmin, notifier } = useAdmin()
  // On complète les langues manquantes pour que tous les champs existent
  const [valeurs, setValeurs] = useState(() => ({
    ...EVENEMENT_VIDE,
    ...evenement,
    date_evenement: evenement?.date_evenement || '',
    lien: evenement?.lien || '',
    traductions: { ...EVENEMENT_VIDE.traductions, ...evenement?.traductions },
  }))
  const [langue, setLangue] = useState('fr')
  const [envoiEnCours, setEnvoiEnCours] = useState(false)

  const changer = (champ, valeur) => setValeurs((v) => ({ ...v, [champ]: valeur }))
  const changerTraduction = (champ, valeur) =>
    setValeurs((v) => ({ ...v, traductions: { ...v.traductions, [langue]: { ...v.traductions[langue], [champ]: valeur } } }))

  // Point orange sur les onglets EN / PT dont le titre est vide
  const alertes = { en: !valeurs.traductions.en.titre, pt: !valeurs.traductions.pt.titre }

  async function enregistrer(e) {
    e.preventDefault()
    if (!valeurs.traductions.fr.titre.trim()) {
      setLangue('fr')
      notifier('Le titre en français est obligatoire', 'erreur')
      return
    }
    setEnvoiEnCours(true)
    let lien = valeurs.lien.trim()
    // "www.monsite.com" → "https://www.monsite.com" (sinon le navigateur le prendrait pour une page du site)
    if (lien && !/^(\/|#|https?:\/\/)/.test(lien)) lien = `https://${lien}`
    const corps = {
      ...valeurs,
      date_evenement: valeurs.date_evenement || null, // champ vide → pas de date
      lien: lien || null,
    }
    try {
      if (evenement?.id) {
        await appelerApiAdmin(`/admin/evenements/${evenement.id}`, { methode: 'PUT', corps })
      } else {
        await appelerApiAdmin('/admin/evenements', { methode: 'POST', corps })
      }
      notifier('Événement enregistré ✓')
      quandEnregistre()
    } catch (erreur) {
      notifier(erreur.message, 'erreur')
    } finally {
      setEnvoiEnCours(false)
    }
  }

  const traduction = valeurs.traductions[langue]

  return (
    <form className="admin-carte" onSubmit={enregistrer}>
      <h2>{evenement?.id ? 'Modifier l’événement' : 'Nouvel événement'}</h2>

      <div className="admin-formulaire-deux-colonnes">
        <div className="admin-pile">
          <label className="admin-champ">
            <span>Lieu</span>
            <input value={valeurs.lieu} onChange={(e) => changer('lieu', e.target.value)} placeholder="Kinshasa" maxLength={120} />
          </label>
          <label className="admin-champ">
            <span>Date</span>
            <input type="date" value={valeurs.date_evenement} onChange={(e) => changer('date_evenement', e.target.value)} />
          </label>
          <label className="admin-champ">
            <span>Lien du bouton « Consulter » (optionnel)</span>
            <input
              value={valeurs.lien}
              onChange={(e) => changer('lien', e.target.value)}
              placeholder="/fr/actualites/mon-article  ou  https://…"
              maxLength={300}
            />
          </label>
          <label className="admin-case">
            <input type="checkbox" checked={valeurs.publie} onChange={(e) => changer('publie', e.target.checked)} />
            Publié (visible sur le site)
          </label>
        </div>

        <ChampImage libelle="Photo" valeur={valeurs.image} onChange={(chemin) => changer('image', chemin)} />
      </div>

      <OngletsLangues langue={langue} onChange={setLangue} alertes={alertes} />
      <div className="admin-pile">
        <label className="admin-champ">
          <span>Titre {langue === 'fr' && '*'}</span>
          <input value={traduction.titre} onChange={(e) => changerTraduction('titre', e.target.value)} maxLength={200} />
        </label>
        <label className="admin-champ">
          <span>Description</span>
          <ZoneTexte value={traduction.description} onChange={(e) => changerTraduction('description', e.target.value)} lignesMin={4} />
        </label>
        <label className="admin-champ">
          <span>Description de la photo (texte alternatif, pour Google et les malvoyants)</span>
          {/* "|| ''" : les événements créés avant cette version n'ont pas encore ce champ */}
          <input
            value={traduction.alt_image || ''}
            onChange={(e) => changerTraduction('alt_image', e.target.value)}
            placeholder="Ex : Edith Assona sur scène devant 2 000 personnes à Kinshasa"
            maxLength={200}
          />
        </label>
        {langue !== 'fr' && <p className="admin-aide">Si le titre est vide, le site affiche la version française.</p>}
      </div>

      <div className="admin-actions">
        <button type="button" className="admin-bouton" onClick={annuler}>
          Annuler
        </button>
        <button type="submit" className="admin-bouton admin-bouton--plein" disabled={envoiEnCours}>
          {envoiEnCours ? 'Enregistrement…' : 'Enregistrer'}
        </button>
      </div>
    </form>
  )
}

// ---------- La page : liste + formulaire ----------
function PageEvenements() {
  const { appelerApiAdmin, notifier } = useAdmin()
  const [evenements, setEvenements] = useState(null) // null = chargement
  // null = pas de formulaire ; {} = nouvel événement ; {...} = événement à modifier
  const [enEdition, setEnEdition] = useState(null)

  const charger = useCallback(() => {
    appelerApiAdmin('/admin/evenements')
      .then(setEvenements)
      .catch((e) => notifier(e.message, 'erreur'))
  }, [appelerApiAdmin, notifier])

  useEffect(charger, [charger])

  async function supprimer(evenement) {
    if (!window.confirm(`Supprimer « ${evenement.traductions.fr.titre} » ?`)) return
    try {
      await appelerApiAdmin(`/admin/evenements/${evenement.id}`, { methode: 'DELETE' })
      notifier('Événement supprimé')
      charger()
    } catch (e) {
      notifier(e.message, 'erreur')
    }
  }

  if (enEdition) {
    return (
      <FormulaireEvenement
        evenement={enEdition}
        annuler={() => setEnEdition(null)}
        quandEnregistre={() => {
          setEnEdition(null)
          charger()
        }}
      />
    )
  }

  return (
    <div>
      <div className="admin-entete-page">
        <div>
          <h1>Événements</h1>
          <p className="admin-aide">S’il n’y a aucun événement publié, l’accueil affiche l’événement écrit dans les textes du site.</p>
        </div>
        <button className="admin-bouton admin-bouton--plein" onClick={() => setEnEdition({})}>
          <FaPlus /> Nouvel événement
        </button>
      </div>

      {evenements === null && <p className="admin-aide">Chargement…</p>}
      {evenements?.length === 0 && <div className="admin-carte admin-vide">Aucun événement pour l’instant.</div>}

      <div className="admin-liste">
        {evenements?.map((evenement) => (
          <article key={evenement.id} className="admin-ligne">
            <div className="admin-ligne__image">{evenement.image && <img src={urlImage(evenement.image)} alt="" />}</div>
            <div className="admin-ligne__texte">
              <strong>{evenement.traductions.fr.titre}</strong>
              <span className="admin-aide">{[evenement.lieu, evenement.date_evenement].filter(Boolean).join(' · ')}</span>
            </div>
            <span className={`admin-statut ${evenement.publie ? 'admin-statut--publie' : ''}`}>{evenement.publie ? 'Publié' : 'Brouillon'}</span>
            <div className="admin-ligne__actions">
              <button className="admin-bouton-icone" onClick={() => setEnEdition(evenement)} aria-label="Modifier">
                <FaPen />
              </button>
              <button className="admin-bouton-icone admin-bouton-icone--danger" onClick={() => supprimer(evenement)} aria-label="Supprimer">
                <FaTrash />
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  )
}

export default PageEvenements
