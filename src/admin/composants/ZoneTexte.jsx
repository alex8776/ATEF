// =============================================================
// ZoneTexte.jsx — un <textarea> qui grandit tout seul avec le texte
// =============================================================

import { useLayoutEffect, useRef } from 'react'

function ZoneTexte({ value, onChange, lignesMin = 2, ...autres }) {
  const zone = useRef(null)

  // 📘 useLayoutEffect : s'exécute juste avant l'affichage → pas de "saut" visible
  useLayoutEffect(() => {
    const element = zone.current
    if (!element) return
    element.style.height = 'auto' // on réinitialise…
    element.style.height = `${element.scrollHeight + 2}px` // …puis on prend la hauteur du texte
  }, [value])

  return <textarea ref={zone} rows={lignesMin} value={value} onChange={onChange} {...autres} />
}

export default ZoneTexte
