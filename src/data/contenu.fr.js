// =============================================================
// contenu.fr.js — TOUS LES TEXTES DU SITE EN FRANÇAIS 🇫🇷
//
// Les 3 fichiers contenu.fr.js / contenu.en.js / contenu.pt.js ont
// EXACTEMENT la même forme : mêmes noms, même ordre. Seuls les textes changent.
// ⚠️ Si tu ajoutes un texte ici, ajoute-le aussi dans les 2 autres fichiers.
// =============================================================

import { lienSiteRaoulRuben, chemins, contacts, reseauxSociaux } from './commun.js'

const contenuFr = {
  // Liens du menu de navigation
  liensMenu: [
    { libelle: 'Accueil', chemin: chemins.accueil },
    { libelle: 'À propos', chemin: chemins.aPropos },
    { libelle: 'Actualités', chemin: chemins.actualites },
    { libelle: 'Programme', chemin: chemins.programme },
  ],

  // Section 1 : le grand bandeau d'accueil
  contenuAccueil: {
    surtitre: 'Edith Assona · A.T.E.F', // affiché sur tablette et téléphone
    titre: 'Grâce et gratitude.',
    description:
      "Femme d’affaires, Edith Assona a excellé dans le marketing de réseau professionnel avec Academy Twenty One. Son parcours témoigne de son sens du leadership et de sa capacité à fédérer des équipes autour d’objectifs communs.",
    texteBouton: 'Qui est Edith Assona ?',
    texteBoutonSecondaire: 'Nos événements', // tablette uniquement
    // Cartes flottantes autour du portrait (tablette uniquement)
    carteAdvisor: { titre: 'Advisor', sousTitre: 'Academy Twenty One' },
    carteEvenement: { sousTitre: 'Dernier événement', titre: 'A21 Business Show · Kinshasa' },
    altPortrait: 'Portrait d’Edith Assona',
  },

  // Section 2 : la biographie (version résumée de la page "À propos")
  contenuBiographie: {
    surtitre: 'À propos',
    etiquettePhoto: 'Academy Twenty One',
    nom: 'Edith Assona',
    // ⚠️ Sur téléphone, seul le 1er paragraphe s'affiche : il doit se suffire à lui-même.
    paragraphes: [
      "Rien ne prédisposait Edith Assona à la vie de haut standing qui est la sienne aujourd’hui. En 2008, elle découvre le marketing de réseau, le business qui va changer sa vie, et devient au fil des années une pionnière pour plusieurs générations de bâtisseurs de réseau.",
      // 📘 Paragraphe avec un lien (voir components/TexteEnrichi.jsx)
      [
        'Formée auprès du ',
        { texte: 'Dr Raoul Ruben NJIONOU', lien: lienSiteRaoulRuben },
        ", elle dirige avec maestria une organisation présente sur plusieurs continents, guidée par l’amour, l’esprit du never give up et la rigueur.",
      ],
    ],
    // Phrase mise en avant (tablette et téléphone)
    citation: '« Un leadership qui se mesure à la progression de ceux qui l’entourent. »',
    texteBouton: 'Découvrir son parcours', // éviter « En savoir plus » : trop vague pour Google
    altPhoto: 'Edith Assona en conférence',
  },

  // Page "À propos" (/a-propos) : la biographie complète
  contenuAPropos: {
    surtitre: 'À propos',
    nom: 'Edith Florence Assona',
    sousTitre: 'Le parcours d’une bâtisseuse',
    // Fiche « En bref » (qui, quoi, où, depuis quand) : les valeurs viennent de « Référencement Google (SEO) » → personne
    fiche: { titre: 'En bref', activite: 'Activité', organisation: 'Organisation', depuis: 'depuis', lieu: 'Lieu' },
    altPortrait: 'Edith Florence Assona en conférence',
    introduction:
      "À considérer ses rêves d’enfance et les nombreux défis qu’elle a dû relever dans sa jeunesse, rien ne semblait la destiner à la vie de haut standing qui est aujourd’hui la sienne. Son parcours n’a rien d’un long fleuve tranquille : c’est celui d’une femme qui a appris très tôt que la réussite se construit à force de courage, de persévérance et de choix audacieux.",

    // Les chapitres : repere (petit texte doré), titre, paragraphes
    chapitres: [
      {
        repere: '2008',
        altPhoto: "Edith Assona, photo de ses débuts",
        titre: 'L’année du tournant',
        paragraphes: [
          "L’année 2008 marque un tournant décisif dans sa vie. C’est cette année-là qu’elle découvre le marketing de réseau, une industrie encore méconnue de beaucoup, qui deviendra le business qui va transformer son existence. Ce qui n’était au départ qu’une opportunité parmi d’autres devient rapidement une vocation, puis une véritable mission.",
        ],
      },
      {
        repere: 'La rencontre',
        altPhoto: "Edith Assona recevant un certificat lors de l’International Ambassador Meeting",
        titre: 'Un mentor déterminant',
        paragraphes: [
          [
            'Sa rencontre avec le ',
            { texte: 'Dr Raoul Ruben NJIONOU', lien: lienSiteRaoulRuben },
            " est déterminante dans cet engagement. Leader visionnaire et technocrate hors pair du MLM, il devient pour elle bien plus qu’un mentor. De fil en aiguille, il lui transmet de précieux enseignements sur l’art du marketing de réseau professionnel, mais aussi sur le développement personnel et le leadership.",
          ],
          "Auprès de lui, elle comprend que bâtir un réseau, c’est d’abord se bâtir soi-même : travailler sa vision, sa discipline et sa capacité à inspirer les autres.",
        ],
      },
      {
        repere: 'La transmission',
        altPhoto: "Edith Assona animant une formation Academy Twenty One",
        titre: 'De disciple à pionnière',
        paragraphes: [
          "Edith Florence Assona fait corps avec ces enseignements. Elle ne se contente pas de les appliquer : elle les incarne. À son tour, elle devient une pionnière, une référence pour plusieurs générations de bâtisseurs professionnels de réseau qui voient en elle la preuve vivante que le succès est accessible à ceux qui s’en donnent les moyens.",
        ],
      },
    ],

    citation: '« Bâtir un réseau, c’est d’abord se bâtir soi-même. »',

    titreValeurs: 'Un leadership fondé sur des valeurs',
    introValeurs:
      "Femme élégante, dynamique et disciplinée, elle dirige son organisation avec maestria. Son leadership repose sur des valeurs fortes qu’elle partage avec chacun de ses partenaires :",
    valeurs: [
      { titre: 'L’amour', texte: 'Parce qu’on ne fait grandir les autres qu’en prenant soin d’eux.' },
      { titre: 'Never give up', texte: 'Cette détermination à ne jamais abandonner, même face aux obstacles.' },
      { titre: 'La rigueur', texte: 'Celle qui transforme les ambitions en résultats concrets et durables.' },
    ],

    conclusion:
      "Ce n’est donc pas un hasard si elle est aujourd’hui à la tête d’une organisation qui s’étend sur plusieurs continents. Son histoire rappelle une vérité simple : ce n’est pas le point de départ qui définit une destinée, mais la décision de se lever, d’apprendre et d’avancer, encore et encore.",
    texteBouton: 'Retour à l’accueil',
  },

  // Section 3 : l'événement mis en avant
  contenuEvenement: {
    surtitre: 'Dernier événement',
    titreSection: 'Nos événements', // grand titre manuscrit (tablette et téléphone)
    lieu: 'Kinshasa',
    titre: 'A21 BUSINESS SHOW À KINSHASA',
    description:
      "Ce BUSINESS SHOW a été bien plus qu’un simple événement. Ce fut une véritable rencontre de visions, d’ambitions et d’opportunités, où chaque échange, chaque témoignage et chaque instant partagé nous a rappelé que la réussite commence par une décision : celle d’oser voir plus grand !",
    texteBouton: 'Consulter',
    altPhoto: 'Edith Assona sur scène au A21 Business Show',
    precedent: 'Événement précédent',
    suivant: 'Événement suivant',
  },

  // Pied de page
  contenuPiedDePage: {
    slogan: 'Inspirer, transmettre et faire grandir ceux qui osent voir plus grand.',
    // ...contacts : on recopie email, téléphone et WhatsApp depuis commun.js
    contacts: { ...contacts, adresse: 'Gombe, Kinshasa — RD Congo', horaires: 'Lun – Ven · 9h – 17h' },
    reseauxSociaux,
    liensLegaux: [
      { libelle: 'Mentions légales', chemin: chemins.mentionsLegales },
      { libelle: 'Confidentialité', chemin: chemins.confidentialite },
    ],
    titreNavigation: 'Navigation',
    titreContact: 'Contact',
    titreNewsletter: 'Newsletter',
    libelles: { email: 'Email', telephone: 'Téléphone', whatsapp: 'WhatsApp', adresse: 'Adresse', horaires: 'Horaires' },
    ecrireWhatsapp: 'Écrire sur WhatsApp',
    texteNewsletter: 'Recevez les prochains événements et programmes en avant-première.',
    placeholderEmail: 'Votre adresse email',
    libelleEmail: 'Adresse email',
    sInscrire: 'S’inscrire',
    merci: 'Merci, vous êtes inscrit(e) ✨',
    droits: 'Tous droits réservés.',
    remonter: 'Remonter en haut de la page',
  },

  // Page Actualités (/actualites) et page d'un article
  contenuActualites: {
    surtitre: 'Actualités',
    titre: 'Les dernières nouvelles',
    introduction: 'Événements, formations et moments forts de la communauté.',
    chargement: 'Chargement des actualités…',
    aucunArticle: 'Aucune actualité pour le moment. Revenez bientôt !',
    lireLaSuite: 'Lire la suite',
    retour: '← Toutes les actualités',
    parAuteur: 'Par Edith Florence Assona',
    misAJour: 'Mis à jour le',
    introuvable: 'Cet article n’existe pas ou n’est plus disponible.',
  },

  // Référencement (SEO) : titre de l'onglet + description affichée par Google
  // et dans les aperçus de liens (WhatsApp, Facebook…).
  // Conseils : titre ≤ 60 caractères, description entre 120 et 160 caractères.
  contenuSEO: {
    nomSite: 'A.T.E.F — Edith Assona',
    descriptionParDefaut:
      'Edith Florence Assona, femme d’affaires et pionnière du marketing de réseau avec Academy Twenty One : leadership, formation et événements.',
    // Qui est Edith Florence Assona : sert aux données structurées (Google, IA) et à la page À propos.
    // Ville et pays : à compléter dans l'admin (laisser vide si on ne veut pas les afficher).
    personne: {
      nomComplet: 'Edith Florence Assona',
      nomUsuel: 'Edith Assona',
      activite: 'Femme d’affaires, leader en marketing de réseau',
      description: 'Pionnière du marketing de réseau professionnel avec Academy Twenty One depuis 2008.',
      organisation: 'Academy Twenty One',
      depuis: '2008',
      ville: '',
      pays: '',
      domaines: ['Marketing de réseau', 'MLM', 'Leadership', 'Développement personnel', 'Formation de leaders', 'Entrepreneuriat'],
    },
    pages: {
      accueil: {
        titre: 'Edith Assona — Femme d’affaires et leader du MLM',
        description:
          'Edith Florence Assona, femme d’affaires et pionnière du marketing de réseau avec Academy Twenty One : leadership, formation et événements.',
      },
      aPropos: {
        titre: 'À propos d’Edith Florence Assona',
        description:
          'De sa découverte du marketing de réseau en 2008 à son rôle de pionnière : le parcours, le mentor et les valeurs d’Edith Florence Assona.',
      },
      actualites: {
        titre: 'Actualités',
        description: 'Événements, formations et moments forts de la communauté d’Edith Assona et d’Academy Twenty One.',
      },
    },
  },

  // Textes du menu (barre de navigation + menu plein écran du téléphone)
  contenuNavigation: {
    menuPrincipal: 'Menu principal',
    altLogo: 'A.T.E.F — Accueil',
    ouvrirMenu: 'Ouvrir le menu',
    fermerMenu: 'Fermer le menu',
    langue: 'Langue',
    changerLangue: 'Changer de langue',
    ecrireWhatsapp: 'Écrire sur WhatsApp',
    envoyerEmail: 'Envoyer un email',
  },

  // Page d'accueil : noms des sections (points à droite) et indice "Défiler"
  contenuDefilement: {
    sections: 'Sections de la page',
    nomsPanneaux: { accueil: 'Accueil', biographie: 'Edith Assona', evenement: 'Événement', contact: 'Contact' },
    sectionSuivante: 'Section suivante',
    defiler: 'Défiler',
  },

  // Pages pas encore faites
  contenuEnConstruction: {
    titres: {
      actualites: 'Actualités',
      programme: 'Programme',
      mentionsLegales: 'Mentions légales',
      confidentialite: 'Confidentialité',
      introuvable: 'Page introuvable',
    },
    texte: 'Cette page arrive bientôt.',
    retour: '← Retour à l’accueil',
  },
}

export default contenuFr
