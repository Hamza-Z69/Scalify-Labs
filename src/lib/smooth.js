import Lenis from 'lenis'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)
// Mobile : la barre d'adresse qui se replie ne doit pas recalculer les épinglages (saccades)
ScrollTrigger.config({ ignoreMobileResize: true })

let lenis = null

export function initSmoothScroll() {
  if (lenis) return lenis
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  lenis = new Lenis({
    duration: 1.1,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    smoothWheel: !reduce,
    lerp: 0.09,
    // Swipe horizontal (trackpad, molette inclinable, Maj+molette) = avance aussi dans la page
    gestureOrientation: 'both',
  })
  initHorizontalTouch()

  lenis.on('scroll', ScrollTrigger.update)
  gsap.ticker.add((time) => lenis.raf(time * 1000))
  gsap.ticker.lagSmoothing(0)
  if (typeof window !== 'undefined') window.__lenis = lenis
  return lenis
}

// Mobile : dans les sections à défilement horizontal ([data-hscroll]), un glissé du doigt
// vers la gauche/droite fait avancer/reculer la page, comme un glissé vertical.
function initHorizontalTouch() {
  let x0 = 0, y0 = 0, lastX = 0, active = false, horiz = null
  window.addEventListener('touchstart', (e) => {
    const t = e.touches[0]
    active = !!e.target.closest?.('[data-hscroll]')
    x0 = lastX = t.clientX; y0 = t.clientY; horiz = null
  }, { passive: true })
  window.addEventListener('touchmove', (e) => {
    if (!active) return
    const t = e.touches[0]
    if (horiz === null) {
      const dx = Math.abs(t.clientX - x0), dy = Math.abs(t.clientY - y0)
      if (dx + dy < 8) return
      horiz = dx > dy * 1.2
    }
    if (!horiz) return
    e.preventDefault()
    const d = lastX - t.clientX
    lastX = t.clientX
    window.scrollBy(0, d * 1.6)
  }, { passive: false })
}

export function getLenis() { return lenis }

export function scrollTo(target, opts = {}) {
  if (lenis) lenis.scrollTo(target, { offset: -20, duration: 1.2, ...opts })
  else {
    const el = typeof target === 'string' ? document.querySelector(target) : target
    el?.scrollIntoView({ behavior: 'smooth' })
  }
}

export { gsap, ScrollTrigger }
