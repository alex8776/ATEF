// =============================================================
// exporter-seo.js — lancé automatiquement après "vite build" (voir package.json)
//
// Le serveur (atef-api/app/rendu.py, en Python) écrit dans le HTML de chaque page
// ses balises SEO et son texte principal, pour Google et les robots d'IA qui ne lancent
// pas le JavaScript. Mais les textes par défaut du site sont écrits en JavaScript
// (src/data/contenu.xx.js) : Python ne sait pas les lire.
//
// Ce script les "traduit" en JSON → dist/seo/donnees.json, avec :
//   - urlSite   : l'adresse publique du site (VITE_URL_SITE)
//   - segments  : les adresses traduites (src/data/adresses.js)
//   - contenus  : tous les textes par défaut, dans les 3 langues
//   - images    : les images d'origine du site (nom final avec son code, ex : edith-portrait-Ab12Cd34.webp)
//
// Les textes modifiés dans l'admin sont lus directement dans la base par le serveur :
// plus besoin de reconstruire le site après une modification ou un nouvel article.
// =============================================================

import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadEnv } from 'vite'
// (les 3 fichiers directement : contenu.js les importe sans ".js", ce que Node refuse)
import contenuFr from '../src/data/contenu.fr.js'
import contenuEn from '../src/data/contenu.en.js'
import contenuPt from '../src/data/contenu.pt.js'
import { LANGUES_SITE, SEGMENTS } from '../src/data/adresses.js'
import { URL_SITE } from '../src/data/commun.js'

const RACINE = join(dirname(fileURLToPath(import.meta.url)), '..')
const DIST = join(RACINE, 'dist')

// 📘 Node ne lit pas tout seul les fichiers .env : loadEnv() lit les mêmes que "vite build".
// Les variables déjà définies (ex : Docker) restent prioritaires.
const variables = { ...loadEnv('production', RACINE, 'VITE_'), ...process.env }
const urlSite = (variables.VITE_URL_SITE || URL_SITE).replace(/\/$/, '')

// ---------- Les images d'origine du site ----------
// src/data/imagesSite.js importe des fichiers .webp (Node ne sait pas les importer) :
// on lit donc ce fichier comme du texte pour savoir quelle image va avec quel emplacement.
async function imagesParDefaut() {
  const source = await readFile(join(RACINE, 'src/data/imagesSite.js'), 'utf8')
  // import portraitAccueil from '../assets/images/edith-portrait.webp' → { portraitAccueil: 'edith-portrait' }
  const fichiers = Object.fromEntries([...source.matchAll(/import (\w+) from '\.\.\/assets\/images\/([\w-]+)\.webp'/g)].map((m) => [m[1], m[2]]))
  const fichiersDist = await readdir(join(DIST, 'assets'))
  // Vite ajoute un code au nom : edith-portrait.webp → edith-portrait-Ab12Cd34.webp
  const trouver = (nom) => fichiersDist.find((f) => new RegExp(`^${nom}-[\\w-]{8}\\.webp$`).test(f))

  const images = {}
  // { cle: 'portraitAccueil', ... parDefaut: portraitAccueil, tailles: [{ src: portraitAccueil640, largeur: 640 }, …] }
  for (const [, ligne] of source.matchAll(/\{ (cle: '\w+'.*?) \},?\n/g)) {
    const cle = ligne.match(/cle: '(\w+)'/)[1]
    const nom = fichiers[ligne.match(/parDefaut: (\w+)/)[1]]
    const fichier = nom && trouver(nom)
    if (!fichier) continue
    const tailles = [...ligne.matchAll(/src: (\w+), largeur: (\d+)/g)]
      .map(([, variable, largeur]) => [trouver(fichiers[variable]), largeur])
      .filter(([f]) => f)
      .map(([f, largeur]) => `/assets/${f} ${largeur}w`)
    images[cle] = { src: `/assets/${fichier}`, srcset: tailles.join(', ') }
  }
  return images
}

async function main() {
  const donnees = {
    urlSite,
    langues: LANGUES_SITE,
    segments: SEGMENTS,
    contenus: { fr: contenuFr, en: contenuEn, pt: contenuPt },
    images: await imagesParDefaut(),
  }
  const destination = join(DIST, 'seo', 'donnees.json')
  await mkdir(dirname(destination), { recursive: true })
  await writeFile(destination, JSON.stringify(donnees))
  console.log(`✓ SEO : dist/seo/donnees.json (${Object.keys(donnees.images).length} images, adresse ${urlSite})`)
}

main().catch((erreur) => {
  console.error('✗ exporter-seo.js :', erreur)
  process.exit(1)
})
