// =============================================================
// PageAPropos.jsx — la page "À propos" (adresse "/a-propos")
// La biographie complète d'Edith Florence Assona.
//
// Ordre des blocs :
//   1. En-tête : portrait + nom + introduction
//   2. Les chapitres de son histoire (2008, la rencontre, la transmission)
//   3. Une citation mise en avant
//   4. Ses valeurs (3 cartes)
//   5. La conclusion + bouton retour
//
// Tous les textes viennent de data/contenu.fr.js / .en.js / .pt.js (contenuAPropos) :
// pour corriger une phrase, on modifie ces fichiers, pas celui-ci.
// =============================================================

import './PageAPropos.css'
import Apparition from '../components/Apparition'
import BoutonDore from '../components/BoutonDore'
import TexteEnrichi from '../components/TexteEnrichi'
import { useContenu, useImageSite, useSrcSetSite } from '../i18n/LangueContext'
import { useSEO } from '../seo/useSEO'

// Une photo par chapitre, DANS LE MÊME ORDRE que "chapitres" dans contenu.xx.js
//   - cle    : nom de l'image (modifiable dans l'admin → Images, voir data/imagesSite.js)
//   - format : "portrait" (photo verticale, cadre plus étroit) ou "paysage" (horizontale)
// (le texte "alt" de chaque photo est dans contenu.xx.js, car il se traduit)
const photosChapitres = [
  { cle: 'chapitre2008', format: 'portrait' },
  { cle: 'chapitreRencontre', format: 'paysage' },
  { cle: 'chapitreTransmission', format: 'paysage' },
]

