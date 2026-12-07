/**
 * Pré-rendu statique de la home (SPA Vite+React).
 * Après `vite build`, on charge le site construit dans un navigateur headless
 * (prefers-reduced-motion → contenu visible + compteurs à leur vraie valeur),
 * puis on injecte le HTML rendu dans #root de dist/index.html.
 * Les pages /mentions-legales et /confidentialite sont déjà du HTML statique.
 * Résilient : si puppeteer est indisponible ou échoue, on garde la SPA telle quelle.
 */
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DIST = path.resolve(__dirname, '..', 'dist')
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

// Vercel/CI : Chromium serverless (@sparticuz, pas de libs système requises).
// Local : puppeteer complet (avec son propre Chromium).
async function launchBrowser() {
  const onServer = !!(process.env.VERCEL || process.env.CI)
  if (onServer) {
    try {
      const chromium = (await import('@sparticuz/chromium')).default
      const puppeteer = (await import('puppeteer-core')).default
      return await puppeteer.launch({
        args: [...chromium.args, '--no-sandbox', '--disable-dev-shm-usage'],
        executablePath: await chromium.executablePath(),
        headless: true,
      })
    } catch (e) { console.warn('[prerender] @sparticuz/chromium KO, fallback puppeteer :', e.message) }
  }
  const puppeteer = (await import('puppeteer')).default
  return await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage'] })
}

async function main() {
  const server = serve()
  let browser
  try {
    browser = await launchBrowser()
    const page = await browser.newPage()
    await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
    // On n'a pas besoin des médias lourds ni de GTM pour capturer le texte.
    await page.setRequestInterception(true)
    page.on('request', (r) => {
      const u = r.url()
      if (/googletagmanager\.com|\.mp4($|\?)/.test(u)) return r.abort()
      r.continue()
    })
    await page.goto(`http://localhost:${PORT}/`, { waitUntil: 'domcontentloaded', timeout: 45000 })
    await page.waitForSelector('#root .htun__line', { timeout: 20000 })
    await new Promise((r) => setTimeout(r, 1500))
    // Neutralise les styles inline qui masquent (opacity<1 / visibility) → texte visible.
    await page.evaluate(() => {
      document.querySelectorAll('#root [style]').forEach((el) => {
        if (el.style.opacity !== '' && parseFloat(el.style.opacity) < 1) el.style.removeProperty('opacity')
        el.style.removeProperty('visibility')
      })
    })
    const rootHtml = await page.$eval('#root', (el) => el.innerHTML)
    if (!rootHtml || rootHtml.length < 500) throw new Error('contenu #root trop court (' + (rootHtml ? rootHtml.length : 0) + ')')
    const indexPath = path.join(DIST, 'index.html')
    let html = fs.readFileSync(indexPath, 'utf8')
    html = html.replace('<div id="root"></div>', '<div id="root">' + rootHtml + '</div>')
    fs.writeFileSync(indexPath, html)
    console.log('[prerender] home pré-rendue — #root rempli (' + rootHtml.length + ' octets).')
  } catch (e) {
    console.warn('[prerender] échec, SPA conservée telle quelle :', e.message)
  } finally {
    if (browser) await browser.close()
    server.close()
  }
}

main()
