// =============================================================
// SectionEvenement.jsx — "Dernier événement" / "Nos événements"
//
// - Ordinateur : photo du public en fond + grande carte blanche
// - Tablette   : en-tête "Nos événements" + flèches, carte horizontale
// - Téléphone  : en-tête, carte verticale (photo en haut), pagination
//
// Les événements viennent du panel admin (API).
// S'il n'y en a aucun (ou si l'API ne répond pas), on affiche
// l'événement écrit dans data/contenu.xx.js (contenuEvenement).
// Avec plusieurs événements : flèches + points pour passer de l'un à l'autre.
// =============================================================

import { useEffect, useState } from 'react'
import { FaLocationDot, FaChevronLeft, FaChevronRight } from 'react-icons/fa6'
import './SectionEvenement.css'
import BoutonDore from './BoutonDore'
import Apparition from './Apparition'
import { useContenu, useImageSite, useLangue, useSrcSetSite } from '../i18n/LangueContext'
import { apiDisponible, appelerApi, urlImage } from '../api/client'

// Transforme "2026-10-12" en "12 oct. 2026" (ou "Oct 12, 2026" en anglais…)
function formaterDate(dateTexte, langue) {
  if (!dateTexte) return null
  // T12:00 : évite qu'un fuseau horaire décale la date d'un jour
  const date = new Date(`${dateTexte}T12:00:00`)
  return new Intl.DateTimeFormat(langue, { day: 'numeric', month: 'short', year: 'numeric' }).format(date)
}

function SectionEvenement() {
  const { langue } = useLangue()
  // useContenu() : les textes dans la langue choisie (FR / EN / PT)
  const textes = useContenu().contenuEvenement
  const { surtitre, titreSection, texteBouton, altPhoto, precedent, suivant } = textes
  const image = useImageSite()
  const srcset = useSrcSetSite()

  // Les événements publiés dans l'admin ([] tant qu'ils ne sont pas chargés)
  const [evenementsApi, setEvenementsApi] = useState([])
  // Position de l'événement affiché dans la liste
  const [indexActif, setIndexActif] = useState(0)

  // Chargement des événements au démarrage
  useEffect(() => {
    if (!apiDisponible) return
    // "actif" évite de modifier l'état si le composant a disparu entre-temps
    let actif = true
    appelerApi('/evenements')
      .then((liste) => actif && setEvenementsApi(liste))
      .catch(() => {}) // API injoignable : on garde l'événement de secours
    return () => {
      actif = false
    }
  }, [])

  // On met tous les événements sous la même forme, qu'ils viennent de l'API ou du code
  const evenements = evenementsApi.length
    ? evenementsApi.map((evenement) => {
        // La traduction de la langue choisie, sinon le français
        const traduction = evenement.traductions[langue]?.titre ? evenement.traductions[langue] : evenement.traductions.fr
        return {
          id: evenement.id,
          titre: traduction.titre,
          description: traduction.description,
          // Texte alternatif de la photo saisi dans l'admin (sinon : le titre de l'événement)
          altPhoto: traduction.alt_image,
          lieu: evenement.lieu,
          date: formaterDate(evenement.date_evenement, langue),
          photo: urlImage(evenement.image) || image('photoEvenement'),
          lien: evenement.lien || '/actualites',
        }
      })
    : [{ id: 'local', titre: textes.titre, description: textes.description, lieu: textes.lieu, date: null, photo: image('photoEvenement'), lien: '/actualites' }]

  const nombre = evenements.length
  // Si la liste a rétréci, on ne sort pas des limites
  const evenement = evenements[Math.min(indexActif, nombre - 1)]
  const plusieurs = nombre > 1

  // % nombre : après le dernier on revient au premier (et inversement)
  const allerPrecedent = () => setIndexActif((index) => (index - 1 + nombre) % nombre)
  const allerSuivant = () => setIndexActif((index) => (index + 1) % nombre)

  // "Kinshasa · 12 oct. 2026"
  const lieuEtDate = [evenement.lieu, evenement.date].filter(Boolean).join(' · ')
  const lienExterne = /^https?:\/\//.test(evenement.lien)

  return (
    <section className="section-evenement" id="evenement">
      <img src={image('fondEvenement')} srcSet={srcset('fondEvenement')} sizes="100vw" loading="lazy" alt="" className="section-evenement__fond" />

      {/* En-tête de section (tablette et téléphone) */}
      <div className="section-evenement__entete">
        <div>
          <p className="surtitre">{surtitre}</p>
          <h2 className="texte-manuscrit section-evenement__titre-section">{titreSection}</h2>
        </div>

        {/* Flèches (tablette) — actives seulement s'il y a plusieurs événements */}
        <div className="section-evenement__fleches">
          <button disabled={!plusieurs} onClick={allerPrecedent} aria-label={precedent}>
            <FaChevronLeft />
          </button>
          <button disabled={!plusieurs} onClick={allerSuivant} aria-label={suivant}>
            <FaChevronRight />
          </button>
        </div>
      </div>

      {/* Toute la carte apparaît en fondu au défilement */}
      <Apparition>
        {/* key : quand l'événement change, React recrée la carte → petite animation d'entrée */}
        <article className="section-evenement__carte section-evenement__carte--change" key={evenement.id}>
          <div className="section-evenement__media">
            <img src={evenement.photo} alt={evenement.altPhoto || evenement.titre || altPhoto} className="section-evenement__photo" />
            {/* Pastille du lieu, posée sur la photo (tablette et téléphone) */}
            {lieuEtDate && (
              <span className="pastille section-evenement__lieu">
                <FaLocationDot />
                {lieuEtDate}
              </span>
            )}
          </div>

          <div className="section-evenement__texte">
            {/* Petit libellé au-dessus du titre (ordinateur ; sur tablette/téléphone il est dans l'en-tête) */}
            <p className="section-evenement__surtitre">
              {surtitre}
              {lieuEtDate && <span className="section-evenement__surtitre-lieu"> — {lieuEtDate}</span>}
            </p>
            <h3 className="section-evenement__titre">{evenement.titre}</h3>
            <p className="section-evenement__description">{evenement.description}</p>
            <BoutonDore texte={texteBouton} lien={evenement.lien} externe={lienExterne} fleche />
          </div>
        </article>
      </Apparition>

      {/* Points de pagination : un par événement (cliquables) */}
      {plusieurs && (
        <div className="section-evenement__pagination">
          {evenements.map((element, index) => (
            <button
              key={element.id}
              className={index === indexActif ? 'est-actif' : ''}
              onClick={() => setIndexActif(index)}
              aria-label={`${index + 1} / ${nombre}`}
              aria-current={index === indexActif}
            />
          ))}
        </div>
      )}
    </section>
  )
}

export default SectionEvenement
