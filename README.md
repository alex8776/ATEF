# A.T.E.F — Front-end React

Site vitrine d'Edith Assona. React 19 + Vite + React Router, en CSS classique (sans Tailwind).

## Lancer le projet

```bash
npm install      # installe les dépendances (une seule fois)
npm run dev      # lance le site en local → http://localhost:5173
npm run build    # génère la version finale dans /dist (à mettre en ligne)
```

## Où trouver quoi

```
src/
├── main.jsx                 → point de départ (affiche <App /> dans la page)
├── App.jsx                  → structure commune + routes (quelle page pour quelle adresse)
├── index.css                → couleurs, polices, styles globaux
├── data/contenu.fr.js       → ✏️ textes d'origine en français (idem .en.js / .pt.js)
├── data/commun.js           → contacts et liens communs aux 3 langues
├── data/imagesSite.js       → images du site remplaçables depuis l'admin
├── i18n/LangueContext.jsx   → langue choisie + textes modifiés dans l'admin
├── api/client.js            → tous les appels à l'API
├── admin/                   → 🔐 le panel admin (/admin)
├── assets/images/           → images
├── pages/
│   ├── PageAccueil.jsx      → la page d'accueil = assemblage des sections
│   ├── PageAPropos.jsx      → biographie complète
│   ├── PageActualites.jsx   → liste des articles (écrits dans l'admin)
│   ├── PageArticle.jsx      → un article
│   └── PageEnConstruction.jsx → page temporaire (About, News, Programme)
└── components/              → les "briques" réutilisables (1 .jsx + 1 .css chacune)
    ├── EcranChargement      → écran logo au démarrage
    ├── BarreNavigation      → menu du haut (+ burger mobile)
    ├── SectionAccueil       → "Grâce et gratitude."
    ├── SectionBiographie    → "Edith Assona"
    ├── SectionEvenement     → "A21 Business Show"
    ├── PiedDePage           → footer
    ├── BoutonDore           → bouton doré réutilisé 3×
    ├── SignatureAdvisor     → "21 Advisor" réutilisé 4×
    └── RemonterEnHaut       → remonte en haut à chaque changement de page
```

Les commentaires marqués 📘 expliquent un concept React la première fois qu'il apparaît.

## Panel admin

Le panel admin (`/admin`) permet de tout gérer sans toucher au code : textes (FR/EN/PT),
événements, actualités, images, contacts et réseaux sociaux. Il a besoin de l'API
(dossier **`atef-api/`** de ce dépôt, FastAPI + MySQL, voir son README).

**En local** : double-clic sur `lancer-atef.bat` (lance l'API + le site et ouvre l'admin), ou :

1. Lance l'API : `cd D:\ATF\atef\atef-api` puis `.\venv\Scripts\python.exe -m uvicorn app.main:app --reload`
2. `.env.local` (déjà créé, ignoré par Git) contient `VITE_API_URL=http://localhost:8000`
   (modèle : `.env.example`).
3. `npm.cmd run dev` puis ouvre http://localhost:5173/admin

Sans API, le site fonctionne quand même avec les textes et images du code.
Les modifications faites dans l'admin passent toujours avant les textes du code.

**En ligne** : le site et l'API tournent dans Docker sur un VPS Hetzner. Le `Dockerfile` à la
racine construit le site dans l'image Caddy ; `VITE_API_URL` et `VITE_URL_SITE` y sont passées
automatiquement depuis `atef-api/.env` du serveur (`DOMAINE_API`, `DOMAINE_SITE`).
Chaque `git push` sur `main` redéploie tout (`.github/workflows/deploy.yml`).
Guide complet : [atef-api/DEPLOIEMENT.md](atef-api/DEPLOIEMENT.md).

> Après avoir publié un article, relance le déploiement : le build lui crée une vraie page HTML
> (titre, image, description pour Google et les aperçus WhatsApp/Facebook).

## Référencement (SEO)

- **Textes Google** (titre + description de chaque page, en 3 langues) : `contenuSEO` dans
  `data/contenu.xx.js`, ou Admin → Textes du site → « Référencement Google (SEO) ».
- **`src/seo/useSEO.js`** : met à jour titre, description, aperçus WhatsApp/Facebook (Open Graph),
  adresse canonique et versions de langue (hreflang) sur chaque page.
- **Langues** : chaque langue a sa propre adresse (`/a-propos/?lang=en`), que Google peut indexer.
- **`npm run build`** lance aussi `scripts/pages-statiques.js`, qui crée une vraie page HTML
  par adresse (plus d'erreur 404 sur /a-propos), `sitemap.xml` et `robots.txt`.
  Les articles publiés sont inclus si l'API répond pendant le build (`VITE_API_URL`).
- **Image de partage** : `public/og-image.jpg` (1200 × 630).
- Après la mise en ligne : ajoute le site dans Google Search Console et envoie
  `https://<DOMAINE_SITE>/sitemap.xml`.

## Ajouter une page

1. Crée `src/pages/MaPage.jsx`.
2. Ajoute la route dans `App.jsx` : `<Route path="/ma-page" element={<MaPage />} />`.
3. Ajoute le lien dans `liensMenu` (`data/contenu.fr.js`, `.en.js` et `.pt.js`).

## À faire

- Remplacer `edith-conference.webp`, `edith-business-show.webp`, `logo-atef.png` et `badge-21.png` par les fichiers originaux en haute définition (les noms doivent rester les mêmes).
- Mettre le GIF du logo dans l'écran de chargement (instructions en haut de `EcranChargement.jsx`).
