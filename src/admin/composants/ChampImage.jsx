// =============================================================
// ChampImage.jsx — un champ de formulaire "image" :
// aperçu + bouton "Choisir" (ouvre le SelecteurImage) + bouton "Retirer"
//
//   valeur     : "/uploads/xxx.webp" ou null
//   parDefaut  : image affichée quand aucune n'est choisie (optionnel)
//   onChange   : appelée avec le nouveau chemin (ou null)
// =============================================================

import { useState } from 'react'
import { urlImage } from '../../api/client'
import SelecteurImage from './SelecteurImage'

function ChampImage({ libelle, valeur, parDefaut, onChange, texteRetirer = 'Retirer' }) {
  const [selecteurOuvert, setSelecteurOuvert] = useState(false)
  const apercu = urlImage(valeur) || parDefaut

  return (
    <div className="admin-champ">
      {libelle && <span>{libelle}</span>}
      <div className="admin-champ-image">
        <div className="admin-champ-image__apercu">
          {apercu ? <img src={apercu} alt="" /> : <span>Aucune image</span>}
        </div>
        <div className="admin-champ-image__boutons">
          <button type="button" className="admin-bouton" onClick={() => setSelecteurOuvert(true)}>
            Choisir…
          </button>
          {valeur && (
            <button type="button" className="admin-bouton admin-bouton--discret" onClick={() => onChange(null)}>
              {texteRetirer}
            </button>
          )}
        </div>
      </div>

      {selecteurOuvert && (
        <SelecteurImage
          fermer={() => setSelecteurOuvert(false)}
          quandChoisie={(chemin) => {
            onChange(chemin)
            setSelecteurOuvert(false)
          }}
        />
      )}
    </div>
  )
}

export default ChampImage
