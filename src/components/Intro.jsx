import React, { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useStore } from '../lib/store.jsx'
import { gsap, ScrollTrigger } from '../lib/smooth.js'
import MeshCanvas from '../webgl/MeshCanvas.jsx'
import { BRANDS, BrandLogo } from './brandLogos.jsx'

// Plateformes de la constellation (sans Pinterest ni X, avec LinkedIn et ChatGPT Ads)
const EXTRA = [
  { name: 'LinkedIn', path: 'M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z' },
  { name: 'ChatGPT Ads', path: 'M22.2819 9.8211a5.9847 5.9847 0 0 0-.5157-4.9108 6.0462 6.0462 0 0 0-6.5098-2.9A6.0651 6.0651 0 0 0 4.9807 4.1818a5.9847 5.9847 0 0 0-3.9977 2.9 6.0462 6.0462 0 0 0 .7427 7.0966 5.98 5.98 0 0 0 .511 4.9107 6.051 6.051 0 0 0 6.5146 2.9001A5.9847 5.9847 0 0 0 13.2599 24a6.0557 6.0557 0 0 0 5.7718-4.2058 5.9894 5.9894 0 0 0 3.9977-2.9001 6.0557 6.0557 0 0 0-.7475-7.0729zm-9.022 12.6081a4.4755 4.4755 0 0 1-2.8764-1.0408l.1419-.0804 4.7783-2.7582a.7948.7948 0 0 0 .3927-.6813v-6.7369l2.02 1.1686a.071.071 0 0 1 .038.052v5.5826a4.504 4.504 0 0 1-4.4945 4.4944zm-9.6607-4.1254a4.4708 4.4708 0 0 1-.5346-3.0137l.142.0852 4.783 2.7582a.7712.7712 0 0 0 .7806 0l5.8428-3.3685v2.3324a.0804.0804 0 0 1-.0332.0615L9.74 19.9502a4.4992 4.4992 0 0 1-6.1408-1.6464zM2.3408 7.8956a4.485 4.485 0 0 1 2.3655-1.9728V11.6a.7664.7664 0 0 0 .3879.6765l5.8144 3.3543-2.0201 1.1685a.0757.0757 0 0 1-.071 0l-4.8303-2.7865A4.504 4.504 0 0 1 2.3408 7.872zm16.5963 3.8558L13.1038 8.364 15.1192 7.2a.0757.0757 0 0 1 .071 0l4.8303 2.7913a4.4944 4.4944 0 0 1-.6765 8.1042v-5.6772a.79.79 0 0 0-.407-.667zm2.0107-3.0231l-.142-.0852-4.7735-2.7818a.7759.7759 0 0 0-.7854 0L9.409 9.2297V6.8974a.0662.0662 0 0 1 .0284-.0615l4.8303-2.7866a4.4992 4.4992 0 0 1 6.6802 4.66zM8.3065 12.863l-2.02-1.1638a.0804.0804 0 0 1-.038-.0567V6.0742a4.4992 4.4992 0 0 1 7.3757-3.4537l-.142.0805L8.704 5.459a.7948.7948 0 0 0-.3927.6813zm1.0976-2.3654l2.602-1.4998 2.6069 1.4998v2.9994l-2.5974 1.4997-2.6067-1.4997Z' },
]
const DIF = [...BRANDS.filter((b) => b.name !== 'Pinterest' && b.name !== 'X'), ...EXTRA]
import './Intro.css'

/**
 * « Le point diffuse » — suite directe de la plongée du hero.
 * Le point orange réapparaît, émet des ondes (qui deviennent les lignes du fond),
 * puis les plateformes jaillissent du point le long de rayons et forment une constellation.
 * Dessous : la typo géante réagit à la vitesse du scroll.
 */
const LINE = {
  fr: ['Une stratégie,', 'diffusée partout où se joue l’attention.'],
  en: ['One strategy,', 'broadcast wherever attention lives.'],
}

