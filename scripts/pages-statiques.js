// =============================================================
// pages-statiques.js — lancé automatiquement après "vite build" (voir package.json)
//
// Pourquoi ? Le site est une application React : sans ce script, le site
// n'a qu'UN fichier (index.html) : pour /a-propos, il n'y a pas de vraie page,
// et Google, WhatsApp, Facebook voient alors une "erreur 404" avec le titre de l'accueil.
//
// Ce script crée, dans dist/ :
//   - une vraie page HTML par adresse (a-propos/index.html, actualites/index.html,
//     actualites/<article>/index.html) avec son titre, sa description et son image
//   - sitemap.xml  : la liste des pages pour Google (avec les 3 langues)
//   - robots.txt   : les règles pour les robots (+ où trouver le sitemap)
//
// Les textes viennent de src/data/contenu.fr.js (contenuSEO), remplacés par ceux
// de l'admin si l'API est joignable (VITE_API_URL). Les articles publiés aussi.
// Sans API, le script fonctionne quand même (pages fixes uniquement).
// =============================================================

import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadEnv } from 'vite'
import contenuFr from '../src/data/contenu.fr.js'
import { URL_SITE } from '../src/data/commun.js'
import { fusionner } from '../src/utils/fusion.js'

const RACINE = join(dirname(fileURLToPath(import.meta.url)), '..')
const DIST = join(RACINE, 'dist')
const URL_PAR_DEFAUT = 'https://alex8776.github.io/ATEF'

// 📘 Node ne lit pas tout seul les fichiers .env / .env.local (c'est Vite qui le fait, pour lui-même).
// loadEnv() lit les mêmes fichiers que "vite build", pour que ce script utilise la même API que le site.
// Les variables déjà définies (ex : GitHub Actions) restent prioritaires.
const variables = { ...loadEnv('production', RACINE, 'VITE_'), ...process.env }
const SITE = (variables.VITE_URL_SITE || URL_SITE).replace(/\/$/, '')
const API = (variables.VITE_API_URL || '').replace(/\/$/, '')
const LANGUES = ['fr', 'en', 'pt']

// "/a-propos" → "https://mondomaine.com/a-propos/" (+ ?lang=xx)
function urlComplete(chemin, langue = 'fr') {
  const cheminPropre = chemin === '/' ? '/' : `${chemin.replace(/\/+$/, '')}/`
  return SITE + cheminPropre + (langue === 'fr' ? '' : `?lang=${langue}`)
}

