// =============================================================
// BarreNavigation.jsx — le menu en haut de la page
//
// - Ordinateur : barre pleine largeur (logo, liens, langue)
// - Tablette   : "pilule" flottante arrondie avec les liens
// - Téléphone  : pilule flottante (logo, langue, bouton rond ☰)
//                + un MENU PLEIN ÉCRAN qui s'ouvre au clic
// =============================================================

// 📘 CONCEPT REACT : le "state" (état) avec useState
// Le state, c'est une variable que React SURVEILLE.
// Quand elle change, React redessine automatiquement le composant.
import { useEffect, useState } from 'react'
// NavLink = un lien de React Router qui sait si sa page est active
import { NavLink, Link } from 'react-router-dom'
import { FaWhatsapp, FaEnvelope, FaGlobe } from 'react-icons/fa6'

import './BarreNavigation.css'
import BoutonDore from './BoutonDore'
import logoAtef from '../assets/images/logo-atef.webp'
import imagePortrait from '../assets/images/edith-portrait.webp'
import { LANGUES } from '../data/contenu'
import { useLangue, useContenu, useLien } from '../i18n/LangueContext'
import { adresse } from '../data/adresses'

// estVisible : false pendant l'écran de chargement → la barre est cachée en haut
function BarreNavigation({ estVisible = true }) {
  // menuMobileOuvert : true = menu plein écran ouvert (téléphone)
  const [menuMobileOuvert, setMenuMobileOuvert] = useState(false)

  // La langue vient du Context (i18n/LangueContext.jsx) : quand elle change,
  // TOUT le site se redessine avec les textes de la nouvelle langue.
  const { langue, changerLangue, langueSuivante } = useLangue()
  // Traduit les liens du menu dans la langue affichée ('/a-propos' → '/en/about')
  const lienLocalise = useLien()
  const { liensMenu, contenuPiedDePage, contenuNavigation: textes } = useContenu()
  const { contacts } = contenuPiedDePage

  // Infos de la langue actuelle : { code: 'fr', libelle: 'FR', nom: 'Français' }
  const langueActuelle = LANGUES.find((l) => l.code === langue)

  function basculerMenu() {
    setMenuMobileOuvert(!menuMobileOuvert)
  }

  function fermerMenu() {
    setMenuMobileOuvert(false)
  }

  // Quand le menu plein écran est ouvert :
  //  - on bloque le défilement de la page derrière
  //  - la touche Échap le ferme
  useEffect(() => {
    if (!menuMobileOuvert) return

    document.documentElement.classList.add('menu-mobile-ouvert')
    function surClavier(evenement) {
      if (evenement.key === 'Escape') setMenuMobileOuvert(false)
    }
    window.addEventListener('keydown', surClavier)

    return () => {
      document.documentElement.classList.remove('menu-mobile-ouvert')
      window.removeEventListener('keydown', surClavier)
    }
  }, [menuMobileOuvert])

  return (
    // 📘 Fragment <> </> : on renvoie 2 éléments côte à côte (l'en-tête + le menu plein écran)
    <>
      <header className={`barre-navigation ${estVisible ? 'est-visible' : ''}`}>
        <div className="barre-navigation__contenu">
          {/* Logo : cliquer dessus ramène à l'accueil */}
          <Link to={adresse('accueil', langue)} className="barre-navigation__logo" onClick={fermerMenu}>
            <img src={logoAtef} alt={textes.altLogo} width="320" height="160" />
          </Link>

          {/* Liens (ordinateur et tablette) */}
          <nav className="barre-navigation__liens" aria-label={textes.menuPrincipal}>
            {/* 📘 CONCEPT REACT : .map() pour afficher une liste.
                "key" est obligatoire : un identifiant unique par élément. */}
            {liensMenu.map((lien) => (
              <NavLink
                key={lien.chemin}
                // lien() : "/a-propos" → "/en/about" selon la langue affichée
                to={lienLocalise(lien.chemin)}
                end // "end" : l'accueil n'est actif QUE sur l'accueil (pas sur /fr/a-propos)
                className={({ isActive }) =>
                  `barre-navigation__lien ${isActive ? 'est-actif' : ''}`
                }
              >
                {lien.libelle}
              </NavLink>
            ))}
          </nav>

          {/* Bouton langue : affiche la langue actuelle.
              Chaque clic passe à la suivante : FR → EN → PT → FR… */}
          <button
            className="barre-navigation__langue"
            onClick={langueSuivante}
            title={textes.changerLangue}
            aria-label={`${textes.langue} : ${langueActuelle.nom} — ${textes.changerLangue}`}
          >
            <FaGlobe aria-hidden="true" />
            {langueActuelle.libelle}
          </button>

          {/* Bouton rond ☰ / ✕ (téléphone uniquement, voir le CSS) */}
          <button
            className={`barre-navigation__burger ${menuMobileOuvert ? 'est-ouvert' : ''}`}
            onClick={basculerMenu}
            aria-label={menuMobileOuvert ? textes.fermerMenu : textes.ouvrirMenu}
            aria-expanded={menuMobileOuvert}
          >
            <span></span>
            <span></span>
            <span></span>
          </button>
        </div>
      </header>

      {/* ---------- Menu plein écran (téléphone) ----------
          📘 inert : quand il est fermé, ses liens ne sont ni cliquables ni atteignables au clavier */}
      <div
        className={`menu-plein-ecran ${menuMobileOuvert ? 'est-ouvert' : ''}`}
        inert={!menuMobileOuvert}
      >
        {/* Portrait en filigrane, très transparent */}
        {/* loading="lazy" : téléchargée seulement quand le menu s'ouvre */}
        <img src={imagePortrait} alt="" loading="lazy" className="menu-plein-ecran__filigrane" />

        <nav className="menu-plein-ecran__liens" aria-label={textes.menuPrincipal}>
          {liensMenu.map((lien, index) => (
            <NavLink
              key={lien.chemin}
              to={lienLocalise(lien.chemin)}
              end
              onClick={fermerMenu}
              // --i : numéro du lien, pour les faire apparaître l'un après l'autre (CSS)
              style={{ '--i': index }}
              className={({ isActive }) => `menu-plein-ecran__lien ${isActive ? 'est-actif' : ''}`}
            >
              {/* padStart : 1 → "01", 2 → "02"… */}
              <span className="menu-plein-ecran__numero">{String(index + 1).padStart(2, '0')}</span>
              <span className="texte-manuscrit menu-plein-ecran__libelle">{lien.libelle}</span>
            </NavLink>
          ))}
        </nav>

        <div className="menu-plein-ecran__actions">
          {/* Choix de la langue : un bouton par langue, celui actif est doré */}
          <div className="menu-plein-ecran__langues" role="group" aria-label={textes.langue}>
            {LANGUES.map(({ code, libelle, nom }) => (
              <button
                key={code}
                onClick={() => changerLangue(code)}
                className={langue === code ? 'est-actif' : ''}
                aria-pressed={langue === code}
                aria-label={nom}
                lang={code} // le nom "English" est lu avec l'accent anglais, etc.
              >
                {libelle}
              </button>
            ))}
          </div>

          <BoutonDore
            texte={textes.ecrireWhatsapp}
            lien={`https://wa.me/${contacts.whatsapp.replace('+', '')}`}
            icone={FaWhatsapp}
            externe
          />
          <BoutonDore
            texte={textes.envoyerEmail}
            lien={`mailto:${contacts.email}`}
            icone={FaEnvelope}
            variante="contour"
          />
        </div>
      </div>
    </>
  )
}

export default BarreNavigation
