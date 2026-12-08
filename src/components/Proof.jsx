import React, { useEffect, useRef, useState } from 'react'
import { useStore } from '../lib/store.jsx'
import { gsap, ScrollTrigger, scrollTo } from '../lib/smooth.js'
import './Proof.css'

const META = [
  { m: 'BUDGET', tag: 'Meta + Google · 12 mois', hi: false },
  { m: 'REACH', tag: 'personnes touchées', hi: false },
  { m: 'VUES', tag: 'vidéo · 15 s et +', hi: true },
  { m: 'CPM', tag: 'campagne notoriété', hi: false },
  { m: 'ABONNÉS', tag: 'Instagram gagnés', hi: false },
  { m: 'COÛT / ABONNÉ', tag: 'commerces locaux', hi: false },
  { m: 'CONTACTS', tag: 'commerces locaux', hi: true },
  { m: 'COÛT / LEAD', tag: 'commerce local', hi: false },
  { m: 'CANDIDATURES', tag: 'franchisés générées', hi: true },
  { m: 'CPA', tag: 'par candidature', hi: false },
  { m: 'CA', tag: 'e-commerce généré', hi: false },
  { m: 'ROAS', tag: 'e-commerce', hi: true },
]

// Chiffre qui « scramble » à toute vitesse puis se verrouille
function Scramble({ value, run }) {
  const ref = useRef(null)
  useEffect(() => {
    const el = ref.current; if (!el) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const chars = value.split('')
    const digitPos = chars.map((c, i) => (/\d/.test(c) ? i : -1)).filter(i => i >= 0)
    // Valeur réelle comme base : présente dans le HTML (SEO / pré-rendu / sans-JS),
    // l'animation de scramble part de cette valeur au scroll.
    if (!run) { el.textContent = value; return }
    if (reduce || !digitPos.length) { el.textContent = value; return }
    const STEP = 42, DUR = 850
    let elapsed = 0
    const iv = setInterval(() => {
      elapsed += STEP
      const p = Math.min(1, elapsed / DUR)
      const locked = Math.floor(p * digitPos.length)
      el.textContent = chars.map((c, i) => {
        if (!/\d/.test(c)) return c
        const rank = digitPos.indexOf(i)
        if (rank < locked || p >= 1) return value[i]
        return String(Math.floor(Math.random() * 10))
      }).join('')
      if (p >= 1) { clearInterval(iv); el.textContent = value }
    }, STEP)
    return () => clearInterval(iv)
  }, [run, value])
  return <span ref={ref}>{value}</span>
}

function NumberPanel({ m, meta, i, total }) {
  const ref = useRef(null)
  const [run, setRun] = useState(false)
  useEffect(() => {
    const el = ref.current; if (!el) return
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setRun(true); io.disconnect() } }, { threshold: 0.6 })
    io.observe(el)
    return () => io.disconnect()
  }, [])
  return (
    <div className={`proof__panel ${meta.hi ? 'is-hi' : ''}`} ref={ref}>
      <span className="proof__ghost" aria-hidden>{String(i + 1).padStart(2, '0')}</span>
      <span className="proof__idx mono">{String(i + 1).padStart(2, '0')} — {String(total).padStart(2, '0')}</span>
      <div className="proof__num display"><Scramble value={m.big} run={run} /></div>
      <p className="proof__label">{m.label}</p>
      <div className="proof__metaline mono"><span className="proof__dot" />{meta.m} · {meta.tag}</div>
    </div>
  )
}