// Protège les caractères spéciaux dans les attributs HTML et le XML
function echapper(texte) {
  return String(texte).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

// Appel à l'API (renvoie null si elle ne répond pas : le build continue)
async function lireApi(chemin) {
  if (!API) return null
  try {
    const reponse = await fetch(API + chemin, { signal: AbortSignal.timeout(10000) })
    return reponse.ok ? await reponse.json() : null
  } catch {
    return null
  }
}

// Remplace la valeur d'une balise existante de index.html
function remplacerAttribut(html, motif, valeur) {
  return html.replace(motif, (_, debut, fin) => `${debut}${echapper(valeur)}${fin}`)
}

// Fabrique le HTML d'une page à partir de index.html
function creerPage(gabarit, { chemin, titre, description, image, type = 'website', jsonLd }) {
  let html = gabarit
  const url = urlComplete(chemin)
  html = html.replace(/<title>[^<]*<\/title>/, `<title>${echapper(titre.onglet)}</title>`)
  html = remplacerAttribut(html, /(<meta name="description" content=")[^"]*(")/, description)
  html = remplacerAttribut(html, /(<link rel="canonical" href=")[^"]*(")/, url)
  for (const langue of LANGUES) {
    html = remplacerAttribut(html, new RegExp(`(<link rel="alternate" hreflang="${langue}" href=")[^"]*(")`), urlComplete(chemin, langue))
  }
  html = remplacerAttribut(html, /(<link rel="alternate" hreflang="x-default" href=")[^"]*(")/, url)
  html = remplacerAttribut(html, /(<meta property="og:type" content=")[^"]*(")/, type)
  html = remplacerAttribut(html, /(<meta property="og:title" content=")[^"]*(")/, titre.partage)
  html = remplacerAttribut(html, /(<meta property="og:description" content=")[^"]*(")/, description)
  html = remplacerAttribut(html, /(<meta property="og:url" content=")[^"]*(")/, url)
  html = remplacerAttribut(html, /(<meta name="twitter:title" content=")[^"]*(")/, titre.partage)
  html = remplacerAttribut(html, /(<meta name="twitter:description" content=")[^"]*(")/, description)
  if (image) {
    html = remplacerAttribut(html, /(<meta property="og:image" content=")[^"]*(")/, image)
    html = remplacerAttribut(html, /(<meta name="twitter:image" content=")[^"]*(")/, image)
    // les dimensions données dans index.html sont celles de og-image.jpg : on les retire
    html = html.replace(/\s*<meta property="og:image:(width|height)" content="\d+" \/>/g, '')
  }
  if (jsonLd) {
    html = html.replace('</head>', `  <script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, '\\u003c')}</script>\n  </head>`)
  }
  return html
}

// Préchargement de la plus grande image du haut de page (le "LCP" de Lighthouse) :
// le navigateur la télécharge tout de suite, sans attendre le JavaScript.
//   nom       : nom du fichier d'origine dans src/assets/images (sans .webp)
//   variantes : largeurs des versions réduites (ex : [640])
//   sizes     : même valeur que l'attribut sizes de l'<img> dans le composant
function creerPrechargement(fichiersAssets, base, imageAdmin, { nom, largeurOrigine, variantes, sizes }) {
  // Image remplacée dans l'admin → on précharge celle-là
  if (imageAdmin) {
    const url = /^https?:\/\//.test(imageAdmin) ? imageAdmin : API + imageAdmin
    return `<link rel="preload" as="image" href="${echapper(url)}" fetchpriority="high" />`
  }
  // Vite ajoute un code au nom des fichiers : edith-portrait-Ab12Cd34.webp
  const trouver = (prefixe) => fichiersAssets.find((f) => new RegExp(`^${prefixe}-[\\w-]{8}\\.webp$`).test(f))
  const origine = trouver(nom)
  if (!origine) return ''
  const tailles = variantes
    .map((largeur) => [trouver(`${nom}-${largeur}`), largeur])
    .filter(([fichier]) => fichier)
    .map(([fichier, largeur]) => `${base}assets/${fichier} ${largeur}w`)
  tailles.push(`${base}assets/${origine} ${largeurOrigine}w`)
  return `<link rel="preload" as="image" href="${base}assets/${origine}" imagesrcset="${tailles.join(', ')}" imagesizes="${sizes}" fetchpriority="high" />`
}

function ajouterDansHead(html, balise) {
  return balise ? html.replace('</head>', `  ${balise}\n  </head>`) : html
}

async function ecrire(cheminRelatif, contenu) {
  const destination = join(DIST, cheminRelatif)
  await mkdir(dirname(destination), { recursive: true })
  await writeFile(destination, contenu)
}

async function main() {
  let gabarit = await readFile(join(DIST, 'index.html'), 'utf8')
  // Nom de domaine personnalisé : on remplace l'adresse GitHub Pages partout
  if (SITE !== URL_PAR_DEFAUT) gabarit = gabarit.replaceAll(URL_PAR_DEFAUT, SITE)

  // Textes SEO : ceux du code, remplacés par ceux modifiés dans l'admin
  const site = await lireApi('/site')
  const seo = fusionner(contenuFr.contenuSEO, site?.contenus?.fr?.contenuSEO)
  const titreAvecSite = (titre) => `${titre} · ${seo.nomSite}`

  // L'accueil aussi : ses textes ont pu être modifiés dans l'admin
  const accueil = seo.pages.accueil
  gabarit = creerPage(gabarit, {
    chemin: '/',
    titre: { onglet: accueil.titre, partage: accueil.titre },
    description: accueil.description,
  })

  // Préchargement du portrait (la plus grande image en haut de page)
  const fichiersAssets = await readdir(join(DIST, 'assets'))
  const base = '/' // le site est à la racine du domaine (base de vite.config.js)
  const imagesAdmin = site?.parametres?.images || {}
  const prechargementAccueil = creerPrechargement(fichiersAssets, base, imagesAdmin.portraitAccueil, {
    nom: 'edith-portrait',
    largeurOrigine: 1024,
    variantes: [640],
    sizes: '(max-width: 768px) 480px, (max-width: 1024px) 600px, 640px',
  })
  const prechargementAPropos = creerPrechargement(fichiersAssets, base, imagesAdmin.portraitAPropos, {
    nom: 'edith-a-propos',
    largeurOrigine: 670,
    variantes: [420],
    sizes: '(max-width: 768px) 90vw, (max-width: 1024px) 300px, 400px',
  })
  await ecrire('index.html', ajouterDansHead(gabarit, prechargementAccueil))

  const pages = [
    { chemin: '/a-propos', textes: seo.pages.aPropos, prechargement: prechargementAPropos },
    { chemin: '/actualites', textes: seo.pages.actualites },
  ]
  for (const { chemin, textes, prechargement } of pages) {
    const html = creerPage(gabarit, {
      chemin,
      titre: { onglet: titreAvecSite(textes.titre), partage: textes.titre },
      description: textes.description || seo.descriptionParDefaut,
    })
    await ecrire(`${chemin.slice(1)}/index.html`, ajouterDansHead(html, prechargement))
  }

  // Les articles publiés (si l'API répond)
  const articles = (await lireApi('/articles')) || []
  for (const article of articles) {
    const fr = article.traductions.fr
    const chemin = `/actualites/${article.slug}`
    const image = article.image ? (/^https?:\/\//.test(article.image) ? article.image : API + article.image) : null
    const html = creerPage(gabarit, {
      chemin,
      titre: { onglet: titreAvecSite(fr.titre), partage: fr.titre },
      description: fr.resume || seo.descriptionParDefaut,
      image,
      type: 'article',
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'BlogPosting',
        headline: fr.titre,
        description: fr.resume || undefined,
        image: image || undefined,
        datePublished: article.date_publication || undefined,
        dateModified: article.modifie_le,
        inLanguage: 'fr',
        mainEntityOfPage: urlComplete(chemin),
        author: { '@type': 'Person', name: 'Edith Florence Assona' },
      },
    })
    await ecrire(`actualites/${article.slug}/index.html`, html)
  }

  // sitemap.xml : chaque page, avec ses 3 versions de langue
  const entrees = [
    { chemin: '/', priorite: '1.0' },
    { chemin: '/a-propos', priorite: '0.8' },
    { chemin: '/actualites', priorite: '0.7' },
    ...articles.map((article) => ({
      chemin: `/actualites/${article.slug}`,
      priorite: '0.6',
      modifie: (article.modifie_le || '').slice(0, 10),
    })),
  ]
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${entrees
  .flatMap(({ chemin, priorite, modifie }) =>
    LANGUES.map(
      (langue) => `  <url>
    <loc>${echapper(urlComplete(chemin, langue))}</loc>${modifie ? `\n    <lastmod>${modifie}</lastmod>` : ''}
    <priority>${priorite}</priority>
${LANGUES.map((autre) => `    <xhtml:link rel="alternate" hreflang="${autre}" href="${echapper(urlComplete(chemin, autre))}" />`).join('\n')}
    <xhtml:link rel="alternate" hreflang="x-default" href="${echapper(urlComplete(chemin))}" />
  </url>`,
    ),
  )
  .join('\n')}
</urlset>
`
  await ecrire('sitemap.xml', sitemap)

  // robots.txt : tout est autorisé sauf l'admin
  const cheminBase = '/'
  await ecrire(
    'robots.txt',
    `User-agent: *\nAllow: /\nDisallow: ${cheminBase}admin\n\nSitemap: ${SITE}/sitemap.xml\n`,
  )

  // 404.html : page de secours (noindex) qui laisse React afficher la bonne page
  await ecrire('404.html', gabarit.replace(/(<meta name="robots" content=")[^"]*(")/, '$1noindex$2'))

  console.log(
    `✓ SEO : ${pages.length + 1} pages + ${articles.length} article(s), sitemap.xml et robots.txt générés` +
      (API && !site ? " (API injoignable : textes du code utilisés)" : ''),
  )
}

main().catch((erreur) => {
  console.error('✗ pages-statiques.js :', erreur)
  process.exit(1)
})
