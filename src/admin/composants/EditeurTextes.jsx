// =============================================================
// EditeurTextes.jsx — fabrique AUTOMATIQUEMENT un formulaire
// à partir des textes d'une section (même forme que contenu.xx.js)
//
//   texte simple   → champ (ou grande zone si le texte est long)
//   objet { … }    → groupe de champs
//   tableau [ … ]  → liste avec boutons Ajouter / Supprimer / Monter / Descendre
//   paragraphe avec lien [ "texte", { texte, lien }, "texte" ] → morceaux de texte + lien
//
// 📘 Composant "récursif" : EditeurValeur s'appelle lui-même pour les objets et tableaux.
// =============================================================

import { FaArrowUp, FaArrowDown, FaTrash, FaPlus } from 'react-icons/fa6'
import ZoneTexte from './ZoneTexte'

// Noms lisibles des champs (sinon : "monChamp" devient "Mon champ")
const LIBELLES = {
  surtitre: 'Petit titre au-dessus',
  titre: 'Titre',
  sousTitre: 'Sous-titre',
  description: 'Description',
  texteBouton: 'Texte du bouton',
  texteBoutonSecondaire: 'Texte du 2e bouton (tablette)',
  carteAdvisor: 'Carte « Advisor » (tablette)',
  carteEvenement: 'Carte « événement » (tablette)',
  altPortrait: 'Description de la photo (accessibilité)',
  altPhoto: 'Description de la photo (accessibilité)',
  altLogo: 'Description du logo (accessibilité)',
  etiquettePhoto: 'Étiquette sur la photo',
  nom: 'Nom',
  paragraphes: 'Paragraphes',
  citation: 'Citation',
  introduction: 'Introduction',
  chapitres: 'Chapitres',
  repere: 'Repère doré (ex : 2008)',
  titreValeurs: 'Titre de la partie « valeurs »',
  introValeurs: 'Introduction des valeurs',
  valeurs: 'Valeurs',
  texte: 'Texte',
  conclusion: 'Conclusion',
  lieu: 'Lieu',
  titreSection: 'Titre de la section (tablette / téléphone)',
  precedent: 'Bouton « précédent » (accessibilité)',
  suivant: 'Bouton « suivant » (accessibilité)',
  slogan: 'Slogan',
  contacts: 'Coordonnées traduites',
  adresse: 'Adresse',
  horaires: 'Horaires',
  liensLegaux: 'Liens légaux (bas de page)',
  libelle: 'Texte',
  lien: 'Adresse du lien (https://…)',
  libelles: 'Noms des lignes de contact',
  titreNavigation: 'Titre de la colonne « Navigation »',
  titreContact: 'Titre de la colonne « Contact »',
  titreNewsletter: 'Titre de la colonne « Newsletter »',
  ecrireWhatsapp: 'Texte « Écrire sur WhatsApp »',
  envoyerEmail: 'Texte « Envoyer un email »',
  texteNewsletter: 'Texte de la newsletter',
  placeholderEmail: 'Texte grisé du champ email',
  libelleEmail: 'Nom du champ email (accessibilité)',
  sInscrire: 'Bouton « S’inscrire »',
  merci: 'Message après inscription',
  droits: 'Mention « Tous droits réservés »',
  remonter: 'Bouton « Remonter » (accessibilité)',
  nomsPanneaux: 'Noms des sections de l’accueil',
  titres: 'Titres des pages',
  retour: 'Lien de retour',
  nomSite: 'Nom du site (fin des titres d’onglet)',
  descriptionParDefaut: 'Description par défaut (pages sans description)',
  pages: 'Pages',
  accueil: 'Accueil',
  aPropos: 'À propos',
  actualites: 'Actualités',
}

// Nom d'un élément d'une liste, selon le nom de la liste
const NOMS_ELEMENTS = {
  paragraphes: 'Paragraphe',
  chapitres: 'Chapitre',
  valeurs: 'Valeur',
  liensMenu: 'Lien du menu',
  liensLegaux: 'Lien',
}

// Champs techniques qu'on ne montre pas (l'adresse interne des pages)
const CHAMPS_CACHES = new Set(['chemin'])

// Au-delà de cette longueur, on affiche une grande zone de texte
const LONGUEUR_ZONE = 70

function libelleDe(cle) {
  if (LIBELLES[cle]) return LIBELLES[cle]
  // "monSuperChamp" → "Mon super champ"
  const mots = String(cle).replace(/([A-Z])/g, ' $1').toLowerCase()
  return mots.charAt(0).toUpperCase() + mots.slice(1)
}

// Un paragraphe "avec lien" est un tableau de morceaux : textes et { texte, lien }
function estParagrapheAvecLien(valeur) {
  return Array.isArray(valeur) && valeur.some((morceau) => morceau && typeof morceau === 'object' && 'lien' in morceau)
}

// Crée un élément vide de la même forme qu'un modèle (pour le bouton "Ajouter")
function elementVide(modele) {
  if (typeof modele === 'string') return ''
  if (Array.isArray(modele)) return []
  if (modele && typeof modele === 'object') {
    return Object.fromEntries(Object.entries(modele).map(([cle, valeur]) => [cle, elementVide(valeur)]))
  }
  return modele
}

