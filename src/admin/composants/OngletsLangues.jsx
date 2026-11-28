// =============================================================
// OngletsLangues.jsx — les onglets FR / EN / PT des formulaires
//   langue   : l'onglet actif
//   onChange : appelée avec le code de l'onglet cliqué
//   alertes  : { en: true } → petit point orange (traduction manquante…)
// =============================================================

import { LANGUES } from '../../data/contenu'

function OngletsLangues({ langue, onChange, alertes = {} }) {
  return (
    <div className="admin-onglets" role="tablist">
      {LANGUES.map(({ code, nom }) => (
        <button
          key={code}
          type="button"
          role="tab"
          aria-selected={langue === code}
          className={`admin-onglet ${langue === code ? 'est-actif' : ''}`}
          onClick={() => onChange(code)}
        >
          {nom}
          {alertes[code] && <span className="admin-onglet__point" title="À compléter" />}
        </button>
      ))}
    </div>
  )
}

export default OngletsLangues
