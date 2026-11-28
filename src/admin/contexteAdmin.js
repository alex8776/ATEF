// =============================================================
// contexteAdmin.js — ce que toutes les pages de l'admin partagent
//   - appelerApiAdmin(chemin, options) : appel à l'API (gère la session expirée)
//   - notifier(message, type)          : petit message en bas de l'écran
// =============================================================

import { createContext, useCallback, useContext } from 'react'
import { useLangue } from '../i18n/LangueContext'
import { contacts, reseauxSociaux } from '../data/commun'

export const ContexteAdmin = createContext(null)

export function useAdmin() {
  return useContext(ContexteAdmin)
}

// Les paramètres communs (contacts, réseaux sociaux, images du site)
// + la fonction pour les enregistrer
export function useParametres() {
  const { donneesSite, rechargerSite } = useLangue()
  const { appelerApiAdmin } = useAdmin()

  // Tant que rien n'a été enregistré : les valeurs écrites dans data/commun.js
  const parametres = {
    contacts: { ...contacts },
    reseauxSociaux,
    images: {},
    ...donneesSite.parametres,
  }

  const enregistrerParametres = useCallback(
    async (nouveaux) => {
      await appelerApiAdmin('/admin/parametres', { methode: 'PUT', corps: nouveaux })
      await rechargerSite() // le site affiche tout de suite la nouvelle version
    },
    [appelerApiAdmin, rechargerSite],
  )

  return { parametres, enregistrerParametres }
}
