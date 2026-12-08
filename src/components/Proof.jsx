import React, { useEffect, useRef, useState } from 'react'
import { useStore } from '../lib/store.jsx'
import { scrollTo } from '../lib/smooth.js'
import './Proof.css'

// Chiffres mis en avant (accent) — e-commerce perf + acquisition
const HI = new Set([1, 4])

// Chiffre qui « scramble » à toute vitesse puis se verrouille
function Scramble({ value, run }) {
  const ref = useRef(null)
  useEffect(() => {
    const el = ref.current; if (!el) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const chars = value.split('')
    const digitPos = chars.map((c, i) => (/\d/.test(c) ? i : -1)).filter(i => i >= 0)
    // Valeur réelle comme base : présente dans le HTML (SEO / pré-rendu / sans-JS).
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

function StatCell({ m, hi }) {
  const ref = useRef(null)
  const [run, setRun] = useState(false)
  useEffect(() => {
    const el = ref.current; if (!el) return
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setRun(true); io.disconnect() } }, { threshold: 0.4 })
    io.observe(el)
    return () => io.disconnect()
  }, [])
  return (
    <div className={`proof__cell ${hi ? 'is-hi' : ''}`} ref={ref}>
      <div className="proof__num display"><Scramble value={m.big} run={run} /></div>
      <p className="proof__label">{m.label}</p>
    </div>
  )
}

export default function Proof() {
  const { t } = useStore()
  const items = t.proof.items

  return (
    <section id="preuve" className="proof section--cream">
      <div className="proof__bg" aria-hidden>
        <div className="proof__bg-inner">
          <div className="proof__bg-sym">×&nbsp;&nbsp;€&nbsp;&nbsp;%&nbsp;&nbsp;×&nbsp;&nbsp;€&nbsp;&nbsp;%&nbsp;&nbsp;×&nbsp;&nbsp;€&nbsp;&nbsp;%&nbsp;&nbsp;×&nbsp;&nbsp;€&nbsp;&nbsp;%</div>
          <div className="proof__bg-word">RENTABLE&nbsp;&nbsp;RENTABLE&nbsp;&nbsp;RENTABLE</div>
          <div className="proof__bg-word out">RENTABLE&nbsp;&nbsp;RENTABLE</div>
        </div>
      </div>

      <div className="proof__wrap wrap">
        <div className="proof__head">
          <div className="kicker">{t.proof.kicker}</div>
          <h2 className="proof__title display">Les chiffres<br /><em className="serif-italic accent">parlent.</em></h2>
          <p className="proof__introsub">Pas de promesses — des résultats mesurés, vérifiables, sur comptes réels.</p>
        </div>

        <div className="proof__grid">
          {items.map((m, i) => <StatCell key={i} m={m} hi={HI.has(i)} />)}
        </div>

        {t.proof.note && <p className="proof__note mono">{t.proof.note}</p>}

        <div className="proof__outro">
          <p className="display">Vos chiffres,<br /><em className="serif-italic accent">les prochains.</em></p>
          <a href="#contact" onClick={(e) => { e.preventDefault(); scrollTo('#contact') }} className="btn btn--primary" data-cursor>
            {t.nav.cta} <span className="btn__arrow">→</span>
          </a>
        </div>
      </div>
    </section>
  )
}
