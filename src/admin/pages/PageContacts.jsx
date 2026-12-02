// =============================================================
// PageContacts.jsx — coordonnées et réseaux sociaux (pied de page + menu)
// Le slogan, l'adresse et les horaires (traduits) sont dans
// "Textes du site" → "Pied de page".
// =============================================================

import { useState } from 'react'
import { Link } from 'react-router-dom'
import { FaPlus, FaTrash } from 'react-icons/fa6'
import { useAdmin, useParametres } from '../contexteAdmin'

const RESEAUX = [
  { code: 'facebook', nom: 'Facebook' },
  { code: 'instagram', nom: 'Instagram' },
  { code: 'linkedin', nom: 'LinkedIn' },
  { code: 'youtube', nom: 'YouTube' },
  { code: 'tiktok', nom: 'TikTok' },
  { code: 'x', nom: 'X (Twitter)' },
]

// 📘 La page "enveloppe" : elle recrée le formulaire (grâce à "key") quand les coordonnées
// enregistrées changent — par exemple quand l'API répond APRÈS l'ouverture de la page.
// Sans ça, le formulaire garderait les coordonnées d'exemple (data/commun.js)
// et "Enregistrer" écraserait les vraies.
function PageContacts() {
  const { parametres } = useParametres()
  const versionEnregistree = JSON.stringify([parametres.contacts, parametres.reseauxSociaux])
  return <FormulaireContacts key={versionEnregistree} />
}

function FormulaireContacts() {
  const { notifier } = useAdmin()
  const { parametres, enregistrerParametres } = useParametres()
  const [contacts, setContacts] = useState(parametres.contacts)
  const [reseaux, setReseaux] = useState(parametres.reseauxSociaux)
  const [envoiEnCours, setEnvoiEnCours] = useState(false)

  const changerContact = (champ, valeur) => setContacts((c) => ({ ...c, [champ]: valeur }))
  const changerReseau = (index, champ, valeur) => setReseaux((liste) => liste.map((r, i) => (i === index ? { ...r, [champ]: valeur } : r)))

  async function enregistrer(e) {
    e.preventDefault()
    setEnvoiEnCours(true)
    try {
      await enregistrerParametres({
        ...parametres,
        // WhatsApp : on ne garde que les chiffres (format du lien wa.me)
        contacts: { ...contacts, whatsapp: contacts.whatsapp.replace(/\D/g, '') },
        reseauxSociaux: reseaux.filter((r) => r.url.trim()),
      })
      notifier('Coordonnées enregistrées ✓')
    } catch (erreur) {
      notifier(erreur.message, 'erreur')
    } finally {
      setEnvoiEnCours(false)
    }
  }

  return (
    <form onSubmit={enregistrer}>
      <div className="admin-entete-page">
        <div>
          <h1>Footer & contacts</h1>
          <p className="admin-aide">
            Le slogan, l’adresse et les horaires se modifient dans <Link to="/admin/textes">Textes du site → Pied de page</Link> (ils sont
            traduits).
          </p>
        </div>
      </div>

      <section className="admin-carte admin-pile">
        <h2>Coordonnées</h2>
        <label className="admin-champ">
          <span>Email</span>
          <input type="email" value={contacts.email} onChange={(e) => changerContact('email', e.target.value)} />
        </label>
        <label className="admin-champ">
          <span>Téléphone (tel qu’affiché)</span>
          <input value={contacts.telephone} onChange={(e) => changerContact('telephone', e.target.value)} placeholder="+243 81 000 00 00" />
        </label>
        <label className="admin-champ">
          <span>WhatsApp (avec l’indicatif, chiffres uniquement)</span>
          <input value={contacts.whatsapp} onChange={(e) => changerContact('whatsapp', e.target.value)} placeholder="243810000000" />
        </label>
      </section>

      <section className="admin-carte admin-pile">
        <h2>Réseaux sociaux</h2>
        {reseaux.map((reseau, index) => (
          <div key={index} className="admin-ligne-reseau">
            <select value={reseau.reseau} onChange={(e) => changerReseau(index, 'reseau', e.target.value)} aria-label="Réseau">
              {RESEAUX.map(({ code, nom }) => (
                <option key={code} value={code}>
                  {nom}
                </option>
              ))}
            </select>
            <input value={reseau.url} onChange={(e) => changerReseau(index, 'url', e.target.value)} placeholder="https://…" aria-label="Adresse du profil" />
            <button
              type="button"
              className="admin-bouton-icone admin-bouton-icone--danger"
              onClick={() => setReseaux((liste) => liste.filter((_, i) => i !== index))}
              aria-label="Supprimer"
            >
              <FaTrash />
            </button>
          </div>
        ))}
        <button type="button" className="admin-bouton admin-bouton--discret" onClick={() => setReseaux((liste) => [...liste, { reseau: 'instagram', url: '' }])}>
          <FaPlus /> Ajouter un réseau
        </button>
      </section>

      <div className="admin-actions">
        <button type="submit" className="admin-bouton admin-bouton--plein" disabled={envoiEnCours}>
          {envoiEnCours ? 'Enregistrement…' : 'Enregistrer'}
        </button>
      </div>
    </form>
  )
}

export default PageContacts