// ---------- Un champ texte ----------
function ChampTexte({ libelle, valeur, onChange }) {
  const long = valeur.length > LONGUEUR_ZONE || valeur.includes('\n')
  return (
    <label className="admin-champ">
      <span>{libelle}</span>
      {long ? (
        <ZoneTexte value={valeur} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <input type="text" value={valeur} onChange={(e) => onChange(e.target.value)} />
      )}
    </label>
  )
}

// ---------- Un paragraphe avec lien ----------
function EditeurParagrapheAvecLien({ libelle, valeur, onChange }) {
  const modifierMorceau = (index, nouveau) => onChange(valeur.map((morceau, i) => (i === index ? nouveau : morceau)))
  return (
    <fieldset className="admin-groupe admin-groupe--lien">
      <legend>{libelle} (avec lien)</legend>
      {valeur.map((morceau, index) =>
        typeof morceau === 'string' ? (
          <ChampTexte key={index} libelle="Texte" valeur={morceau} onChange={(texte) => modifierMorceau(index, texte)} />
        ) : (
          <div key={index} className="admin-ligne-lien">
            <ChampTexte
              libelle="Texte du lien"
              valeur={morceau.texte}
              onChange={(texte) => modifierMorceau(index, { ...morceau, texte })}
            />
            <ChampTexte
              libelle="Adresse du lien"
              valeur={morceau.lien}
              onChange={(lien) => modifierMorceau(index, { ...morceau, lien })}
            />
          </div>
        ),
      )}
    </fieldset>
  )
}

// ---------- Une liste ----------
function EditeurListe({ cle, libelle, valeur, onChange }) {
  const nomElement = NOMS_ELEMENTS[cle] || 'Élément'

  function deplacer(index, decalage) {
    const copie = [...valeur]
    const [element] = copie.splice(index, 1)
    copie.splice(index + decalage, 0, element)
    onChange(copie)
  }

  function ajouter() {
    // Le modèle : le dernier élément "simple" (pas un paragraphe avec lien)
    const modele = [...valeur].reverse().find((element) => !estParagrapheAvecLien(element)) ?? ''
    onChange([...valeur, elementVide(modele)])
  }

  return (
    <fieldset className="admin-groupe">
      <legend>{libelle}</legend>
      {valeur.map((element, index) => (
        <div key={index} className="admin-element-liste">
          <div className="admin-element-liste__barre">
            <strong>
              {nomElement} {index + 1}
            </strong>
            <div className="admin-element-liste__actions">
              <button type="button" className="admin-bouton-icone" disabled={index === 0} onClick={() => deplacer(index, -1)} aria-label="Monter">
                <FaArrowUp />
              </button>
              <button
                type="button"
                className="admin-bouton-icone"
                disabled={index === valeur.length - 1}
                onClick={() => deplacer(index, 1)}
                aria-label="Descendre"
              >
                <FaArrowDown />
              </button>
              <button
                type="button"
                className="admin-bouton-icone admin-bouton-icone--danger"
                onClick={() => window.confirm(`Supprimer « ${nomElement} ${index + 1} » ?`) && onChange(valeur.filter((_, i) => i !== index))}
                aria-label="Supprimer"
              >
                <FaTrash />
              </button>
            </div>
          </div>
          <EditeurValeur
            cle={cle}
            libelle={`${nomElement} ${index + 1}`}
            valeur={element}
            onChange={(nouveau) => onChange(valeur.map((ancien, i) => (i === index ? nouveau : ancien)))}
            sansTitre
          />
        </div>
      ))}
      <button type="button" className="admin-bouton admin-bouton--discret" onClick={ajouter}>
        <FaPlus /> Ajouter {nomElement.toLowerCase()}
      </button>
    </fieldset>
  )
}

// ---------- N'importe quelle valeur (aiguillage) ----------
export function EditeurValeur({ cle, libelle, valeur, onChange, sansTitre = false }) {
  if (typeof valeur === 'string') {
    return <ChampTexte libelle={sansTitre ? 'Texte' : libelle} valeur={valeur} onChange={onChange} />
  }

  if (estParagrapheAvecLien(valeur)) {
    return <EditeurParagrapheAvecLien libelle={libelle} valeur={valeur} onChange={onChange} />
  }

  if (Array.isArray(valeur)) {
    return <EditeurListe cle={cle} libelle={libelle} valeur={valeur} onChange={onChange} />
  }

  if (valeur && typeof valeur === 'object') {
    const champs = Object.entries(valeur).filter(([sousCle]) => !CHAMPS_CACHES.has(sousCle))
    const contenu = champs.map(([sousCle, sousValeur]) => (
      <EditeurValeur
        key={sousCle}
        cle={sousCle}
        libelle={libelleDe(sousCle)}
        valeur={sousValeur}
        onChange={(nouvelle) => onChange({ ...valeur, [sousCle]: nouvelle })}
      />
    ))
    if (sansTitre) return <div className="admin-pile">{contenu}</div>
    return (
      <fieldset className="admin-groupe">
        <legend>{libelle}</legend>
        {contenu}
      </fieldset>
    )
  }

  return null // nombres, booléens… : pas utilisés dans les textes
}
