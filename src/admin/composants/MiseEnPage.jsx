// =============================================================
// MiseEnPage.jsx — le cadre de l'admin : menu à gauche + contenu à droite
// Sur téléphone, le menu se replie derrière un bouton ☰.
// =============================================================

import { useState } from 'react'
import { NavLink, Link } from 'react-router-dom'
import {
  FaGauge,
  FaFont,
  FaCalendarDays,
  FaNewspaper,
  FaImages,
  FaAddressCard,
  FaUser,
  FaArrowUpRightFromSquare,
  FaRightFromBracket,
  FaBars,
  FaXmark,
} from 'react-icons/fa6'
import logoAtef from '../../assets/images/logo-atef.webp'

const LIENS = [
  { chemin: '/admin', libelle: 'Tableau de bord', Icone: FaGauge, exact: true },
  { chemin: '/admin/textes', libelle: 'Textes du site', Icone: FaFont },
  { chemin: '/admin/evenements', libelle: 'Événements', Icone: FaCalendarDays },
  { chemin: '/admin/actualites', libelle: 'Actualités', Icone: FaNewspaper },
  { chemin: '/admin/images', libelle: 'Images', Icone: FaImages },
  { chemin: '/admin/contacts', libelle: 'Footer & contacts', Icone: FaAddressCard },
  { chemin: '/admin/compte', libelle: 'Mon compte', Icone: FaUser },
]

function MiseEnPage({ email, deconnecter, children }) {
  const [menuOuvert, setMenuOuvert] = useState(false)

  return (
    <div className={`admin-cadre ${menuOuvert ? 'admin-cadre--menu-ouvert' : ''}`}>
      <aside className="admin-menu">
        <div className="admin-menu__haut">
          <img src={logoAtef} alt="A.T.E.F" className="admin-menu__logo" />
          <span className="admin-menu__badge">Admin</span>
          <button className="admin-menu__fermer" onClick={() => setMenuOuvert(false)} aria-label="Fermer le menu">
            <FaXmark />
          </button>
        </div>

        <nav className="admin-menu__liens">
          {LIENS.map(({ chemin, libelle, Icone, exact }) => (
            <NavLink
              key={chemin}
              to={chemin}
              end={exact} // "end" : actif seulement sur l'adresse exacte
              className={({ isActive }) => `admin-menu__lien ${isActive ? 'est-actif' : ''}`}
              onClick={() => setMenuOuvert(false)}
            >
              <Icone aria-hidden="true" />
              {libelle}
            </NavLink>
          ))}
        </nav>

        <div className="admin-menu__bas">
          {/* Ouvre le site dans un nouvel onglet pour voir le résultat */}
          <Link to="/" target="_blank" className="admin-menu__lien">
            <FaArrowUpRightFromSquare aria-hidden="true" />
            Voir le site
          </Link>
          <p className="admin-menu__email">{email}</p>
          <button className="admin-menu__lien admin-menu__deconnexion" onClick={deconnecter}>
            <FaRightFromBracket aria-hidden="true" />
            Se déconnecter
          </button>
        </div>
      </aside>

      {/* Voile sombre derrière le menu ouvert (téléphone) */}
      <div className="admin-voile" onClick={() => setMenuOuvert(false)} />

      <div className="admin-principal">
        <header className="admin-barre-mobile">
          <button onClick={() => setMenuOuvert(true)} aria-label="Ouvrir le menu">
            <FaBars />
          </button>
          <img src={logoAtef} alt="A.T.E.F" />
        </header>
        <main className="admin-contenu">{children}</main>
      </div>
    </div>
  )
}

export default MiseEnPage