function PageAPropos() {
  // 📘 "Déstructuration" : on sort chaque texte de l'objet dans sa propre variable
  const {
    surtitre,
    nom,
    sousTitre,
    introduction,
    chapitres,
    citation,
    titreValeurs,
    introValeurs,
    valeurs,
    conclusion,
    texteBouton,
    altPortrait,
  } = useContenu().contenuAPropos // textes dans la langue choisie (FR / EN / PT)
  // Fiche « En bref » : libellés (contenuAPropos.fiche) + faits sur Edith (contenuSEO.personne, modifiables dans l'admin)
  const { contenuAPropos, contenuSEO } = useContenu()
  const libellesFiche = contenuAPropos.fiche || {}
  const personne = contenuSEO.personne || {}
  const lieu = [personne.ville, personne.pays].filter(Boolean).join(', ')
  // Les lignes de la fiche (une ligne vide n'est pas affichée)
  const fiche = [
    { libelle: libellesFiche.activite, valeur: personne.activite },
    {
      libelle: libellesFiche.organisation,
      valeur: personne.organisation && `${personne.organisation}${personne.depuis ? ` (${libellesFiche.depuis} ${personne.depuis})` : ''}`,
    },
    { libelle: libellesFiche.lieu, valeur: lieu },
  ].filter((ligne) => ligne.valeur)
  // Images modifiables depuis l'admin (sinon : images d'origine)
  const image = useImageSite()
  // srcset : plusieurs tailles de chaque photo, le navigateur prend la plus petite qui suffit
  const srcset = useSrcSetSite()
  // Référencement : textes de contenuSEO.pages.aPropos, photo du portrait pour les aperçus de liens
  useSEO({ page: 'aPropos', image: image('portraitAPropos') })

  return (
    <main className="page-a-propos">
      {/* ---------- 1. En-tête ---------- */}
      <section className="page-a-propos__entete">
        <Apparition className="page-a-propos__colonne-photo">
          {/* Le cadre ivoire arrondi, la photo détourée est posée en bas */}
          <div className="page-a-propos__cadre-portrait">
            <img
              src={image('portraitAPropos')}
              srcSet={srcset('portraitAPropos')}
              sizes="(max-width: 768px) 90vw, (max-width: 1024px) 300px, 400px"
              fetchPriority="high" // la plus grande image en haut de page → chargée en premier
              alt={altPortrait}
              className="page-a-propos__portrait"
            />
          </div>
        </Apparition>

        {/* delai={150} : le texte arrive juste après la photo */}
        <Apparition delai={150} className="page-a-propos__colonne-texte">
          <p className="surtitre">{surtitre}</p>
          {/* <h1> : le titre principal de la page (un seul par page) */}
          <h1 className="texte-manuscrit page-a-propos__nom">{nom}</h1>
          <p className="page-a-propos__sous-titre">{sousTitre}</p>
          <p className="page-a-propos__introduction">{introduction}</p>

          {/* Fiche factuelle : Google et les IA s'en servent pour répondre à « Qui est Edith Assona ? » */}
          {fiche.length > 0 && (
            <dl className="page-a-propos__fiche" aria-label={libellesFiche.titre}>
              {fiche.map(({ libelle, valeur }) => (
                <div key={libelle} className="page-a-propos__fiche-ligne">
                  <dt>{libelle}</dt>
                  <dd>{valeur}</dd>
                </div>
              ))}
            </dl>
          )}
        </Apparition>
      </section>

      {/* ---------- 2. Les chapitres ---------- */}
      <section className="page-a-propos__chapitres">
        {/* On affiche un bloc par chapitre du tableau.
            Ici, le titre sert de "key" : il est unique pour chaque chapitre. */}
        {chapitres.map((chapitre, index) => {
          const photo = photosChapitres[index]
          // 📘 index % 2 === 1 : vrai pour le 2e, 4e… chapitre
          // → on inverse photo et texte, pour alterner gauche / droite
          const estInverse = index % 2 === 1

          return (
            <article
              key={chapitre.titre}
              className={`page-a-propos__chapitre ${estInverse ? 'page-a-propos__chapitre--inverse' : ''}`}
            >
              {/* "photo &&" : on n'affiche la photo que si elle existe */}
              {photo && (
                <Apparition className={`page-a-propos__cadre-photo page-a-propos__cadre-photo--${photo.format}`}>
                  <img
                    src={image(photo.cle)}
                    srcSet={srcset(photo.cle)}
                    // largeur affichée : toute la largeur sur téléphone, ~1 colonne sur ordinateur
                    sizes={photo.format === 'portrait' ? '(max-width: 768px) 300px, 340px' : '(max-width: 768px) 90vw, 480px'}
                    alt={chapitre.altPhoto}
                    loading="lazy"
                    className="page-a-propos__photo"
                  />
                </Apparition>
              )}

              <Apparition delai={150} className="page-a-propos__texte-chapitre">
                <p className="page-a-propos__repere">{chapitre.repere}</p>
                <h2 className="page-a-propos__titre-chapitre">{chapitre.titre}</h2>

                {chapitre.paragraphes.map((paragraphe, i) => (
                  <p key={i} className="page-a-propos__paragraphe">
                    {/* TexteEnrichi : affiche le texte ET les liens éventuels */}
                    <TexteEnrichi contenu={paragraphe} />
                  </p>
                ))}
              </Apparition>
            </article>
          )
        })}
      </section>

      {/* ---------- 3. La citation ---------- */}
      {/* Bandeau : grande photo + voile sombre + citation par-dessus */}
      <Apparition className="page-a-propos__bandeau">
        {/* alt="" : photo décorative, la citation est le vrai contenu */}
        <img
          src={image('bandeauCitation')}
          srcSet={srcset('bandeauCitation')}
          sizes="(max-width: 768px) 100vw, 1060px"
          alt=""
          loading="lazy"
          className="page-a-propos__bandeau-photo"
        />
        <blockquote className="texte-manuscrit page-a-propos__citation">{citation}</blockquote>
      </Apparition>

      {/* ---------- 4. Les valeurs ---------- */}
      <section className="page-a-propos__valeurs">
        <Apparition>
          <h2 className="page-a-propos__titre-chapitre">{titreValeurs}</h2>
          <p className="page-a-propos__paragraphe">{introValeurs}</p>
        </Apparition>

        <div className="page-a-propos__grille-valeurs">
          {/* index * 120 : les cartes apparaissent l'une après l'autre */}
          {valeurs.map((valeur, index) => (
            <Apparition key={valeur.titre} delai={index * 120} className="page-a-propos__carte-valeur">
              <h3 className="texte-manuscrit page-a-propos__titre-valeur">{valeur.titre}</h3>
              <p>{valeur.texte}</p>
            </Apparition>
          ))}
        </div>
      </section>

      {/* ---------- 5. Conclusion ---------- */}
      <Apparition className="page-a-propos__conclusion">
        <p className="page-a-propos__introduction">{conclusion}</p>
        <BoutonDore texte={texteBouton} lien="/" variante="contour" />
      </Apparition>
    </main>
  )
}

export default PageAPropos
