import React, { useEffect, useRef } from 'react'
import { useStore } from '../lib/store.jsx'
import { gsap, scrollTo } from '../lib/smooth.js'
import { useMagnetic } from '../lib/anim.js'
import './HeroTunnel.css'

export default function HeroTunnel({ start = true }) {
  const { t } = useStore()
  const root = useRef(null)
  const plane = useRef(null)
  const canvasRef = useRef(null)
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

  // Intro cinétique (assemblage du slogan)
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

  // Séquence pinnée : titre défile → se retire → PLONGÉE (tunnel + portail) dans LA MÊME section
  useEffect(() => {
    const mm = gsap.matchMedia()
    // Desktop : titre (0→0.45) puis plongée (0.5→1)
    const buildDive = (from, to) => () => {
      const spacer = { v: 0 }
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: root.current, start: 'top top', end: '+=240%', pin: true, scrub: 0.5,
          anticipatePin: 1, invalidateOnRefresh: true,
          onUpdate: (self) => { progRef.current = self.progress },
        },
      })
      tl.to(spacer, { v: 1, duration: 1, ease: 'none' }, 0)                                   // cale la durée à 1
      tl.fromTo(plane.current, { '--ty': from }, { '--ty': to, ease: 'none', duration: 0.45 }, 0)
      tl.to(root.current.querySelectorAll('[data-hfade]'), { opacity: 0, duration: 0.12 }, 0.4)
      tl.to(plane.current, { opacity: 0, ease: 'power1.in', duration: 0.26 }, 0.5)
      return () => { tl.scrollTrigger?.kill(); tl.kill() }
    }
    // Mobile / reduced-motion : juste le défilement du titre, pas de plongée canvas
    const buildSimple = (from, to, end) => () => {
      const tl = gsap.timeline({ scrollTrigger: { trigger: root.current, start: 'top top', end, pin: true, scrub: 0.5, anticipatePin: 1 } })
      tl.fromTo(plane.current, { '--ty': from }, { '--ty': to, ease: 'none', duration: 1 })
      return () => { tl.scrollTrigger?.kill(); tl.kill() }
    }
    mm.add('(min-width: 768px) and (prefers-reduced-motion: no-preference)', buildDive(300, -320))
    mm.add('(max-width: 767px), (prefers-reduced-motion: reduce)', buildSimple(10, -280, '+=90%'))
    return () => mm.revert()
  }, [])

  // Tunnel « vitesse lumière » + portail — canvas 2D piloté par la progression du scroll
  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const mobile = window.matchMedia('(max-width: 767px)').matches
    const canvas = canvasRef.current, section = root.current
    if (!canvas || !section || reduce || mobile) return
    const ctx = canvas.getContext('2d')
    const dpr = Math.min(1.5, window.devicePixelRatio || 1)
    let w = 0, h = 0
    const resize = () => {
      w = canvas.clientWidth; h = canvas.clientHeight
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize(); window.addEventListener('resize', resize)
    const streaks = Array.from({ length: 190 }, () => ({
      a: Math.random() * Math.PI * 2, r: Math.random(), len: 0.04 + Math.random() * 0.14, sp: 0.5 + Math.random() * 1.1,
    }))
    let raf = null, onScreen = false
    const io = new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; if (onScreen && !raf) raf = requestAnimationFrame(loop) }, { threshold: 0 })
    io.observe(section)
    const loop = () => {
      if (!onScreen) { raf = null; return }
      const dive = Math.max(0, Math.min(1, (progRef.current - 0.5) / 0.5)) // plongée = dernier 50 %
      const cx = w / 2, cy = h / 2, maxR = Math.hypot(w, h) / 2
      if (dive <= 0.001) { ctx.clearRect(0, 0, w, h); raf = requestAnimationFrame(loop); return }
      ctx.fillStyle = 'rgba(14,10,6,0.26)'; ctx.fillRect(0, 0, w, h)
      ctx.lineCap = 'round'
      const speed = 0.002 + dive * 0.03
      for (const s of streaks) {
        s.r += s.sp * speed
        if (s.r > 1.12) { s.r -= 1.12; s.a = Math.random() * Math.PI * 2 }
        const r0 = s.r * maxR, r1 = Math.min(maxR * 1.15, (s.r + s.len * (0.3 + dive)) * maxR)
        const x0 = cx + Math.cos(s.a) * r0, y0 = cy + Math.sin(s.a) * r0
        const x1 = cx + Math.cos(s.a) * r1, y1 = cy + Math.sin(s.a) * r1
        const alpha = Math.min(0.85, 0.08 + s.r * 0.7) * dive
        ctx.strokeStyle = (s.sp > 1.2) ? `rgba(243,237,226,${alpha * 0.7})` : `rgba(231,125,60,${alpha})`
        ctx.lineWidth = 1 + s.r * 2.4
        ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke()
      }
      const pr = 8 + dive * dive * maxR * 1.7
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, pr)
      g.addColorStop(0, 'rgba(255,196,138,1)'); g.addColorStop(0.55, 'rgba(231,125,60,0.92)'); g.addColorStop(1, 'rgba(231,125,60,0)')
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, pr, 0, Math.PI * 2); ctx.fill()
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
