import React, { useEffect, useRef } from 'react'
import { useStore } from '../lib/store.jsx'
import { gsap, scrollTo } from '../lib/smooth.js'
import { useMagnetic } from '../lib/anim.js'
import { ScrambleWord } from './bits.jsx'
import './HeroTunnel.css'

/**
 * Écran unique qui se transforme (une seule section pinnée) :
 *  slogan « VOTRE PUBLICITÉ, ENFIN RENTABLE. » → plonge dans le point orange
 *  (tunnel + portail) → le portail laisse place à « Nous pilotons… » qui apparaît
 *  AU MÊME ENDROIT. Pas de 2e bandeau.
 */
export default function HeroTunnel({ start = true }) {
  const { t } = useStore()
  const root = useRef(null)
  const plane = useRef(null)
  const canvasRef = useRef(null)
  const stmtRef = useRef(null)
  const progRef = useRef(0)
  const ctaA = useMagnetic(0.3)
  const ctaB = useMagnetic(0.3)

  const [pre, accentWord, post] = t.hero.title
  const words = [...pre.split(' '), accentWord, ...post.split(' ')]
  const accentIdx = pre.split(' ').length

  const rays = Array.from({ length: 44 }, (_, i) => {
    const a = (i / 44) * Math.PI * 2
    return { x2: 500 + Math.cos(a) * 900, y2: 340 + Math.sin(a) * 900 }
  })

  // Assemblage du slogan
  useEffect(() => {
    const el = root.current
    if (!el) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const lines = el.querySelectorAll('.htun__line')
    const items = el.querySelectorAll('[data-hfade]')
    const ctx = gsap.context(() => {
      if (reduce) { gsap.set([lines, items], { opacity: 1, y: 0 }); return }
      gsap.set(lines, { opacity: 0, yPercent: 40 })
      gsap.set(items, { opacity: 0, y: 24 })
      if (!start) return
      const tl = gsap.timeline({ delay: 0.15 })
      tl.to(lines, { opacity: 1, yPercent: 0, duration: 1, ease: 'power3.out', stagger: 0.08 })
        .to(items, { opacity: 1, y: 0, duration: 0.8, ease: 'power3.out', stagger: 0.1 }, '-=0.5')
    }, el)
    return () => ctx.revert()
  }, [start])

  // Séquence pinnée unique : slogan → plonge → statement (scrubbé)
  useEffect(() => {
    const mm = gsap.matchMedia()
    const buildDive = (from, to) => () => {
      // --psc doit être initialisé explicitement : sinon gsap lit la valeur CSS vide
      // comme 0 et le slogan se retrouve en scale(0) (invisible) dès la progression 0.
      gsap.set(plane.current, { '--psc': 1, opacity: 1 })
      const spacer = { v: 0 }
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: root.current, start: 'top top', end: '+=320%', pin: true, scrub: 0.5,
          anticipatePin: 1, invalidateOnRefresh: true,
          onUpdate: (self) => { progRef.current = self.progress },
        },
      })
      tl.to(spacer, { v: 1, duration: 1, ease: 'none' }, 0)                                  // durée = 1
      tl.fromTo(plane.current, { '--ty': from }, { '--ty': to, ease: 'none', duration: 0.3 }, 0)
      tl.to(root.current.querySelectorAll('[data-hfade]'), { opacity: 0, duration: 0.1 }, 0.26)
      tl.fromTo(plane.current, { '--psc': 1, opacity: 1 }, { '--psc': 0.28, opacity: 0, ease: 'power1.in', duration: 0.22 }, 0.3) // le slogan plonge dans le point
      return () => { tl.scrollTrigger?.kill(); tl.kill() }
    }
    const buildSimple = (from, to) => () => {
      const tl = gsap.timeline({ scrollTrigger: { trigger: root.current, start: 'top top', end: '+=90%', pin: true, scrub: 0.5, anticipatePin: 1 } })
      tl.fromTo(plane.current, { '--ty': from }, { '--ty': to, ease: 'none', duration: 1 })
      return () => { tl.scrollTrigger?.kill(); tl.kill() }
    }
    mm.add('(min-width: 768px) and (prefers-reduced-motion: no-preference)', buildDive(300, -320))
    mm.add('(max-width: 767px), (prefers-reduced-motion: reduce)', buildSimple(10, -280))
    return () => mm.revert()
  }, [])

  // Tunnel + portail (canvas) + révélation du statement — pilotés par la progression
  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const mobile = window.matchMedia('(max-width: 767px)').matches
    const canvas = canvasRef.current, section = root.current
    const clamp01 = (x) => Math.max(0, Math.min(1, x))
    if (reduce || mobile) { if (stmtRef.current) { stmtRef.current.style.opacity = 1; stmtRef.current.style.transform = 'none' } return }
    if (!canvas || !section) return
    const ctx = canvas.getContext('2d')
    const dpr = Math.min(1.5, window.devicePixelRatio || 1)
    let w = 0, h = 0
    const resize = () => { w = canvas.clientWidth; h = canvas.clientHeight; canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0) }
    resize(); window.addEventListener('resize', resize)
    const streaks = Array.from({ length: 190 }, () => ({ a: Math.random() * Math.PI * 2, r: Math.random(), len: 0.04 + Math.random() * 0.14, sp: 0.5 + Math.random() * 1.1 }))
    let raf = null, onScreen = false
    const io = new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; if (onScreen && !raf) raf = requestAnimationFrame(loop) }, { threshold: 0 })
    io.observe(section)
    const loop = () => {
      if (!onScreen) { raf = null; return }
      const p = progRef.current
      const cx = w / 2, cy = h / 2, maxR = Math.hypot(w, h) / 2
      // tunnel visible 0.30→0.78, pic 0.40→0.62 ; portail grossit 0.30→0.62
      const tunnelVis = clamp01((p - 0.3) / 0.08) * (1 - clamp01((p - 0.62) / 0.16))
      const dive = clamp01((p - 0.3) / 0.32)
      ctx.clearRect(0, 0, w, h)
      if (tunnelVis > 0.002) {
        ctx.fillStyle = `rgba(14,10,6,${0.26 * tunnelVis})`; ctx.fillRect(0, 0, w, h)
        ctx.lineCap = 'round'
        const speed = 0.002 + dive * 0.03
        for (const s of streaks) {
          s.r += s.sp * speed
          if (s.r > 1.12) { s.r -= 1.12; s.a = Math.random() * Math.PI * 2 }
          const r0 = s.r * maxR, r1 = Math.min(maxR * 1.15, (s.r + s.len * (0.3 + dive)) * maxR)
          const alpha = Math.min(0.85, 0.08 + s.r * 0.7) * dive * tunnelVis
          ctx.strokeStyle = (s.sp > 1.2) ? `rgba(243,237,226,${alpha * 0.7})` : `rgba(231,125,60,${alpha})`
          ctx.lineWidth = 1 + s.r * 2.4
          ctx.beginPath(); ctx.moveTo(cx + Math.cos(s.a) * r0, cy + Math.sin(s.a) * r0); ctx.lineTo(cx + Math.cos(s.a) * r1, cy + Math.sin(s.a) * r1); ctx.stroke()
        }
        const pr = 8 + dive * dive * maxR * 1.7
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, pr)
        g.addColorStop(0, `rgba(255,196,138,${tunnelVis})`); g.addColorStop(0.55, `rgba(231,125,60,${0.92 * tunnelVis})`); g.addColorStop(1, 'rgba(231,125,60,0)')
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, pr, 0, Math.PI * 2); ctx.fill()
      }
      // « Nous pilotons… » émerge et prend la place du portail (0.60→0.86),
      // puis fond en sortie (0.90→1.0) pour passer le relais à la section Présentation
      // qui reprend EXACTEMENT le même texte au même endroit à la libération du pin.
      if (stmtRef.current) {
        const sIn = clamp01((p - 0.6) / 0.26)
        const sOut = clamp01((p - 0.9) / 0.1)
        const sp = sIn * (1 - sOut)
        stmtRef.current.style.opacity = String(sp)
        stmtRef.current.style.transform = `translate(-50%, calc(-50% + ${(1 - sIn) * 44 - sOut * 30}px)) scale(${0.94 + sIn * 0.06})`
      }
      raf = requestAnimationFrame(loop)
    }
    return () => { io.disconnect(); window.removeEventListener('resize', resize); if (raf) cancelAnimationFrame(raf) }
  }, [])

  return (
    <section id="top" className="htun" ref={root}>
      <div className="htun__glow" />
      <svg className="htun__rays" viewBox="0 0 1000 1000" preserveAspectRatio="xMidYMid slice" aria-hidden>
        {rays.map((r, i) => <line key={i} x1="500" y1="340" x2={r.x2} y2={r.y2} stroke="var(--accent)" strokeWidth="1" strokeOpacity="0.18" />)}
      </svg>
      <canvas className="htun__tunnel" ref={canvasRef} aria-hidden />

      <div className="htun__stage">
        <div className="htun__tilt">
          <h1 className="htun__plane" ref={plane}>
            {words.map((w, i) => (
              <div key={i} className={`htun__line ${i === accentIdx ? 'accent' : ''}`}>{w}</div>
            ))}
          </h1>
        </div>
      </div>

      {/* Bandeau Présentation révélé à la sortie du portail — AU MÊME ENDROIT */}
      <p className="htun__statement intro__statement" ref={stmtRef}>
        {t.hero.sub_pre}
        <ScrambleWord words={t.hero.rotating} className="accent" />
        {t.hero.sub_post}
        <span className="intro__ul">{t.hero.sub_accent}</span>
      </p>

      <div className="htun__veil" />

      <div className="htun__bottom">
        <div className="htun__cta" data-hfade>
          <a ref={ctaA} href="#contact" onClick={(e) => { e.preventDefault(); scrollTo('#contact') }} className="btn btn--primary" data-cursor>
            {t.hero.cta_primary} <span className="btn__arrow">→</span>
          </a>
          <a ref={ctaB} href="#methode" onClick={(e) => { e.preventDefault(); scrollTo('#methode') }} className="btn btn--ghost" data-cursor>
            {t.hero.cta_secondary}
          </a>
        </div>
        <div className="htun__avail" data-hfade>{t.hero.availability}</div>
      </div>
    </section>
  )
}
