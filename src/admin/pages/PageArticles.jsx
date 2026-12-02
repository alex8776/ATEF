// =============================================================
// PageArticles.jsx — écrire et publier les actualités (page /actualites)
//
// Le texte de l'article : un paragraphe par bloc, séparés par une LIGNE VIDE.
// =============================================================

import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { FaPlus, FaPen, FaTrash, FaArrowUpRightFromSquare } from 'react-icons/fa6'
import { urlImage } from '../../api/client'
import { useAdmin } from '../contexteAdmin'
import OngletsLangues from '../composants/OngletsLangues'
import ChampImage from '../composants/ChampImage'
import ZoneTexte from '../composants/ZoneTexte'

const TRADUCTION_VIDE = { titre: '', resume: '', contenu: '' }

// "A21 Business Show à Kinshasa !" → "a21-business-show-a-kinshasa"
function creerSlug(texte) {
  return texte
    .normalize('NFD') // sépare les accents des lettres…
    .replace(/[̀-ͯ]/g, '') // …puis les supprime (̀-ͯ = les accents "détachés")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
}

function aujourdhui() {
  return new Date().toISOString().slice(0, 10)
}

// ---------- Le formulaire ----------
function FormulaireArticle({ article, quandEnregistre, annuler }) {
  const { appelerApiAdmin, notifier } = useAdmin()
  const estNouveau = !article?.id
  const [valeurs, setValeurs] = useState(() => ({
    slug: article?.slug || '',
    date_publication: article?.date_publication || aujourdhui(),
    image: article?.image || null,
    publie: article?.publie ?? false,
    traductions: {
      fr: { ...TRADUCTION_VIDE, ...article?.traductions?.fr },
      en: { ...TRADUCTION_VIDE, ...article?.traductions?.en },
      pt: { ...TRADUCTION_VIDE, ...article?.traductions?.pt },
    },
  }))
  // Tant qu'on n'a pas touché au slug d'un nouvel article, il suit le titre français
  const [slugAuto, setSlugAuto] = useState(estNouveau)
  const [langue, setLangue] = useState('fr')
  const [envoiEnCours, setEnvoiEnCours] = useState(false)

  const changer = (champ, valeur) => setValeurs((v) => ({ ...v, [champ]: valeur }))

  function changerTraduction(champ, valeur) {
    setValeurs((v) => {
      const nouvelles = { ...v, traductions: { ...v.traductions, [langue]: { ...v.traductions[langue], [champ]: valeur } } }
      if (slugAuto && langue === 'fr' && champ === 'titre') nouvelles.slug = creerSlug(valeur)
      return nouvelles
    })
  }

  const alertes = { en: !valeurs.traductions.en.titre, pt: !valeurs.traductions.pt.titre }

  async function enregistrer(e) {
    e.preventDefault()
    if (!valeurs.traductions.fr.titre.trim()) {
      setLangue('fr')
      notifier('Le titre en français est obligatoire', 'erreur')
      return
    }
    setEnvoiEnCours(true)
    const corps = { ...valeurs, slug: creerSlug(valeurs.slug), date_publication: valeurs.date_publication || null }
    try {
      if (estNouveau) {
        await appelerApiAdmin('/admin/articles', { methode: 'POST', corps })
      } else {
        await appelerApiAdmin(`/admin/articles/${article.id}`, { methode: 'PUT', corps })
      }
      notifier(valeurs.publie ? 'Article enregistré et publié ✓' : 'Brouillon enregistré ✓')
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
      <h2>{estNouveau ? 'Nouvel article' : 'Modifier l’article'}</h2>

      <div className="admin-formulaire-deux-colonnes">
        <div className="admin-pile">
          <label className="admin-champ">
            <span>Adresse de l’article</span>
            <div className="admin-champ-prefixe">
              <span>/actualites/</span>
              <input
                value={valeurs.slug}
                onChange={(e) => {
                  setSlugAuto(false)
                  // pendant la frappe on garde les tirets de fin (nettoyés à l'enregistrement)
                  changer('slug', e.target.value.toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/-+/g, '-'))
                }}
                required
                minLength={2}
              />
            </div>
          </label>
          <label className="admin-champ">
            <span>Date de publication</span>
            <input type="date" value={valeurs.date_publication} onChange={(e) => changer('date_publication', e.target.value)} />
          </label>
          <label className="admin-case">
            <input type="checkbox" checked={valeurs.publie} onChange={(e) => changer('publie', e.target.checked)} />
            Publié (visible sur le site)
          </label>
        </div>
        <ChampImage libelle="Image principale" valeur={valeurs.image} onChange={(chemin) => changer('image', chemin)} />
      </div>

      <OngletsLangues langue={langue} onChange={setLangue} alertes={alertes} />
      <div className="admin-pile">
        <label className="admin-champ">
          <span>Titre {langue === 'fr' && '*'}</span>
          <input value={traduction.titre} onChange={(e) => changerTraduction('titre', e.target.value)} maxLength={200} />
        </label>
        <label className="admin-champ">
          <span>Résumé (affiché dans la liste des actualités)</span>
          <ZoneTexte value={traduction.resume} onChange={(e) => changerTraduction('resume', e.target.value)} maxLength={600} />
        </label>
        <label className="admin-champ">
          <span>Texte de l’article — laisse une ligne vide entre deux paragraphes</span>
          <ZoneTexte value={traduction.contenu} onChange={(e) => changerTraduction('contenu', e.target.value)} lignesMin={10} />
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

// ---------- La page ----------
function PageArticles() {
  const { appelerApiAdmin, notifier } = useAdmin()
  const [articles, setArticles] = useState(null)
  const [enEdition, setEnEdition] = useState(null)

  const charger = useCallback(() => {
    appelerApiAdmin('/admin/articles')
      .then(setArticles)
      .catch((e) => notifier(e.message, 'erreur'))
  }, [appelerApiAdmin, notifier])

  useEffect(charger, [charger])

  async function supprimer(article) {
    if (!window.confirm(`Supprimer « ${article.traductions.fr.titre} » ?`)) return
    try {
      await appelerApiAdmin(`/admin/articles/${article.id}`, { methode: 'DELETE' })
      notifier('Article supprimé')
      charger()
    } catch (e) {
      notifier(e.message, 'erreur')
    }
  }

  if (enEdition) {
    return (
      <FormulaireArticle
        article={enEdition}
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
          <h1>Actualités</h1>
          <p className="admin-aide">Les articles publiés apparaissent sur la page Actualités, les plus récents d’abord.</p>
        </div>
        <button className="admin-bouton admin-bouton--plein" onClick={() => setEnEdition({})}>
          <FaPlus /> Nouvel article
        </button>
      </div>

      {articles === null && <p className="admin-aide">Chargement…</p>}
      {articles?.length === 0 && <div className="admin-carte admin-vide">Aucun article pour l’instant.</div>}

      <div className="admin-liste">
        {articles?.map((article) => (
          <article key={article.id} className="admin-ligne">
            <div className="admin-ligne__image">{article.image && <img src={urlImage(article.image)} alt="" />}</div>
            <div className="admin-ligne__texte">
              <strong>{article.traductions.fr.titre}</strong>
              <span className="admin-aide">
                {article.date_publication || 'Sans date'} · /actualites/{article.slug}
              </span>
            </div>
            <span className={`admin-statut ${article.publie ? 'admin-statut--publie' : ''}`}>{article.publie ? 'Publié' : 'Brouillon'}</span>
            <div className="admin-ligne__actions">
              {article.publie && (
                <Link to={`/actualites/${article.slug}`} target="_blank" className="admin-bouton-icone" aria-label="Voir sur le site">
                  <FaArrowUpRightFromSquare />
                </Link>
              )}
              <button className="admin-bouton-icone" onClick={() => setEnEdition(article)} aria-label="Modifier">
                <FaPen />
              </button>
              <button className="admin-bouton-icone admin-bouton-icone--danger" onClick={() => supprimer(article)} aria-label="Supprimer">
                <FaTrash />
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  )
}

export default PageArticles
