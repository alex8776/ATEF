import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // 📘 Le site est servi à la racine de son domaine (https://mondomaine.com/) par Caddy, sur le VPS.
  // "base" indique à Vite où chercher les images, le CSS et le JS. React Router
  // le reprend tout seul (basename={import.meta.env.BASE_URL} dans main.jsx).
  base: '/',
})
