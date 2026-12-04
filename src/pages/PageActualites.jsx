// =============================================================
// PageActualites.jsx — la liste des actualités (/fr/actualites, /en/news, /pt/noticias)
// Les articles sont écrits et publiés depuis le panel admin.
// =============================================================

import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import './PageActualites.css'
import Apparition from '../components/Apparition'
import { useContenu, useLangue } from '../i18n/LangueContext'
import { apiDisponible, appelerApi, urlImage } from '../api/client'
import { adresseArticle, traductionArticle, formaterDateLongue } from './outilsArticles'
import { useSEO } from '../seo/useSEO'

function PageActualites() {
  const { langue } = useLangue()
  const textes = useContenu().contenuActualites
  useSEO({ page: 'actualites' })

  const [articles, setArticles] = useState([])
  // "chargement" → "pret" (ou "pret" tout de suite s'il n'y a pas d'API)
  const [etat, setEtat] = useState(apiDisponible ? 'chargement' : 'pret')

  useEffect(() => {
    if (!apiDisponible) return
    let actif = true
    appelerApi('/articles')
      .then((liste) => actif && setArticles(liste))
      .catch(() => {})
      .finally(() => actif && setEtat('pret'))
    return () => {
      actif = false
    }
  }, [])

  return (
    <main className="page-actualites">
      <Apparition className="page-actualites__entete">
        <p className="surtitre">{textes.surtitre}</p>
        <h1 className="texte-manuscrit page-actualites__titre">{textes.titre}</h1>
        <p className="page-actualites__intro">{textes.introduction}</p>
      </Apparition>

      {etat === 'chargement' && <p className="page-actualites__message">{textes.chargement}</p>}
      {etat === 'pret' && articles.length === 0 && <p className="page-actualites__message">{textes.aucunArticle}</p>}

      <div className="page-actualites__grille">
        {articles.map((article, index) => {
          const traduction = traductionArticle(article, langue)
          return (
            // delai : les cartes apparaissent l'une après l'autre (3 par ligne)
            <Apparition key={article.id} delai={(index % 3) * 100}>
              <Link to={adresseArticle(article, langue)} className="carte-article">
                {article.image && (
                  <img src={urlImage(article.image)} alt="" loading="lazy" className="carte-article__image" />
                )}
                <div className="carte-article__texte">
                  {article.date_publication && (
                    <p className="carte-article__date">{formaterDateLongue(article.date_publication, langue)}</p>
                  )}
                  <h2 className="carte-article__titre">{traduction.titre}</h2>
                  {traduction.resume && <p className="carte-article__resume">{traduction.resume}</p>}
                  <span className="carte-article__lien">{textes.lireLaSuite} →</span>
                </div>
              </Link>
            </Apparition>
          )
        })}
      </div>
    </main>
  )
}

export default PageActualites
