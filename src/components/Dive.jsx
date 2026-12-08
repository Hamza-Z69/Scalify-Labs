import React, { useEffect, useRef } from 'react'
import './Dive.css'

/**
 * Plongée hero — séquence sticky (~150vh) pilotée par le scroll.
 * Le point orange grossit en portail pendant que des traits radiaux filent
 * vers le spectateur (tunnel « vitesse lumière », canvas 2D).
 * Gardes : prefers-reduced-motion et mobile (<768px) → version statique.
 */
export default function Dive() {
  const sectionRef = useRef(null)
  const canvasRef = useRef(null)

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const mobile = window.matchMedia('(max-width: 767px)').matches
    const section = sectionRef.current
    const canvas = canvasRef.current
    if (!section || !canvas || reduce || mobile) return

    const ctx = canvas.getContext('2d')
    const dpr = Math.min(1.5, window.devicePixelRatio || 1)
    let w = 0, h = 0
    const resize = () => {
      w = canvas.clientWidth; h = canvas.clientHeight
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    window.addEventListener('resize', resize)

    // Traits radiaux (r = position normalisée 0→1 depuis le centre)
    const N = 190
    const streaks = Array.from({ length: N }, () => ({
      a: Math.random() * Math.PI * 2,
      r: Math.random(),
      len: 0.04 + Math.random() * 0.14,
      sp: 0.5 + Math.random() * 1.1,
    }))

    let raf = null
    let onScreen = false
    const io = new IntersectionObserver(([e]) => {
      onScreen = e.isIntersecting
      if (onScreen && !raf) raf = requestAnimationFrame(loop)
    }, { threshold: 0 })
    io.observe(section)

    const getProgress = () => {
      const rect = section.getBoundingClientRect()
      const total = rect.height - window.innerHeight
      return total > 0 ? Math.min(1, Math.max(0, -rect.top / total)) : 0
    }

    const loop = () => {
      if (!onScreen) { raf = null; return }
      const p = getProgress()
      const cx = w / 2, cy = h / 2
      const maxR = Math.hypot(w, h) / 2
      // léger fondu (trainée) plutôt qu'un clear net → sensation de vitesse
      ctx.fillStyle = 'rgba(14,10,6,0.28)'
      ctx.fillRect(0, 0, w, h)
      ctx.lineCap = 'round'
      const speed = 0.0016 + p * 0.03
      for (const s of streaks) {
        s.r += s.sp * speed
        if (s.r > 1.12) { s.r -= 1.12; s.a = Math.random() * Math.PI * 2 }
        const r0 = s.r * maxR
        const r1 = Math.min(maxR * 1.15, (s.r + s.len * (0.3 + p)) * maxR)
        const x0 = cx + Math.cos(s.a) * r0, y0 = cy + Math.sin(s.a) * r0
        const x1 = cx + Math.cos(s.a) * r1, y1 = cy + Math.sin(s.a) * r1
        const alpha = Math.min(0.85, 0.08 + s.r * 0.7) * (0.35 + p)
        // alternance orange / crème (charte)
        ctx.strokeStyle = (s.sp > 1.2)
          ? `rgba(243,237,226,${alpha * 0.7})`
          : `rgba(231,125,60,${alpha})`
        ctx.lineWidth = 1 + s.r * 2.4
        ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke()
      }
      // Point central → portail (grossit avec le scroll)
      const pr = 10 + p * p * maxR * 1.35
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, pr)
      g.addColorStop(0, 'rgba(255,190,130,1)')
      g.addColorStop(0.55, `rgba(231,125,60,${0.85})`)
      g.addColorStop(1, 'rgba(231,125,60,0)')
      ctx.fillStyle = g
      ctx.beginPath(); ctx.arc(cx, cy, pr, 0, Math.PI * 2); ctx.fill()
      raf = requestAnimationFrame(loop)
    }

    return () => {
      io.disconnect()
      window.removeEventListener('resize', resize)
      if (raf) cancelAnimationFrame(raf)
    }
  }, [])

  return (
    <section className="dive" ref={sectionRef} aria-hidden>
      <div className="dive__sticky">
        <canvas className="dive__canvas" ref={canvasRef} />
        <span className="dive__point" />
      </div>
    </section>
  )
}
