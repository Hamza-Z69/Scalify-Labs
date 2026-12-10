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
      tl.fromTo(plane.current, { '--psc': 1, opacity: 1 }, { '--psc': 2.4, opacity: 0, ease: 'power2.in', duration: 0.2 }, 0.28) // la caméra traverse le slogan (il passe derrière nous)
      return () => { tl.scrollTrigger?.kill(); tl.kill() }
    }
    const buildSimple = (from, to) => () => {
      const tl = gsap.timeline({ scrollTrigger: { trigger: root.current, start: 'top top', end: '+=90%', pin: true, scrub: 0.5, anticipatePin: 1 } })
      tl.fromTo(plane.current, { '--ty': from }, { '--ty': to, ease: 'none', duration: 1 })
      return () => { tl.scrollTrigger?.kill(); tl.kill() }
    }
    mm.add('(min-width: 768px) and (prefers-reduced-motion: no-preference)', buildDive(300, -320))
    mm.add('(max-width: 767px) and (prefers-reduced-motion: no-preference)', buildDive(120, -200))
    mm.add('(prefers-reduced-motion: reduce)', buildSimple(10, -280))
    return () => mm.revert()
  }, [])

  // Tunnel + portail (canvas) + révélation du statement — pilotés par la progression
  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const mobile = false
    const canvas = canvasRef.current, section = root.current
    const clamp01 = (x) => Math.max(0, Math.min(1, x))
    if (reduce || mobile) { if (stmtRef.current) { stmtRef.current.style.opacity = 1; stmtRef.current.style.transform = 'none' } return }
    if (!canvas || !section) return
    const ctx = canvas.getContext('2d')
    const dpr = Math.min(1.5, window.devicePixelRatio || 1)
    let w = 0, h = 0
    const resize = () => { w = canvas.clientWidth; h = canvas.clientHeight; canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0) }
    resize(); window.addEventListener('resize', resize)
    const streaks = Array.from({ length: 140 }, () => ({ a: Math.random() * Math.PI * 2, r: Math.random(), len: 0.03 + Math.random() * 0.1, sp: 0.5 + Math.random() * 1.1 }))
    const raysEl = section.querySelector('.htun__rays'), glowEl = section.querySelector('.htun__glow'), botEl = section.querySelector('.htun__bottom')
    let raf = null, onScreen = false
    const io = new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; if (onScreen && !raf) raf = requestAnimationFrame(loop) }, { threshold: 0 })
    io.observe(section)
    const t0 = performance.now()
    const loop = () => {
      if (!onScreen) { raf = null; return }
      const p = progRef.current
      const time = (performance.now() - t0) / 1000
      const cx = w / 2, cy = h * 0.5, maxR = Math.hypot(w, h) / 2
      const d = clamp01((p - 0.28) / 0.36)                                     // plongée
      const vis = clamp01((p - 0.26) / 0.06) * (1 - clamp01((p - 0.72) / 0.14)) // présence du tunnel
      // Le décor (rayons, halo) s'efface pendant la traversée → arrivée calme
      if (raysEl) raysEl.style.opacity = String(1 - 0.8 * clamp01((p - 0.28) / 0.3))
      if (botEl) { const o = 1 - clamp01((p - 0.2) / 0.08); botEl.style.opacity = String(o); botEl.style.pointerEvents = o < 0.1 ? 'none' : '' }
      if (glowEl) glowEl.style.opacity = String(0.6 * (1 - 0.5 * clamp01((p - 0.28) / 0.3)))
      ctx.clearRect(0, 0, w, h)
      if (vis > 0.002) {
        ctx.fillStyle = `rgba(10,7,4,${(0.5 * vis * d).toFixed(3)})`; ctx.fillRect(0, 0, w, h)
        ctx.lineCap = 'round'
        // 1) Filaments de lumière (vitesse liée à la plongée)
        const speed = 0.0015 + d * d * 0.028
        for (const s of streaks) {
          s.r += s.sp * speed
          if (s.r > 1.12) { s.r -= 1.12; s.a = Math.random() * Math.PI * 2 }
          const r0 = s.r * maxR, r1 = Math.min(maxR * 1.15, (s.r + s.len * (0.25 + d * 1.4)) * maxR)
          const alpha = Math.min(0.7, 0.05 + s.r * 0.6) * d * vis
          ctx.strokeStyle = (s.sp > 1.25) ? `rgba(243,237,226,${(alpha * 0.8).toFixed(3)})` : `rgba(231,125,60,${alpha.toFixed(3)})`
          ctx.lineWidth = 0.5 + s.r * 1.3
          ctx.beginPath(); ctx.moveTo(cx + Math.cos(s.a) * r0, cy + Math.sin(s.a) * r0); ctx.lineTo(cx + Math.cos(s.a) * r1, cy + Math.sin(s.a) * r1); ctx.stroke()
        }
        // 2) Iris : anneaux concentriques fins qui défilent vers nous
        const ringSpeed = 0.08 + d * 0.9
        for (let k = 0; k < 9; k++) {
          const ph = (k / 9 + time * ringSpeed) % 1
          const rr = 4 + Math.pow(ph, 2.4) * maxR * 1.25
          const a = (1 - ph) * (0.15 + 0.5 * d) * vis
          ctx.strokeStyle = k % 3 === 0 ? `rgba(243,237,226,${(a * 0.6).toFixed(3)})` : `rgba(231,125,60,${a.toFixed(3)})`
          ctx.lineWidth = 0.6 + ph * 1.6
          ctx.beginPath(); ctx.arc(cx, cy, rr, 0, Math.PI * 2); ctx.stroke()
        }
        // 3) Le point : cœur net + halo doux (jamais d'aplat plein écran)
        const core = 3 + Math.pow(d, 3) * 26
        const halo = core * 6 + d * 120
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, halo)
        g.addColorStop(0, `rgba(255,236,214,${vis})`); g.addColorStop(core / halo, `rgba(255,190,130,${0.95 * vis})`)
        g.addColorStop(Math.min(0.99, (core * 2.4) / halo), `rgba(231,125,60,${0.45 * vis})`); g.addColorStop(1, 'rgba(231,125,60,0)')
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, halo, 0, Math.PI * 2); ctx.fill()
        // 4) Éclair d'arrivée : bref voile lumineux, puis retour au noir
        const flash = Math.exp(-Math.pow((d - 0.86) / 0.07, 2)) * vis
        if (flash > 0.01) {
          const fg = ctx.createRadialGradient(cx, cy, 0, cx, cy, maxR * 1.1)
          fg.addColorStop(0, `rgba(255,226,196,${(0.55 * flash).toFixed(3)})`); fg.addColorStop(0.5, `rgba(231,125,60,${(0.22 * flash).toFixed(3)})`); fg.addColorStop(1, 'rgba(14,10,6,0)')
          ctx.fillStyle = fg; ctx.fillRect(0, 0, w, h)
        }
      }
      // « Nous pilotons… » se met au point (flou → net) au cœur du point, puis RESTE :
      // c'est la fin du hero, il remonte avec la section (plus de doublon dans Présentation).
      if (stmtRef.current) {
        const sIn = clamp01((p - 0.66) / 0.2)
        const e = 1 - Math.pow(1 - sIn, 3)
        stmtRef.current.style.opacity = String(e)
        stmtRef.current.style.filter = sIn < 1 ? `blur(${((1 - e) * 14).toFixed(2)}px)` : 'none'
        stmtRef.current.style.transform = `translate(-50%, calc(-50% + ${((1 - e) * 26).toFixed(1)}px)) scale(${(1.06 - e * 0.06).toFixed(4)})`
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
