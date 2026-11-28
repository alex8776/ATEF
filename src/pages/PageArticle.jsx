// =============================================================
// PageArticle.jsx — un article (adresse "/actualites/le-slug-de-l-article")
//
// 📘 useParams() : lit la partie variable de l'adresse.
// Dans App.jsx la route est "/actualites/:slug" → useParams().slug
// =============================================================

import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import './PageActualites.css'
import Apparition from '../components/Apparition'
import { useContenu, useLangue } from '../i18n/LangueContext'
import { apiDisponible, appelerApi, urlImage } from '../api/client'
import { decouperParagraphes, formaterDateLongue, traductionArticle } from './outilsArticles'
import { urlComplete, useSEO } from '../seo/useSEO'

function PageArticle() {
  const { slug } = useParams()
  const { langue } = useLangue()
  const textes = useContenu().contenuActualites

  const [article, setArticle] = useState(null)
  const [etat, setEtat] = useState('chargement') // "chargement" | "pret" | "introuvable"

  useEffect(() => {
    if (!apiDisponible) {
      setEtat('introuvable')
      return
    }
    let actif = true
    setEtat('chargement')
    appelerApi(`/articles/${encodeURIComponent(slug)}`)
      .then((donnees) => {
        if (!actif) return
        setArticle(donnees)
        setEtat('pret')
      })
      .catch(() => actif && setEtat('introuvable'))
    return () => {
      actif = false
    }
  }, [slug])

  // Référencement : titre, résumé et image de l'article + données structurées "BlogPosting"
  // (Google peut ainsi afficher la date, l'image et l'auteur dans ses résultats)
  const traductionSeo = article ? traductionArticle(article, langue) : null
  useSEO(
    traductionSeo
      ? {
          titre: traductionSeo.titre,
          description: traductionSeo.resume || undefined,
          image: urlImage(article.image) || undefined,
          type: 'article',
          donneesStructurees: {
            '@context': 'https://schema.org',
            '@type': 'BlogPosting',
            headline: traductionSeo.titre,
            description: traductionSeo.resume || undefined,
            image: urlImage(article.image) || undefined,
            datePublished: article.date_publication || undefined,
            dateModified: article.modifie_le,
            inLanguage: langue,
            mainEntityOfPage: urlComplete(`/actualites/${article.slug}`, langue),
            author: { '@type': 'Person', name: 'Edith Florence Assona' },
          },
        }
      : { titre: etat === 'chargement' ? textes.chargement : textes.introuvable, indexer: false },
  )

  const lienRetour = (
    <Link to="/actualites" className="page-article__retour">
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

  return (
    <main className="page-actualites page-article">
      {lienRetour}
      <Apparition>
        <article>
          {article.date_publication && (
            <p className="carte-article__date">{formaterDateLongue(article.date_publication, langue)}</p>
          )}
          <h1 className="page-article__titre">{traduction.titre}</h1>
          {traduction.resume && <p className="page-article__chapeau">{traduction.resume}</p>}
          {article.image && <img src={urlImage(article.image)} alt="" className="page-article__image" />}

          {/* Un <p> par paragraphe (séparés par une ligne vide dans l'admin) */}
          <div className="page-article__contenu">
            {decouperParagraphes(traduction.contenu).map((paragraphe, index) => (
              <p key={index}>{paragraphe}</p>
            ))}
          </div>
        </article>
      </Apparition>
    </main>
  )
}

export default PageArticle
