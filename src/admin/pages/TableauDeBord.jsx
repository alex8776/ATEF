// =============================================================
// TableauDeBord.jsx — la page d'accueil de l'admin : chiffres + raccourcis
// =============================================================

import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { FaFont, FaCalendarDays, FaNewspaper, FaImages, FaAddressCard } from 'react-icons/fa6'
import { useLangue } from '../../i18n/LangueContext'
import { useAdmin } from '../contexteAdmin'

function TableauDeBord() {
  const { appelerApiAdmin } = useAdmin()
  const { donneesSite } = useLangue()
  const [chiffres, setChiffres] = useState(null)

  useEffect(() => {
    // Promise.all : on lance les 3 appels en même temps et on attend les 3 réponses
    Promise.all([appelerApiAdmin('/admin/evenements'), appelerApiAdmin('/admin/articles'), appelerApiAdmin('/admin/images')])
      .then(([evenements, articles, images]) =>
        setChiffres({
          evenements: evenements.length,
          evenementsPublies: evenements.filter((e) => e.publie).length,
          articles: articles.length,
          articlesPublies: articles.filter((a) => a.publie).length,
          images: images.length,
        }),
      )
      .catch(() => setChiffres(null))
  }, [appelerApiAdmin])

  const languesPersonnalisees = Object.entries(donneesSite.contenus || {})
    .filter(([, textes]) => textes)
    .map(([code]) => code.toUpperCase())

  const cartes = [
    {
      lien: '/admin/textes',
      Icone: FaFont,
      titre: 'Textes du site',
      detail: languesPersonnalisees.length ? `Modifiés : ${languesPersonnalisees.join(', ')}` : 'Textes d’origine',
    },
    {
      lien: '/admin/evenements',
      Icone: FaCalendarDays,
      titre: 'Événements',
      detail: chiffres ? `${chiffres.evenementsPublies} publié(s) sur ${chiffres.evenements}` : '…',
    },
    {
      lien: '/admin/actualites',
      Icone: FaNewspaper,
      titre: 'Actualités',
      detail: chiffres ? `${chiffres.articlesPublies} publié(s) sur ${chiffres.articles}` : '…',
    },
    { lien: '/admin/images', Icone: FaImages, titre: 'Images', detail: chiffres ? `${chiffres.images} dans la médiathèque` : '…' },
    { lien: '/admin/contacts', Icone: FaAddressCard, titre: 'Footer & contacts', detail: 'Email, téléphone, WhatsApp, réseaux' },
  ]

  return (
    <div>
      <div className="admin-entete-page">
        <div>
          <h1>Tableau de bord</h1>
          <p className="admin-aide">Que veux-tu modifier aujourd’hui ?</p>
        </div>
      </div>
      <div className="admin-grille-raccourcis">
        {cartes.map(({ lien, Icone, titre, detail }) => (
          <Link key={lien} to={lien} className="admin-carte admin-raccourci">
            <Icone className="admin-raccourci__icone" aria-hidden="true" />
            <strong>{titre}</strong>
            <span className="admin-aide">{detail}</span>
          </Link>
        ))}
      </div>
    </div>
  )
}

export default TableauDeBord