export default function Proof() {
  const { t } = useStore()
  const section = useRef(null)
  const track = useRef(null)
  const bg = useRef(null)
  const rail = useRef(null)
  const cursor = useRef(null)
  const items = t.proof.items

  useEffect(() => {
    const mm = gsap.matchMedia()
    mm.add('all', () => {
      const el = track.current
      const dist = () => Math.max(0, el.scrollWidth - window.innerWidth)
      const tw = gsap.to(el, {
        x: () => -dist(), ease: 'none',
        scrollTrigger: {
          trigger: section.current, start: 'top top', end: () => '+=' + dist(),
          pin: true, scrub: 1, anticipatePin: 1, invalidateOnRefresh: true,
          onUpdate: (self) => {
            if (rail.current) rail.current.style.transform = `scaleX(${self.progress})`
            if (cursor.current) cursor.current.style.left = (self.progress * 100).toFixed(2) + '%'
          },
        },
      })
      const bgTw = gsap.to(bg.current, {
        x: () => -dist() * 0.4, ease: 'none',
        scrollTrigger: { trigger: section.current, start: 'top top', end: () => '+=' + dist(), scrub: 1, invalidateOnRefresh: true },
      })
      const rid = setTimeout(() => ScrollTrigger.refresh(), 600)
      return () => { tw.scrollTrigger?.kill(); tw.kill(); bgTw.scrollTrigger?.kill(); bgTw.kill(); clearTimeout(rid) }
    })
    return () => mm.revert()
  }, [])

  // Animation « de fou » : profondeur 3D de la succession — chaque chiffre grossit et
  // se redresse au centre, recule/tilte/s'estompe sur les bords (incite à continuer).
  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const sec = section.current
    if (reduce || !sec) return
    let raf = null, onScreen = false
    const io = new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; if (onScreen && !raf) raf = requestAnimationFrame(loop) }, { threshold: 0 })
    io.observe(sec)
    const loop = () => {
      if (!onScreen) { raf = null; return }
      const vw = window.innerWidth
      sec.querySelectorAll('.proof__panel').forEach((panel) => {
        const r = panel.getBoundingClientRect()
        const d = (r.left + r.width / 2 - vw / 2) / vw
        const ad = Math.min(1, Math.abs(d))
        const sc = 1 - ad * 0.26
        const op = 1 - ad * 0.58
        const ry = Math.max(-16, Math.min(16, -d * 24))
        panel.style.transform = `perspective(1500px) rotateY(${ry.toFixed(2)}deg) scale(${sc.toFixed(3)})`
        panel.style.opacity = op.toFixed(3)
      })
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => { io.disconnect(); if (raf) cancelAnimationFrame(raf) }
  }, [])

  return (
    <section id="preuve" className="proof proof--h section--cream" ref={section}>
      <div className="proof__bg" ref={bg} aria-hidden>
        <div className="proof__bg-inner">
          <div className="proof__bg-sym">×&nbsp;&nbsp;€&nbsp;&nbsp;%&nbsp;&nbsp;×&nbsp;&nbsp;€&nbsp;&nbsp;%&nbsp;&nbsp;×&nbsp;&nbsp;€&nbsp;&nbsp;%&nbsp;&nbsp;×&nbsp;&nbsp;€&nbsp;&nbsp;%</div>
          <div className="proof__bg-word">RENTABLE&nbsp;&nbsp;RENTABLE&nbsp;&nbsp;RENTABLE</div>
          <div className="proof__bg-sym alt">€&nbsp;&nbsp;%&nbsp;&nbsp;×&nbsp;&nbsp;€&nbsp;&nbsp;%&nbsp;&nbsp;×&nbsp;&nbsp;€&nbsp;&nbsp;%&nbsp;&nbsp;×&nbsp;&nbsp;€&nbsp;&nbsp;%&nbsp;&nbsp;×</div>
          <div className="proof__bg-word out">RENTABLE&nbsp;&nbsp;RENTABLE&nbsp;&nbsp;RENTABLE</div>
        </div>
      </div>

      <div className="proof__viewport">
        <div className="proof__track" ref={track}>
          <div className="proof__intro">
            <div className="kicker">{t.proof.kicker}</div>
            <h2 className="proof__title display">Les chiffres<br /><em className="serif-italic accent">parlent.</em></h2>
            <p className="proof__introsub">Pas de promesses — des résultats mesurés, vérifiables, sur comptes réels.</p>
            {t.proof.note && <p className="proof__note mono">{t.proof.note}</p>}
          </div>

          {items.map((m, i) => (
            <NumberPanel key={i} m={m} meta={META[i] || META[0]} i={i} total={items.length} />
          ))}

          <div className="proof__outro">
            <p className="display">Vos chiffres,<br /><em className="serif-italic accent">les prochains.</em></p>
            <a href="#contact" onClick={(e) => { e.preventDefault(); scrollTo('#contact') }} className="btn btn--primary" data-cursor>
              {t.nav.cta} <span className="btn__arrow">→</span>
            </a>
          </div>
        </div>
      </div>

      <div className="proof__railwrap" aria-hidden><span className="proof__rail" ref={rail} /><span className="proof__cursor" ref={cursor} /></div>
    </section>
  )
}
