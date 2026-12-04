// =============================================================
// PageArticle.jsx — un article
// Adresses : /fr/actualites/<slug-fr>, /en/news/<slug-en>, /pt/noticias/<slug-pt>
//
// 📘 useParams() : lit la partie variable de l'adresse.
// Dans App.jsx la route est "/fr/actualites/:slug" (etc.) → useParams().slug
// =============================================================

import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import './PageActualites.css'
import Apparition from '../components/Apparition'
import { useContenu, useLangue } from '../i18n/LangueContext'
import { apiDisponible, appelerApi, urlImage } from '../api/client'
import { adresse } from '../data/adresses'
import {
  adresseArticle,
  adressesArticle,
  decouperBlocs,
  formaterDateLongue,
  languesTraduites,
  traductionArticle,
} from './outilsArticles'
import { useSEO } from '../seo/useSEO'

function PageArticle() {
  const { slug } = useParams()
  const { langue, enregistrerAdressesTraduites } = useLangue()
  const textes = useContenu().contenuActualites
  const naviguer = useNavigate()

  const [article, setArticle] = useState(null)
  const [etat, setEtat] = useState('chargement') // "chargement" | "pret" | "introuvable"

  // Charge l'article à partir de son slug DANS LA LANGUE de l'adresse
  useEffect(() => {
    if (!apiDisponible) {
      setEtat('introuvable')
      return
    }
    let actif = true
    setEtat('chargement')
    appelerApi(`/articles/${encodeURIComponent(slug)}?langue=${langue}`)
      .then((donnees) => {
        if (!actif) return
        setArticle(donnees)
        setEtat('pret')
      })
      .catch(() => actif && setEtat('introuvable'))
    return () => {
      actif = false
    }
  }, [slug, langue])

  // Une fois l'article chargé :
  //  - si l'adresse n'est pas la bonne (ex : ancien lien /en/news/<slug-français>),
  //    on la remplace par la bonne, sans créer d'étape dans l'historique (replace)
  //  - on donne au bouton de langue les adresses de CET article dans les autres langues
  useEffect(() => {
    if (!article) return
    const bonneAdresse = adresseArticle(article, langue)
    if (window.location.pathname !== bonneAdresse) {
      naviguer(bonneAdresse, { replace: true })
      return
    }
    enregistrerAdressesTraduites(adressesArticle(article))
    return () => enregistrerAdressesTraduites(null)
  }, [article, langue, naviguer, enregistrerAdressesTraduites])

  // Référencement : titre, description et image de l'article
  // (les données structurées BlogPosting sont écrites par le serveur, voir app/rendu.py)
  const traductionSeo = article ? traductionArticle(article, langue) : null
  useSEO(
    traductionSeo
      ? {
          titre: traductionSeo.meta_titre || traductionSeo.titre,
          description: traductionSeo.meta_description || traductionSeo.resume || undefined,
          image: urlImage(article.image) || undefined,
          type: 'article',
          // Seulement les langues où l'article est traduit
          alternatives: Object.fromEntries(languesTraduites(article).map((code) => [code, adresseArticle(article, code)])),
        }
      : { titre: etat === 'chargement' ? textes.chargement : textes.introuvable, indexer: false },
  )

  const lienRetour = (
    <Link to={adresse('actualites', langue)} className="page-article__retour">
      {textes.retour}
    </Link>
  )

  if (etat !== 'pret') {
    return (
      <main className="page-actualites page-article">
        {lienRetour}
        <p className="page-actualites__message">{etat === 'chargement' ? textes.chargement : textes.introuvable}</p>
      </main>
    )
  }

  const traduction = traductionArticle(article, langue)
  // Date de mise à jour affichée seulement si elle est postérieure à la publication
  const dateMiseAJour = article.modifie_le?.slice(0, 10)
  const afficherMiseAJour = dateMiseAJour && article.date_publication && dateMiseAJour > article.date_publication

  return (
    <main className="page-actualites page-article">
      {lienRetour}
      <Apparition>
        <article>
          <header>
            {/* Auteur et dates visibles : Google et les IA s'en servent pour juger la fiabilité */}
            <p className="carte-article__date">
              {article.date_publication && (
                <time dateTime={article.date_publication}>{formaterDateLongue(article.date_publication, langue)}</time>
              )}
              {' · '}
              <span>{textes.parAuteur}</span>
              {afficherMiseAJour && (
                <>
                  {' · '}
                  {textes.misAJour} <time dateTime={dateMiseAJour}>{formaterDateLongue(dateMiseAJour, langue)}</time>
                </>
              )}
            </p>
            <h1 className="page-article__titre">{traduction.titre}</h1>
            {traduction.resume && <p className="page-article__chapeau">{traduction.resume}</p>}
          </header>
          {article.image && (
            <img src={urlImage(article.image)} alt={traduction.alt_image || ''} className="page-article__image" />
          )}

          {/* Un <p> par paragraphe (séparés par une ligne vide dans l'admin),
              un <h2>/<h3> pour les intertitres ("## …" / "### …") */}
          <div className="page-article__contenu">
            {decouperBlocs(traduction.contenu).map(({ balise: Balise, texte }, index) => (
              // 📘 Balise vaut 'p', 'h2' ou 'h3' : une variable avec majuscule peut servir de balise JSX
              <Balise key={index}>{texte}</Balise>
            ))}
          </div>
        </article>
      </Apparition>
    </main>
  )
}

export default PageArticle
