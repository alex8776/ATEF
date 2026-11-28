// =============================================================
// client.js — TOUS LES APPELS À L'API (le backend FastAPI)
//
// L'adresse de l'API se règle dans le fichier .env.local à la racine du projet :
//   VITE_API_URL=http://localhost:8000
// (et dans GitHub → Settings → Variables pour le site en ligne, voir README)
//
// Si VITE_API_URL est vide, le site fonctionne quand même :
// il affiche les textes et images écrits dans le code.
// =============================================================

// 📘 import.meta.env : les variables d'environnement de Vite (elles doivent commencer par VITE_)
// .replace(/\/$/, '') : enlève un éventuel "/" à la fin
export const API_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '')

export const apiDisponible = Boolean(API_URL)

// Où on garde le jeton de connexion de l'admin dans le navigateur
const CLE_JETON = 'atef-admin-jeton'

export function lireJeton() {
  try {
    return localStorage.getItem(CLE_JETON)
  } catch {
    return null
  }
}

export function enregistrerJeton(jeton) {
  try {
    if (jeton) localStorage.setItem(CLE_JETON, jeton)
    else localStorage.removeItem(CLE_JETON)
  } catch {
    // stockage indisponible (navigation privée…) : la connexion ne sera pas retenue
  }
}

// Erreur "propre" avec le message renvoyé par l'API
export class ErreurApi extends Error {
  constructor(message, statut) {
    super(message)
    this.statut = statut
  }
}

// Transforme le "detail" d'une erreur FastAPI en phrase lisible
function messageErreur(corps, statut) {
  const detail = corps?.detail
  if (typeof detail === 'string') return detail
  // Erreur 422 : liste des champs invalides
  if (Array.isArray(detail)) {
    return detail
      .map((erreur) => `${erreur.loc?.slice(1).join(' → ') || 'champ'} : ${erreur.msg}`)
      .join('\n')
  }
  return `Erreur ${statut}`
}

// La fonction de base : appelle l'API et renvoie la réponse en JSON
//   chemin  : '/evenements', '/admin/articles/3'…
//   options : { methode: 'POST', corps: {...}, fichier: File }
export async function appelerApi(chemin, { methode = 'GET', corps, fichier } = {}) {
  if (!apiDisponible) {
    throw new ErreurApi("L'API n'est pas configurée (VITE_API_URL est vide)", 0)
  }

  const entetes = {}
  const jeton = lireJeton()
  if (jeton) entetes.Authorization = `Bearer ${jeton}`

  let body
  if (fichier) {
    // Envoi d'image : format "formulaire" (FormData)
    body = new FormData()
    body.append('fichier', fichier)
  } else if (corps !== undefined) {
    entetes['Content-Type'] = 'application/json'
    body = JSON.stringify(corps)
  }

  let reponse
  try {
    reponse = await fetch(API_URL + chemin, { method: methode, headers: entetes, body })
  } catch {
    throw new ErreurApi("Impossible de joindre l'API. Est-elle bien lancée ?", 0)
  }

  // 204 = succès sans contenu (ex : suppression)
  if (reponse.status === 204) return null

  const donnees = await reponse.json().catch(() => null)
  if (!reponse.ok) {
    // Jeton expiré ou invalide → on l'oublie, l'admin devra se reconnecter
    if (reponse.status === 401) enregistrerJeton(null)
    throw new ErreurApi(messageErreur(donnees, reponse.status), reponse.status)
  }
  return donnees
}

// Transforme le chemin d'une image envoyée ("/uploads/photo.webp")
// en adresse complète ("http://localhost:8000/uploads/photo.webp")
export function urlImage(chemin) {
  if (!chemin) return null
  if (/^https?:\/\//.test(chemin)) return chemin
  return API_URL + chemin
}
