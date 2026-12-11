import React, { useEffect, useRef, useState } from 'react'
import { useStore } from '../lib/store.jsx'
import { gsap, ScrollTrigger } from '../lib/smooth.js'
import MeshCanvas from '../webgl/MeshCanvas.jsx'
import { BRANDS, BrandLogo } from './brandLogos.jsx'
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
      const rx = Math.min(w * (mobile ? 0.4 : 0.36), 560), ry = Math.min(h * (mobile ? 0.27 : 0.28), 280)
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

      const tl = gsap.timeline({ defaults: { ease: 'none' } })
      tl.to(st.querySelector('.dif__dot'), { scale: 1, duration: 0.1, ease: 'back.out(3)' }, 0)
        .to(st.querySelector('.dif__k'), { opacity: 1, y: 0, duration: 0.08 }, 0.02)
        .to(st.querySelectorAll('.dif__ring'), { scale: 1, opacity: 1, duration: 0.18, stagger: 0.035, ease: 'power2.out' }, 0.04)
        .to(st.querySelectorAll('.dif__ring'), { opacity: 0, duration: 0.12, stagger: 0.035 }, 0.2)
        .to(el.querySelector('.mesh-canvas'), { opacity: 1, duration: 0.3 }, 0.18)
        .to(rays, { scaleX: 1, duration: 0.12, stagger: 0.018, ease: 'power2.out' }, 0.28)
        .to(logos, { x: (i, e) => +e.dataset.x, y: (i, e) => +e.dataset.y, scale: 1, opacity: 1, duration: 0.14, stagger: 0.018, ease: 'power3.out' }, 0.3)
        .to(st.querySelectorAll('.dif__line span'), { yPercent: 0, duration: 0.1, stagger: 0.05, ease: 'power3.out' }, 0.62)
        .to({}, { duration: 0.2 })

      ScrollTrigger.create({
        trigger: el, start: 'top top', end: '+=170%', pin: true, scrub: 0.6,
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
      <MeshCanvas intensity={0.7} bgVar="--bg" lineVar="--accent" />
      <div className="intro__veil" />

      <div className="dif__stage" ref={stage}>
        <div className="dif__k kicker">{t.intro.label}</div>
        {[0, 1, 2, 3, 4].map((k) => <span className="dif__ring" key={k} aria-hidden />)}
        {BRANDS.map((b, i) => <span className="dif__ray" key={'r' + i} aria-hidden />)}
        <span className="dif__dot" aria-hidden />
        {BRANDS.map((b, i) => (
          <span className="dif__logo" key={b.name}>
            <span className="dif__ic"><BrandLogo path={b.path} size={22} /></span>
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
