// =============================================================
// contenu.pt.js — TOUS LES TEXTES DU SITE EN PORTUGAIS 🇵🇹
// Même forme exacte que contenu.fr.js : seuls les textes changent.
// =============================================================

import { lienSiteRaoulRuben, chemins, contacts, reseauxSociaux } from './commun.js'

const contenuPt = {
  liensMenu: [
    { libelle: 'Início', chemin: chemins.accueil },
    { libelle: 'Sobre', chemin: chemins.aPropos },
    { libelle: 'Notícias', chemin: chemins.actualites },
    { libelle: 'Programa', chemin: chemins.programme },
  ],

  contenuAccueil: {
    surtitre: 'Edith Assona · A.T.E.F',
    titre: 'Graça e gratidão.',
    description:
      'Mulher de negócios, Edith Assona destacou-se no marketing de rede profissional com a Academy Twenty One. O seu percurso reflete o seu sentido de liderança e a sua capacidade de unir equipas em torno de objetivos comuns.',
    texteBouton: 'Quem é Edith Assona?',
    texteBoutonSecondaire: 'Os nossos eventos',
    carteAdvisor: { titre: 'Advisor', sousTitre: 'Academy Twenty One' },
    carteEvenement: { sousTitre: 'Último evento', titre: 'A21 Business Show · Kinshasa' },
    altPortrait: 'Retrato de Edith Assona',
  },

  contenuBiographie: {
    surtitre: 'Sobre',
    etiquettePhoto: 'Academy Twenty One',
    nom: 'Edith Assona',
    paragraphes: [
      'Nada predestinava Edith Assona à vida de alto nível que hoje leva. Em 2008, descobriu o marketing de rede, o negócio que iria mudar a sua vida, e tornou-se ao longo dos anos uma pioneira para várias gerações de construtores de rede.',
      [
        'Formada junto do ',
        { texte: 'Dr Raoul Ruben NJIONOU', lien: lienSiteRaoulRuben },
        ', lidera com mestria uma organização presente em vários continentes, guiada pelo amor, pelo espírito never give up e pelo rigor.',
      ],
    ],
    citation: '« Uma liderança que se mede pelo crescimento de quem a rodeia. »',
    texteBouton: 'Descobrir o seu percurso',
    altPhoto: 'Edith Assona numa conferência',
  },

  contenuAPropos: {
    surtitre: 'Sobre',
    nom: 'Edith Florence Assona',
    sousTitre: 'O percurso de uma construtora',
    fiche: { titre: 'Em resumo', activite: 'Atividade', organisation: 'Organização', depuis: 'desde', lieu: 'Local' },
    altPortrait: 'Edith Florence Assona numa conferência',
    introduction:
      'Tendo em conta os seus sonhos de infância e os muitos desafios que enfrentou na juventude, nada parecia destiná-la à vida de alto nível que hoje é a sua. O seu percurso nunca foi um mar de rosas: é o de uma mulher que aprendeu muito cedo que o sucesso se constrói com coragem, perseverança e escolhas ousadas.',

    chapitres: [
      {
        repere: '2008',
        altPhoto: "Edith Assona nos seus primeiros tempos",
        titre: 'O ano da viragem',
        paragraphes: [
          'O ano de 2008 marca uma viragem decisiva na sua vida. Foi nesse ano que descobriu o marketing de rede, uma indústria ainda desconhecida de muitos, que se tornaria o negócio que iria transformar a sua existência. O que começou como uma oportunidade entre outras tornou-se rapidamente uma vocação e, depois, uma verdadeira missão.',
        ],
      },
      {
        repere: 'O encontro',
        altPhoto: "Edith Assona a receber um certificado no International Ambassador Meeting",
        titre: 'Um mentor determinante',
        paragraphes: [
          [
            'O seu encontro com o ',
            { texte: 'Dr Raoul Ruben NJIONOU', lien: lienSiteRaoulRuben },
            ' foi determinante neste compromisso. Líder visionário e tecnocrata excecional do MLM, tornou-se para ela muito mais do que um mentor. Pouco a pouco, transmitiu-lhe ensinamentos preciosos sobre a arte do marketing de rede profissional, mas também sobre desenvolvimento pessoal e liderança.',
          ],
          'Ao seu lado, compreendeu que construir uma rede é, antes de mais, construir-se a si mesma: trabalhar a visão, a disciplina e a capacidade de inspirar os outros.',
        ],
      },
      {
        repere: 'A transmissão',
        altPhoto: "Edith Assona a orientar uma formação da Academy Twenty One",
        titre: 'De discípula a pioneira',
        paragraphes: [
          'Edith Florence Assona abraçou por completo estes ensinamentos. Não se limita a aplicá-los: encarna-os. Por sua vez, tornou-se uma pioneira, uma referência para várias gerações de construtores profissionais de rede, que veem nela a prova viva de que o sucesso está ao alcance de quem se esforça por alcançá-lo.',
        ],
      },
    ],

    citation: '« Construir uma rede é, antes de mais, construir-se a si mesmo. »',

    titreValeurs: 'Uma liderança assente em valores',
    introValeurs:
      'Mulher elegante, dinâmica e disciplinada, lidera a sua organização com mestria. A sua liderança assenta em valores fortes que partilha com cada um dos seus parceiros:',
    valeurs: [
      { titre: 'O amor', texte: 'Porque só fazemos crescer os outros cuidando deles.' },
      { titre: 'Never give up', texte: 'A determinação de nunca desistir, mesmo perante os obstáculos.' },
      { titre: 'O rigor', texte: 'Aquele que transforma ambições em resultados concretos e duradouros.' },
    ],

    conclusion:
      'Não é, portanto, por acaso que hoje está à frente de uma organização presente em vários continentes. A sua história recorda uma verdade simples: não é o ponto de partida que define um destino, mas a decisão de se levantar, aprender e avançar, uma e outra vez.',
    texteBouton: 'Voltar ao início',
  },

  contenuEvenement: {
    surtitre: 'Último evento',
    titreSection: 'Os nossos eventos',
    lieu: 'Kinshasa',
    titre: 'A21 BUSINESS SHOW EM KINSHASA',
    description:
      'Este BUSINESS SHOW foi muito mais do que um simples evento. Foi um verdadeiro encontro de visões, ambições e oportunidades, onde cada troca, cada testemunho e cada momento partilhado nos lembrou que o sucesso começa com uma decisão: a de ousar sonhar mais alto!',
    texteBouton: 'Ver',
    altPhoto: 'Edith Assona em palco no A21 Business Show',
    precedent: 'Evento anterior',
    suivant: 'Evento seguinte',
  },

  contenuPiedDePage: {
    slogan: 'Inspirar, transmitir e fazer crescer quem ousa sonhar mais alto.',
    contacts: { ...contacts, adresse: 'Gombe, Kinshasa — RD Congo', horaires: 'Seg – Sex · 9h – 17h' },
    reseauxSociaux,
    liensLegaux: [
      { libelle: 'Aviso legal', chemin: chemins.mentionsLegales },
      { libelle: 'Privacidade', chemin: chemins.confidentialite },
    ],
    titreNavigation: 'Navegação',
    titreContact: 'Contacto',
    titreNewsletter: 'Newsletter',
    libelles: { email: 'Email', telephone: 'Telefone', whatsapp: 'WhatsApp', adresse: 'Morada', horaires: 'Horário' },
    ecrireWhatsapp: 'Escrever no WhatsApp',
    texteNewsletter: 'Receba em primeira mão os próximos eventos e programas.',
    placeholderEmail: 'O seu endereço de email',
    libelleEmail: 'Endereço de email',
    sInscrire: 'Subscrever',
    merci: 'Obrigado, a sua subscrição foi registada ✨',
    droits: 'Todos os direitos reservados.',
    remonter: 'Voltar ao topo da página',
  },

  contenuActualites: {
    surtitre: 'Notícias',
    titre: 'As últimas notícias',
    introduction: 'Eventos, formações e momentos marcantes da comunidade.',
    chargement: 'A carregar as notícias…',
    aucunArticle: 'Ainda não há notícias. Volte em breve!',
    lireLaSuite: 'Ler mais',
    retour: '← Todas as notícias',
    parAuteur: 'Por Edith Florence Assona',
    misAJour: 'Atualizado em',
    introuvable: 'Este artigo não existe ou já não está disponível.',
  },

  contenuSEO: {
    nomSite: 'A.T.E.F — Edith Assona',
    descriptionParDefaut:
      'Edith Florence Assona, mulher de negócios e pioneira do marketing de rede com a Academy Twenty One: liderança, formação e eventos.',
    // Quem é Edith Florence Assona: dados estruturados (Google, IA) e página Sobre.
    personne: {
      nomComplet: 'Edith Florence Assona',
      nomUsuel: 'Edith Assona',
      activite: 'Empresária, líder em marketing de rede',
      description: 'Pioneira do marketing de rede profissional com a Academy Twenty One desde 2008.',
      organisation: 'Academy Twenty One',
      depuis: '2008',
      ville: '',
      pays: '',
      domaines: ['Marketing de rede', 'MLM', 'Liderança', 'Desenvolvimento pessoal', 'Formação de líderes', 'Empreendedorismo'],
    },
    pages: {
      accueil: {
        titre: 'Edith Assona — Mulher de negócios e líder do MLM',
        description:
          'Edith Florence Assona, mulher de negócios e pioneira do marketing de rede com a Academy Twenty One: liderança, formação e eventos.',
      },
      aPropos: {
        titre: 'Sobre Edith Florence Assona',
        description:
          'Da descoberta do marketing de rede em 2008 ao papel de pioneira: o percurso, o mentor e os valores de Edith Florence Assona.',
      },
      actualites: {
        titre: 'Notícias',
        description: 'Eventos, formações e momentos marcantes da comunidade de Edith Assona e da Academy Twenty One.',
      },
    },
  },

  contenuNavigation: {
    menuPrincipal: 'Menu principal',
    altLogo: 'A.T.E.F — Início',
    ouvrirMenu: 'Abrir o menu',
    fermerMenu: 'Fechar o menu',
    langue: 'Idioma',
    changerLangue: 'Mudar de idioma',
    ecrireWhatsapp: 'Escrever no WhatsApp',
    envoyerEmail: 'Enviar um email',
  },

  contenuDefilement: {
    sections: 'Secções da página',
    nomsPanneaux: { accueil: 'Início', biographie: 'Edith Assona', evenement: 'Evento', contact: 'Contacto' },
    sectionSuivante: 'Secção seguinte',
    defiler: 'Deslizar',
  },

  contenuEnConstruction: {
    titres: {
      actualites: 'Notícias',
      programme: 'Programa',
      mentionsLegales: 'Aviso legal',
      confidentialite: 'Privacidade',
      introuvable: 'Página não encontrada',
    },
    texte: 'Esta página estará disponível em breve.',
    retour: '← Voltar ao início',
  },
}

export default contenuPt
