// =============================================================
// SelecteurImage.jsx — fenêtre pour choisir une image
//   - dans la médiathèque (images déjà envoyées)
//   - ou en envoyant une nouvelle image depuis l'ordinateur / le téléphone
//
// Utilisation : <SelecteurImage quandChoisie={(chemin) => …} fermer={() => …} />
// "chemin" ressemble à "/uploads/photo-edith-3f9a1c.webp"
// =============================================================

import { useEffect, useRef, useState } from 'react'
import { FaXmark, FaUpload } from 'react-icons/fa6'
import { urlImage } from '../../api/client'
import { useAdmin } from '../contexteAdmin'

function SelecteurImage({ quandChoisie, fermer }) {
  const { appelerApiAdmin, notifier } = useAdmin()
  const [images, setImages] = useState(null) // null = en cours de chargement
  const [envoiEnCours, setEnvoiEnCours] = useState(false)
  // 📘 useRef : accès direct à l'<input type="file"> caché, pour l'ouvrir avec notre bouton
  const champFichier = useRef(null)

  useEffect(() => {
    appelerApiAdmin('/admin/images')
      .then(setImages)
      .catch((e) => {
        notifier(e.message, 'erreur')
        setImages([])
      })
  }, [appelerApiAdmin, notifier])

  // Fermer avec la touche Échap
  useEffect(() => {
    const surTouche = (e) => e.key === 'Escape' && fermer()
    window.addEventListener('keydown', surTouche)
    return () => window.removeEventListener('keydown', surTouche)
  }, [fermer])

  async function envoyer(evenement) {
    const fichier = evenement.target.files?.[0]
    evenement.target.value = '' // permet de renvoyer le même fichier plus tard
    if (!fichier) return
    setEnvoiEnCours(true)
    try {
      const image = await appelerApiAdmin('/admin/images', { methode: 'POST', fichier })
      quandChoisie(image.url) // une image qu'on vient d'envoyer est directement choisie
    } catch (e) {
      notifier(e.message, 'erreur')
    } finally {
      setEnvoiEnCours(false)
    }
  }

  return (
    <div className="admin-modale" role="dialog" aria-modal="true" aria-label="Choisir une image" onClick={fermer}>
      {/* stopPropagation : un clic DANS la fenêtre ne la ferme pas */}
      <div className="admin-modale__fenetre" onClick={(e) => e.stopPropagation()}>
        <div className="admin-modale__entete">
          <h2>Choisir une image</h2>
          <button className="admin-bouton-icone" onClick={fermer} aria-label="Fermer">
            <FaXmark />
          </button>
        </div>

        <input ref={champFichier} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={envoyer} />
        <button className="admin-bouton admin-bouton--plein" onClick={() => champFichier.current.click()} disabled={envoiEnCours}>
          <FaUpload /> {envoiEnCours ? 'Envoi en cours…' : 'Envoyer une nouvelle image'}
        </button>

        <p className="admin-aide">…ou choisis une image déjà envoyée :</p>

        {images === null && <p className="admin-aide">Chargement…</p>}
        {images?.length === 0 && <p className="admin-aide">La médiathèque est vide.</p>}

        <div className="admin-grille-images admin-grille-images--petite">
          {images?.map((image) => (
            <button key={image.nom} className="admin-vignette" onClick={() => quandChoisie(image.url)} title={image.nom}>
              <img src={urlImage(image.url)} alt={image.nom} loading="lazy" />
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

export default SelecteurImage
