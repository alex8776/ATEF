// =============================================================
// contenu.en.js — TOUS LES TEXTES DU SITE EN ANGLAIS 🇬🇧
// Même forme exacte que contenu.fr.js : seuls les textes changent.
// =============================================================

import { lienSiteRaoulRuben, chemins, contacts, reseauxSociaux } from './commun.js'

const contenuEn = {
  liensMenu: [
    { libelle: 'Home', chemin: chemins.accueil },
    { libelle: 'About', chemin: chemins.aPropos },
    { libelle: 'News', chemin: chemins.actualites },
    { libelle: 'Programme', chemin: chemins.programme },
  ],

  contenuAccueil: {
    surtitre: 'Edith Assona · A.T.E.F',
    titre: 'Grace and gratitude.',
    description:
      'A businesswoman, Edith Assona has excelled in professional network marketing with Academy Twenty One. Her journey reflects her sense of leadership and her ability to unite teams around shared goals.',
    texteBouton: 'Who is Edith Assona?',
    texteBoutonSecondaire: 'Our events',
    carteAdvisor: { titre: 'Advisor', sousTitre: 'Academy Twenty One' },
    carteEvenement: { sousTitre: 'Latest event', titre: 'A21 Business Show · Kinshasa' },
    altPortrait: 'Portrait of Edith Assona',
  },

  contenuBiographie: {
    surtitre: 'About',
    etiquettePhoto: 'Academy Twenty One',
    nom: 'Edith Assona',
    paragraphes: [
      'Nothing destined Edith Assona for the high-standing life she leads today. In 2008, she discovered network marketing, the business that would change her life, and over the years became a pioneer for several generations of network builders.',
      [
        'Mentored by ',
        { texte: 'Dr Raoul Ruben NJIONOU', lien: lienSiteRaoulRuben },
        ', she masterfully leads an organisation spanning several continents, guided by love, a never-give-up spirit and discipline.',
      ],
    ],
    citation: '“Leadership measured by the growth of those around her.”',
    texteBouton: 'Discover her story',
    altPhoto: 'Edith Assona speaking at a conference',
  },

  contenuAPropos: {
    surtitre: 'About',
    nom: 'Edith Florence Assona',
    sousTitre: 'The journey of a builder',
    fiche: { titre: 'At a glance', activite: 'Occupation', organisation: 'Organisation', depuis: 'since', lieu: 'Based in' },
    altPortrait: 'Edith Florence Assona speaking at a conference',
    introduction:
      'Considering her childhood dreams and the many challenges she faced in her youth, nothing seemed to destine her for the high-standing life that is hers today. Her path has been anything but smooth: it is the story of a woman who learned early on that success is built through courage, perseverance and bold choices.',

    chapitres: [
      {
        repere: '2008',
        altPhoto: "Edith Assona in her early days",
        titre: 'The turning point',
        paragraphes: [
          'The year 2008 marked a decisive turning point in her life. That year, she discovered network marketing, an industry still unknown to many, which would become the business that transformed her life. What began as one opportunity among others quickly became a calling, then a true mission.',
        ],
      },
      {
        repere: 'The encounter',
        altPhoto: "Edith Assona receiving a certificate at the International Ambassador Meeting",
        titre: 'A defining mentor',
        paragraphes: [
          [
            'Her meeting with ',
            { texte: 'Dr Raoul Ruben NJIONOU', lien: lienSiteRaoulRuben },
            ' was decisive in this commitment. A visionary leader and an outstanding MLM technocrat, he became far more than a mentor to her. Step by step, he passed on invaluable lessons in the art of professional network marketing, as well as in personal development and leadership.',
          ],
          'By his side, she understood that building a network starts with building yourself: working on your vision, your discipline and your ability to inspire others.',
        ],
      },
      {
        repere: 'Passing it on',
        altPhoto: "Edith Assona leading an Academy Twenty One training session",
        titre: 'From disciple to pioneer',
        paragraphes: [
          'Edith Florence Assona fully embraced these teachings. She does not simply apply them: she embodies them. In turn, she became a pioneer and a role model for several generations of professional network builders, who see in her living proof that success is within reach of those who give themselves the means to achieve it.',
        ],
      },
    ],

    citation: '“Building a network starts with building yourself.”',

    titreValeurs: 'Leadership built on values',
    introValeurs:
      'An elegant, dynamic and disciplined woman, she leads her organisation masterfully. Her leadership rests on strong values that she shares with each of her partners:',
    valeurs: [
      { titre: 'Love', texte: 'Because we can only help others grow by taking care of them.' },
      { titre: 'Never give up', texte: 'The determination never to give up, even in the face of obstacles.' },
      { titre: 'Discipline', texte: 'The kind that turns ambitions into concrete, lasting results.' },
    ],

    conclusion:
      'It is therefore no coincidence that she now heads an organisation spanning several continents. Her story is a reminder of a simple truth: it is not where you start that defines your destiny, but the decision to rise, to learn and to keep moving forward, again and again.',
    texteBouton: 'Back to home',
  },

  contenuEvenement: {
    surtitre: 'Latest event',
    titreSection: 'Our events',
    lieu: 'Kinshasa',
    titre: 'A21 BUSINESS SHOW IN KINSHASA',
    description:
      'This BUSINESS SHOW was far more than just an event. It was a true meeting of visions, ambitions and opportunities, where every exchange, every testimony and every shared moment reminded us that success begins with a decision: the decision to dare to dream bigger!',
    texteBouton: 'View',
    altPhoto: 'Edith Assona on stage at the A21 Business Show',
    precedent: 'Previous event',
    suivant: 'Next event',
  },

  contenuPiedDePage: {
    slogan: 'Inspiring, passing on and helping those who dare to dream bigger to grow.',
    contacts: { ...contacts, adresse: 'Gombe, Kinshasa — DR Congo', horaires: 'Mon – Fri · 9am – 5pm' },
    reseauxSociaux,
    liensLegaux: [
      { libelle: 'Legal notice', chemin: chemins.mentionsLegales },
      { libelle: 'Privacy', chemin: chemins.confidentialite },
    ],
    titreNavigation: 'Navigation',
    titreContact: 'Contact',
    titreNewsletter: 'Newsletter',
    libelles: { email: 'Email', telephone: 'Phone', whatsapp: 'WhatsApp', adresse: 'Address', horaires: 'Opening hours' },
    ecrireWhatsapp: 'Message on WhatsApp',
    texteNewsletter: 'Be the first to hear about upcoming events and programmes.',
    placeholderEmail: 'Your email address',
    libelleEmail: 'Email address',
    sInscrire: 'Subscribe',
    merci: 'Thank you, you are subscribed ✨',
    droits: 'All rights reserved.',
    remonter: 'Back to top',
  },

  contenuActualites: {
    surtitre: 'News',
    titre: 'Latest news',
    introduction: 'Events, training sessions and highlights from the community.',
    chargement: 'Loading news…',
    aucunArticle: 'No news yet. Come back soon!',
    lireLaSuite: 'Read more',
    retour: '← All news',
    parAuteur: 'By Edith Florence Assona',
    misAJour: 'Updated on',
    introuvable: 'This article does not exist or is no longer available.',
  },

  contenuSEO: {
    nomSite: 'A.T.E.F — Edith Assona',
    descriptionParDefaut:
      'Edith Florence Assona, businesswoman and network marketing pioneer with Academy Twenty One: leadership, training and events.',
    // Who Edith Florence Assona is: used for structured data (Google, AI) and the About page.
    personne: {
      nomComplet: 'Edith Florence Assona',
      nomUsuel: 'Edith Assona',
      activite: 'Businesswoman, network marketing leader',
      description: 'A pioneer of professional network marketing with Academy Twenty One since 2008.',
      organisation: 'Academy Twenty One',
      depuis: '2008',
      ville: '',
      pays: '',
      domaines: ['Network marketing', 'MLM', 'Leadership', 'Personal development', 'Leadership training', 'Entrepreneurship'],
    },
    pages: {
      accueil: {
        titre: 'Edith Assona — Businesswoman and MLM leader',
        description:
          'Edith Florence Assona, businesswoman and network marketing pioneer with Academy Twenty One: leadership, training and events.',
      },
      aPropos: {
        titre: 'About Edith Florence Assona',
        description:
          'From discovering network marketing in 2008 to becoming a pioneer: the journey, mentor and values of Edith Florence Assona.',
      },
      actualites: {
        titre: 'News',
        description: 'Events, training sessions and highlights from the community of Edith Assona and Academy Twenty One.',
      },
    },
  },

  contenuNavigation: {
    menuPrincipal: 'Main menu',
    altLogo: 'A.T.E.F — Home',
    ouvrirMenu: 'Open menu',
    fermerMenu: 'Close menu',
    langue: 'Language',
    changerLangue: 'Change language',
    ecrireWhatsapp: 'Message on WhatsApp',
    envoyerEmail: 'Send an email',
  },

  contenuDefilement: {
    sections: 'Page sections',
    nomsPanneaux: { accueil: 'Home', biographie: 'Edith Assona', evenement: 'Event', contact: 'Contact' },
    sectionSuivante: 'Next section',
    defiler: 'Scroll',
  },

  contenuEnConstruction: {
    titres: {
      actualites: 'News',
      programme: 'Programme',
      mentionsLegales: 'Legal notice',
      confidentialite: 'Privacy',
      introuvable: 'Page not found',
    },
    texte: 'This page is coming soon.',
    retour: '← Back to home',
  },
}

export default contenuEn
