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

**En ligne** : le site et l'API tournent dans UN conteneur Docker sur un VPS Hetzner, derrière
nginx (HTTPS). Le `Dockerfile` à la racine construit le site puis l'API ; `VITE_API_URL` et
`VITE_URL_SITE` y sont passées automatiquement depuis `atef-api/.env` du serveur (`DOMAINE_SITE`).
Chaque `git push` sur `main` redéploie tout (`.github/workflows/deploy.yml`).
Guide complet : [atef-api/DEPLOIEMENT.md](atef-api/DEPLOIEMENT.md).

> Un article publié dans l'admin est immédiatement visible, y compris par Google et les IA :
> pas besoin de redéployer.


## Référencement (SEO) et visibilité dans les IA (GEO)

- **Langue dans l'adresse**, avec des noms de pages traduits : `/fr/a-propos`, `/en/about`,
  `/pt/sobre` ; `/fr/actualites/<slug>`, `/en/news/<slug>`, `/pt/noticias/<slug>`.
  Toutes les adresses sont définies dans **`src/data/adresses.js`** (le serveur les lit aussi).
  `/` redirige vers la langue du visiteur ; les anciennes adresses (`/a-propos?lang=en`) redirigent (301).
- **Le serveur écrit le HTML de chaque page** (`atef-api/app/rendu.py`) : titre, description,
  canonical, hreflang, Open Graph, données structurées (JSON-LD) ET le texte principal de la page.
  Les robots de Google et des IA (ChatGPT, Claude, Perplexity…) le lisent sans JavaScript.
  Un article publié dans l'admin est visible par les robots **immédiatement**, sans redéployer.
- **Fichiers pour les robots**, fabriqués à chaque demande à partir de la base :
  `/sitemap.xml`, `/robots.txt` (robots d'IA autorisés), `/llms.txt` et `/llms-full.txt`.
- **`npm run build`** lance aussi `scripts/exporter-seo.js` : il exporte les textes par défaut,
  les adresses et les images vers `dist/seo/donnees.json` pour le serveur (Python).
- **Textes Google** (titre + description de chaque page, fiche « personne » pour les données
  structurées : activité, organisation, ville, pays…) : Admin → Textes du site → « Référencement Google (SEO) ».
  Pour chaque article : adresse, titre et description Google, texte de l'image (onglet de chaque langue).
- **`src/seo/useSEO.js`** : remet ces balises à jour quand on change de page sans recharger.
- **Image de partage** : `public/og-image.jpg` (1200 × 630).
- Après la mise en ligne : envoie `https://<DOMAINE_SITE>/sitemap.xml` dans Google Search Console
  et Bing Webmaster Tools.

## Ajouter une page

1. Crée `src/pages/MaPage.jsx`.
2. Ajoute son adresse traduite dans `SEGMENTS` (`src/data/adresses.js`).
3. Ajoute la route dans la boucle des langues de `App.jsx` : `<Route path={adresse('maPage', langue)} element={<MaPage />} />`.
4. Ajoute le lien dans `liensMenu` (`data/contenu.fr.js`, `.en.js` et `.pt.js`), écrit en français : `/ma-page`.
5. Pour les robots : ajoute la page dans `atef-api/app/rendu.py` (fonction `repondre` et `sitemap`).

## À faire

- Remplacer `edith-conference.webp`, `edith-business-show.webp`, `logo-atef.png` et `badge-21.png` par les fichiers originaux en haute définition (les noms doivent rester les mêmes).
- Mettre le GIF du logo dans l'écran de chargement (instructions en haut de `EcranChargement.jsx`).
