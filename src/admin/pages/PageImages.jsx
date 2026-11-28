// =============================================================
// PageImages.jsx — les images
//
// 1. Images du site : remplacer les photos fixes (portrait, chapitres, fonds…)
// 2. Médiathèque    : toutes les images envoyées (ajouter, copier le lien, supprimer)
// =============================================================

import { useCallback, useEffect, useRef, useState } from 'react'
import { FaUpload, FaTrash, FaLink } from 'react-icons/fa6'
import { urlImage } from '../../api/client'
import { IMAGES_SITE } from '../../data/imagesSite'
import { useAdmin, useParametres } from '../contexteAdmin'
import ChampImage from '../composants/ChampImage'

function tailleLisible(octets) {
  return octets > 1024 * 1024 ? `${(octets / 1024 / 1024).toFixed(1)} Mo` : `${Math.round(octets / 1024)} Ko`
}

// ---------- 1. Images du site ----------
function ImagesDuSite() {
  const { notifier } = useAdmin()
  const { parametres, enregistrerParametres } = useParametres()

  async function changerImage(cle, chemin) {
    try {
      await enregistrerParametres({ ...parametres, images: { ...parametres.images, [cle]: chemin } })
      notifier(chemin ? 'Image remplacée ✓' : 'Image d’origine rétablie')
    } catch (e) {
      notifier(e.message, 'erreur')
    }
  }

  return (
    <section className="admin-section">
      <h2>Images du site</h2>
      <p className="admin-aide">Choisis une image pour remplacer celle d’origine. Le changement est visible tout de suite sur le site.</p>
      <div className="admin-grille-emplacements">
        {IMAGES_SITE.map(({ cle, libelle, conseil, parDefaut }) => (
          <div key={cle} className="admin-carte admin-emplacement">
            <ChampImage
              libelle={libelle}
              valeur={parametres.images[cle] || null}
              parDefaut={parDefaut}
              onChange={(chemin) => changerImage(cle, chemin)}
              texteRetirer="Remettre l’originale"
            />
            <p className="admin-aide">{conseil}</p>
          </div>
        ))}
      </div>
    </section>
  )
}

// ---------- 2. Médiathèque ----------
function Mediatheque() {
  const { appelerApiAdmin, notifier } = useAdmin()
  const { parametres } = useParametres()
  const [images, setImages] = useState(null)
  const [envoisEnCours, setEnvoisEnCours] = useState(0)
  const champFichier = useRef(null)

  const charger = useCallback(() => {
    appelerApiAdmin('/admin/images')
      .then(setImages)
      .catch((e) => notifier(e.message, 'erreur'))
  }, [appelerApiAdmin, notifier])

  useEffect(charger, [charger])

  // On peut envoyer plusieurs images d'un coup
  async function envoyer(evenement) {
    const fichiers = [...evenement.target.files]
    evenement.target.value = ''
    setEnvoisEnCours(fichiers.length)
    for (const fichier of fichiers) {
      try {
        await appelerApiAdmin('/admin/images', { methode: 'POST', fichier })
      } catch (e) {
        notifier(`${fichier.name} : ${e.message}`, 'erreur')
      }
      setEnvoisEnCours((n) => n - 1)
    }
    charger()
  }

  async function copierLien(image) {
    try {
      await navigator.clipboard.writeText(urlImage(image.url))
      notifier('Lien copié ✓')
    } catch {
      notifier(urlImage(image.url), 'info')
    }
  }

  async function supprimer(image) {
    // Image utilisée comme "image du site" ? On prévient.
    const utilisee = Object.values(parametres.images).includes(image.url)
    const message = utilisee
      ? 'Cette image est utilisée sur le site (Images du site). La supprimer quand même ?'
      : 'Supprimer cette image ? Si elle est utilisée dans un événement ou un article, elle n’y apparaîtra plus.'
    if (!window.confirm(message)) return
    try {
      await appelerApiAdmin(`/admin/images/${image.nom}`, { methode: 'DELETE' })
      notifier('Image supprimée')
      charger()
    } catch (e) {
      notifier(e.message, 'erreur')
    }
  }

  return (
    <section className="admin-section">
      <div className="admin-entete-page">
        <div>
          <h2>Médiathèque</h2>
          <p className="admin-aide">JPG, PNG ou WebP. Les images sont automatiquement allégées (WebP, 2000 px max).</p>
        </div>
        <input ref={champFichier} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={envoyer} />
        <button className="admin-bouton admin-bouton--plein" onClick={() => champFichier.current.click()} disabled={envoisEnCours > 0}>
          <FaUpload /> {envoisEnCours > 0 ? `Envoi… (${envoisEnCours})` : 'Envoyer des images'}
        </button>
      </div>

      {images === null && <p className="admin-aide">Chargement…</p>}
      {images?.length === 0 && <div className="admin-carte admin-vide">Aucune image envoyée pour l’instant.</div>}

      <div className="admin-grille-images">
        {images?.map((image) => (
          <figure key={image.nom} className="admin-image">
            <img src={urlImage(image.url)} alt={image.nom} loading="lazy" />
            <figcaption>
              <span className="admin-image__nom" title={image.nom}>
                {image.nom}
              </span>
              <span className="admin-aide">{tailleLisible(image.taille)}</span>
              <div className="admin-image__actions">
                <button className="admin-bouton-icone" onClick={() => copierLien(image)} aria-label="Copier le lien">
                  <FaLink />
                </button>
                <button className="admin-bouton-icone admin-bouton-icone--danger" onClick={() => supprimer(image)} aria-label="Supprimer">
                  <FaTrash />
                </button>
              </div>
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  )
}

function PageImages() {
  return (
    <div>
      <div className="admin-entete-page">
        <h1>Images</h1>
      </div>
      <ImagesDuSite />
      <Mediatheque />
    </div>
  )
}

export default PageImages
