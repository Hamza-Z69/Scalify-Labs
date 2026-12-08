/**
 * BUILD (Vercel + local) — injecte le snapshot pré-rendu dans dist/index.html.
 * Lit prerender/home-root.html (généré via `npm run snapshot`) et remplace
 * le <div id="root"></div> vide par le contenu pré-rendu. Aucun navigateur requis.
 * Résilient : si le snapshot est absent, on garde la SPA (build non bloqué).
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')
const SNAP = path.join(ROOT, 'prerender', 'home-root.html')
const INDEX = path.join(ROOT, 'dist', 'index.html')

if (!fs.existsSync(SNAP)) {
  console.warn('[inject-prerender] snapshot absent (prerender/home-root.html) — SPA conservée.')
  process.exit(0)
}
const rootHtml = fs.readFileSync(SNAP, 'utf8')
let html = fs.readFileSync(INDEX, 'utf8')
if (!html.includes('<div id="root"></div>')) {
  console.warn('[inject-prerender] #root introuvable ou déjà rempli — rien à faire.')
  process.exit(0)
}
html = html.replace('<div id="root"></div>', '<div id="root">' + rootHtml + '</div>')
fs.writeFileSync(INDEX, html)
console.log('[inject-prerender] home pré-rendue injectée (' + rootHtml.length + ' octets).')
