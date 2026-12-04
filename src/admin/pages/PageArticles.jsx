// =============================================================
// PageArticles.jsx — écrire et publier les actualités (page /actualites)
//
// Le texte de l'article : un paragraphe par bloc, séparés par une LIGNE VIDE.
//
// Chaque langue a sa propre adresse (slug) et ses champs de référencement :
//   /fr/actualites/mon-article   /en/news/my-article   /pt/noticias/o-meu-artigo
// =============================================================

import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { FaPlus, FaPen, FaTrash, FaArrowUpRightFromSquare } from 'react-icons/fa6'
import { urlImage } from '../../api/client'
import { useAdmin } from '../contexteAdmin'
import OngletsLangues from '../composants/OngletsLangues'
import ChampImage from '../composants/ChampImage'
import ZoneTexte from '../composants/ZoneTexte'
import { adresse, SEGMENTS } from '../../data/adresses'

// Champs d'une langue. Les 4 derniers servent au référencement (tous facultatifs) :
//   slug             : la fin de l'adresse dans cette langue
//   meta_titre       : le titre affiché par Google (vide = le titre de l'article)
//   meta_description : le texte sous le titre dans Google (vide = le résumé)
//   alt_image        : la description de l'image principale (Google Images, malvoyants)
const TRADUCTION_VIDE = { titre: '', resume: '', contenu: '', slug: '', meta_titre: '', meta_description: '', alt_image: '' }

// Longueurs conseillées par Google (au-delà, le texte est coupé dans les résultats)
const LONGUEUR_CONSEILLEE = { meta_titre: 60, meta_description: 160 }

// Pendant la frappe : minuscules, chiffres et tirets seulement (tirets de fin nettoyés à l'enregistrement)
function nettoyerSlugPendantFrappe(texte) {
  return texte.toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/-+/g, '-')
}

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
  // Pour chaque langue : tant qu'on n'a pas touché à l'adresse, elle suit le titre de la langue.
  // (Un article déjà enregistré garde ses adresses : changer une adresse casse les liens partagés.)
  const [slugAuto, setSlugAuto] = useState(() => ({
    fr: estNouveau,
    en: !article?.traductions?.en?.slug,
    pt: !article?.traductions?.pt?.slug,
  }))
  const [langue, setLangue] = useState('fr')
  const [envoiEnCours, setEnvoiEnCours] = useState(false)

  const changer = (champ, valeur) => setValeurs((v) => ({ ...v, [champ]: valeur }))

  function changerTraduction(champ, valeur) {
    setValeurs((v) => {
      const nouvelles = { ...v, traductions: { ...v.traductions, [langue]: { ...v.traductions[langue], [champ]: valeur } } }
      if (slugAuto[langue] && champ === 'titre') {
        // Le slug français est rangé à part (champ "slug" de l'article), les autres dans leur langue
        if (langue === 'fr') nouvelles.slug = creerSlug(valeur)
        else nouvelles.traductions[langue].slug = creerSlug(valeur)
      }
      return nouvelles
    })
  }

  // L'adresse de la langue affichée (le français est dans valeurs.slug)
  const slugAffiche = langue === 'fr' ? valeurs.slug : valeurs.traductions[langue].slug
  function changerSlug(texte) {
    setSlugAuto((auto) => ({ ...auto, [langue]: false }))
    const slug = nettoyerSlugPendantFrappe(texte)
    if (langue === 'fr') changer('slug', slug)
    else changerTraduction('slug', slug)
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
    // Slugs nettoyés (tirets de fin…). Un slug anglais/portugais vide est fabriqué par l'API.
    const traductions = Object.fromEntries(
      Object.entries(valeurs.traductions).map(([code, texte]) => [code, { ...texte, slug: creerSlug(texte.slug || '') }]),
    )
    const corps = { ...valeurs, traductions, slug: creerSlug(valeurs.slug), date_publication: valeurs.date_publication || null }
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
          <span>Texte de l’article — une ligne vide entre deux paragraphes ; « ## » au début d’une ligne = intertitre</span>
          <ZoneTexte value={traduction.contenu} onChange={(e) => changerTraduction('contenu', e.target.value)} lignesMin={10} />
        </label>
        <p className="admin-aide">
          Astuce référencement (Google et IA) : commence par une phrase qui résume l’article, puis découpe-le en
          parties avec des intertitres — une ligne « ## Mon intertitre » (ou « ### » pour un sous-intertitre).
        </p>
        {langue !== 'fr' && <p className="admin-aide">Si le titre est vide, le site affiche la version française.</p>}

        {/* ---------- Référencement (Google, réseaux sociaux, IA) ---------- */}
        <h3 className="admin-sous-titre">Référencement ({langue.toUpperCase()})</h3>
        <label className="admin-champ">
          <span>Adresse de l’article {langue === 'fr' ? '*' : '(vide = fabriquée à partir du titre)'}</span>
          <div className="admin-champ-prefixe">
            <span>/{langue}/{SEGMENTS.actualites[langue]}/</span>
            <input value={slugAffiche} onChange={(e) => changerSlug(e.target.value)} required={langue === 'fr'} minLength={2} />
          </div>
        </label>
        <ChampCompte
          libelle="Titre pour Google (vide = titre de l’article)"
          valeur={traduction.meta_titre}
          maximum={LONGUEUR_CONSEILLEE.meta_titre}
          onChange={(valeur) => changerTraduction('meta_titre', valeur)}
          exemple={traduction.titre}
        />
        <ChampCompte
          libelle="Description pour Google (vide = résumé de l’article)"
          valeur={traduction.meta_description}
          maximum={LONGUEUR_CONSEILLEE.meta_description}
          onChange={(valeur) => changerTraduction('meta_description', valeur)}
          exemple={traduction.resume}
          zoneTexte
        />
        <label className="admin-champ">
          <span>Description de l’image principale (texte alternatif)</span>
          <input
            value={traduction.alt_image}
            onChange={(e) => changerTraduction('alt_image', e.target.value)}
            placeholder="Ex : Edith Assona remet un trophée sur la scène du A21 Business Show"
            maxLength={200}
          />
        </label>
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

// Un champ texte avec un compteur de caractères (orange au-delà de la longueur conseillée)
function ChampCompte({ libelle, valeur, maximum, onChange, exemple, zoneTexte = false }) {
  const longueur = valeur.length
  const Champ = zoneTexte ? ZoneTexte : 'input'
  return (
    <label className="admin-champ">
      <span>
        {libelle}{' '}
        <small className={longueur > maximum ? 'admin-compteur admin-compteur--trop' : 'admin-compteur'}>
          {longueur}/{maximum}
        </small>
      </span>
      <Champ value={valeur} onChange={(e) => onChange(e.target.value)} placeholder={exemple} maxLength={zoneTexte ? 300 : 120} />
    </label>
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
                {article.date_publication || 'Sans date'} · {adresse('article', 'fr', article.slug)}
              </span>
            </div>
            <span className={`admin-statut ${article.publie ? 'admin-statut--publie' : ''}`}>{article.publie ? 'Publié' : 'Brouillon'}</span>
            <div className="admin-ligne__actions">
              {article.publie && (
                <Link to={adresse('article', 'fr', article.slug)} target="_blank" className="admin-bouton-icone" aria-label="Voir sur le site">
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