export default function Intro() {
  const { t, lang } = useStore()
  const root = useRef(null)
  const stage = useRef(null)
  const track = useRef(null)
  const bridge = useRef(null)
  const [reduce, setReduce] = useState(false)
  const L = LINE[lang] || LINE.fr

  // Séquence épinglée : point → ondes → rayons + plateformes → phrase
  useEffect(() => {
    const el = root.current, st = stage.current
    if (!el || !st) return
    const rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    setReduce(rm)
    if (rm) { el.classList.add('is-static'); return }
    const logos = Array.from(st.querySelectorAll('.dif__logo'))
    const rays = Array.from(st.querySelectorAll('.dif__ray'))
    const n = logos.length
    // Positions sur une ellipse (constellation), recalculées au resize
    const place = () => {
      const w = st.clientWidth, h = st.clientHeight
      const mobile = w < 768
      // Ellipse bornée : jamais sur le titre (au-dessus) ni sur la phrase (en dessous) ni hors écran
      const cy = h * 0.47, pad = mobile ? 46 : 50
      const kk = st.querySelector('.dif__k'), ln = st.querySelector('.dif__line')
      const kBot = kk ? kk.offsetTop + kk.offsetHeight : 0
      const lTop = ln ? ln.offsetTop : h
      const sins = logos.map((_, i) => Math.sin(-Math.PI / 2 + ((i + 0.5) / n) * Math.PI * 2))
      const up = Math.max(0.01, -Math.min(...sins)), down = Math.max(0.01, Math.max(...sins))
      const ry = Math.max(60, Math.min((cy - kBot - pad) / up, (lTop - cy - pad) / down, 300))
      const rx = Math.max(90, Math.min(w * (mobile ? 0.4 : 0.36), 560, w / 2 - (mobile ? 30 : 190)))
      logos.forEach((lg, i) => {
        const a = -Math.PI / 2 + ((i + 0.5) / n) * Math.PI * 2   // décalé d'un demi-pas : rien pile en haut (titre)
        const x = Math.cos(a) * rx, y = Math.sin(a) * ry
        lg.dataset.x = x; lg.dataset.y = y
        const r = rays[i]; if (r) { r.style.width = Math.hypot(x, y) + 'px'; r.style.transform = `rotate(${Math.atan2(y, x)}rad)` }
      })
    }
    place()
    const ctx = gsap.context(() => {
      gsap.set(st.querySelector('.dif__dot'), { scale: 0 })
      gsap.set(st.querySelectorAll('.dif__ring'), { scale: 0.05, opacity: 0 })
      gsap.set(rays, { scaleX: 0 })
      gsap.set(logos, { x: 0, y: 0, scale: 0.2, opacity: 0 })
      gsap.set(st.querySelectorAll('.dif__line span'), { yPercent: 110 })
      gsap.set(st.querySelector('.dif__k'), { opacity: 0, y: 10 })
      gsap.set(el.querySelector('.mesh-canvas'), { opacity: 0.15 })

      // Entrée : le point, le titre et les lignes apparaissent PENDANT que la section monte
      // (pas d'écran noir entre la fin du hero et la constellation)
      gsap.timeline({ scrollTrigger: { trigger: el, start: 'top 95%', end: 'top 5%', scrub: 0.4 } })
        .to(el.querySelector('.mesh-canvas'), { opacity: 0.55, duration: 1 }, 0)
        .to(st.querySelector('.dif__dot'), { scale: 1, duration: 0.16, ease: 'back.out(4)' }, 0.8)
        .to(st.querySelector('.dif__k'), { opacity: 1, y: 0, duration: 0.15 }, 0.85)

      // Le fil de lumière : la lumière du portail (centre du hero) coule vers le bas, une comète
      // file le long du fil et vient « allumer » le point de la constellation.
      const br = bridge.current
      if (br) {
        const thread = br.querySelector('.dif__thread'), comet = br.querySelector('.dif__comet')
        const dotEl = st.querySelector('.dif__dot')
        const heroEl = document.querySelector('.htun')
        const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2)
        const draw = (p) => {
          const vh = window.innerHeight
          const hr = heroEl ? heroEl.getBoundingClientRect() : null
          const coreY = hr ? hr.top + Math.min(hr.height, vh) * 0.5 : -40
          const d = dotEl.getBoundingClientRect()
          const x = d.left + d.width / 2, dotY = d.top + d.height / 2
          const e = ease(Math.min(1, p / 0.82))
          const top = Math.max(-20, coreY)
          const head = coreY + (dotY - coreY) * e
          const h = Math.max(0, head - top)
          const fade = p > 0.84 ? Math.max(0, 1 - (p - 0.84) / 0.16) : 1
          thread.style.transform = `translate3d(${x}px, ${top}px, 0)`
          thread.style.height = h + 'px'
          thread.style.opacity = String(fade * Math.min(1, p / 0.05))
          comet.style.transform = `translate3d(${x}px, ${head}px, 0) scale(${(0.6 + e * 0.6).toFixed(3)})`
          comet.style.opacity = String(fade * Math.min(1, p / 0.05))
        }
        const show = (v) => { br.style.visibility = v ? 'visible' : 'hidden' }
        show(false)
        ScrollTrigger.create({
          trigger: el, start: 'top 95%', end: 'top 5%',
          onUpdate: (self) => draw(self.progress),
          onToggle: (self) => show(self.isActive),
        })
      }

      const tl = gsap.timeline({ defaults: { ease: 'none' } })
      tl.to(st.querySelectorAll('.dif__ring'), { scale: 1, opacity: 1, duration: 0.18, stagger: 0.035, ease: 'power2.out' }, 0)
        .to(st.querySelectorAll('.dif__ring'), { opacity: 0, duration: 0.12, stagger: 0.035 }, 0.16)
        .to(el.querySelector('.mesh-canvas'), { opacity: 1, duration: 0.25 }, 0.1)
        .to(rays, { scaleX: 1, duration: 0.12, stagger: 0.018, ease: 'power2.out' }, 0.2)
        .to(logos, { x: (i, e) => +e.dataset.x, y: (i, e) => +e.dataset.y, scale: 1, opacity: 1, duration: 0.14, stagger: 0.018, ease: 'power3.out' }, 0.22)
        .to(st.querySelectorAll('.dif__line span'), { yPercent: 0, duration: 0.1, stagger: 0.05, ease: 'power3.out' }, 0.52)
        .to({}, { duration: 0.2 })

      ScrollTrigger.create({
        trigger: el, start: 'top top', end: '+=150%', pin: true, scrub: 0.6,
        anticipatePin: 1, invalidateOnRefresh: true, animation: tl,
        onRefreshInit: place,
      })
    }, el)
    return () => ctx.revert()
  }, [lang])

  // Typo géante : défile, accélère et s'incline avec la vitesse du scroll ; le mot au centre se remplit
  useEffect(() => {
    const tr = track.current
    if (!tr) return
    const rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (rm) return
    let x = 0, raf = null, lastY = window.scrollY, vel = 0, on = false
    const words = Array.from(tr.querySelectorAll('.intro__bigword'))
    const io = new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on && !raf) raf = requestAnimationFrame(loop) })
    io.observe(tr)
    const loop = () => {
      if (!on) { raf = null; return }
      const y = window.scrollY, dy = y - lastY; lastY = y
      vel += (dy - vel) * 0.12
      x -= 0.6 + Math.min(18, Math.abs(vel) * 0.35)
      const half = tr.scrollWidth / 2
      if (-x >= half) x += half
      const skew = Math.max(-10, Math.min(10, -vel * 0.25))
      tr.style.transform = `translate3d(${x}px,0,0) skewX(${skew.toFixed(2)}deg)`
      const cx = window.innerWidth / 2
      words.forEach((w) => { const r = w.getBoundingClientRect(); w.classList.toggle('is-lit', r.left < cx && r.right > cx) })
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => { io.disconnect(); if (raf) cancelAnimationFrame(raf) }
  }, [t])

  return (
    <section id="presentation" className="intro intro--diffuse" ref={root}>
      {typeof document !== 'undefined' && createPortal(
        <div className="dif__bridge" ref={bridge} aria-hidden><span className="dif__thread" /><span className="dif__comet" /></div>,
        document.body)}
      <MeshCanvas intensity={0.7} bgVar="--bg" lineVar="--accent" />
      <div className="intro__veil" />

      <div className="dif__stage" ref={stage}>
        <div className="dif__k kicker">{t.intro.label}</div>
        {[0, 1, 2, 3, 4].map((k) => <span className="dif__ring" key={k} aria-hidden />)}
        {DIF.map((b, i) => <span className="dif__ray" key={'r' + i} aria-hidden />)}
        <span className="dif__dot" aria-hidden />
        {DIF.map((b, i) => (
          <span className="dif__logo" key={b.name}>
            <span className="dif__ic"><BrandLogo path={b.path} size={28} /></span>
            <em>{b.name}</em>
          </span>
        ))}
        <p className="dif__line display">
          <span className="dif__lw"><span>{L[0]}</span></span>
          <span className="dif__lw"><span className="serif-italic accent">{L[1]}</span></span>
        </p>
        {/* Mobile/accessibilité : le statement reste lisible si animations réduites */}
        {reduce && (
          <p className="intro__statement dif__fallback">{t.hero.sub_pre}<span className="accent">{t.hero.rotating[0]}</span>{t.hero.sub_post}{t.hero.sub_accent}</p>
        )}
      </div>

      <div className="intro__bigtype" aria-hidden>
        <div className="intro__bigtype-track dif__track" ref={track}>
          {[...t.intro.bigWords, ...t.intro.bigWords, ...t.intro.bigWords, ...t.intro.bigWords].map((w, i) => (
            <span className="intro__bigword" key={i}>{w}<span className="intro__star">✦</span></span>
          ))}
        </div>
      </div>
    </section>
  )
}
