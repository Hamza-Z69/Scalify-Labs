/**
 * LOCAL — génère le snapshot pré-rendu de la home.
 * Lance le site construit dans un navigateur headless (prefers-reduced-motion →
 * contenu visible + compteurs à leur vraie valeur), capture le HTML de #root,
 * et l'écrit dans prerender/home-root.html (fichier commité).
 * À relancer (`npm run snapshot`) quand le contenu de la home change.
 * Le build Vercel n'exécute PAS ce script (voir scripts/inject-prerender.mjs).
 */
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')
const DIST = path.join(ROOT, 'dist')
const OUT = path.join(ROOT, 'prerender', 'home-root.html')
const PORT = 8123

const MIME = {
  '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.css': 'text/css', '.json': 'application/json', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
  '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.woff2': 'font/woff2',
  '.mp4': 'video/mp4', '.txt': 'text/plain', '.xml': 'application/xml',
}

function serve() {
  return http.createServer((req, res) => {
    let p = decodeURIComponent(req.url.split('?')[0])
    if (p === '/' || p === '') p = '/index.html'
    let file = path.join(DIST, p)
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(DIST, 'index.html')
    fs.readFile(file, (err, data) => {
      if (err) { res.writeHead(404); res.end('404'); return }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' })
      res.end(data)
    })
  }).listen(PORT)
}

async function main() {
  const puppeteer = (await import('puppeteer')).default
  const server = serve()
  const browser = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage'] })
  try {
    const page = await browser.newPage()
    await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
    // Consentement posé uniquement pour le snapshot → la bannière cookies n'est pas
    // figée dans le HTML pré-rendu (évite un flash pour les visiteurs déjà consentants).
    await page.evaluateOnNewDocument(() => { try { localStorage.setItem('scalify-consent', 'accepted') } catch (e) {} })
    await page.setRequestInterception(true)
    page.on('request', (r) => { (/googletagmanager\.com|\.mp4($|\?)/.test(r.url())) ? r.abort() : r.continue() })
    await page.goto(`http://localhost:${PORT}/`, { waitUntil: 'domcontentloaded', timeout: 45000 })
    await page.waitForSelector('#root .htun__line', { timeout: 20000 })
    await new Promise((r) => setTimeout(r, 1500))
    await page.evaluate(() => {
      document.querySelectorAll('#root [style]').forEach((el) => {
        if (el.style.opacity !== '' && parseFloat(el.style.opacity) < 1) el.style.removeProperty('opacity')
        el.style.removeProperty('visibility')
      })
    })
    const rootHtml = await page.$eval('#root', (el) => el.innerHTML)
    if (!rootHtml || rootHtml.length < 500) throw new Error('contenu #root trop court')
    fs.mkdirSync(path.dirname(OUT), { recursive: true })
    fs.writeFileSync(OUT, rootHtml)
    // Injecte aussi dans le dist courant pour vérification locale immédiate.
    const idx = path.join(DIST, 'index.html')
    fs.writeFileSync(idx, fs.readFileSync(idx, 'utf8').replace('<div id="root"></div>', '<div id="root">' + rootHtml + '</div>'))
    console.log('[snapshot] prerender/home-root.html écrit (' + rootHtml.length + ' octets) + injecté dans dist.')
  } finally {
    await browser.close()
    server.close()
  }
}

main().catch((e) => { console.error('[snapshot] échec :', e.message); process.exit(1) })
