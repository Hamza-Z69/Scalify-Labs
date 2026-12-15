import React, { useEffect, useRef, useState } from 'react'
import { useStore } from '../lib/store.jsx'
import { useMagnetic } from '../lib/anim.js'
import { gsap, ScrollTrigger, scrollTo } from '../lib/smooth.js'
import './Franchise.css'

// Carte de France simplifiée (projection équirectangulaire, viewBox 0–100)
const FR_PATH = 'M50.7 3.5 L55.0 6.2 L59.2 9.0 L63.3 14.0 L67.4 12.5 L71.6 18.0 L76.4 19.3 L82.6 22.5 L90.8 24.2 L88.1 29.0 L86.3 38.0 L82.6 39.5 L78.4 44.5 L76.4 50.0 L76.4 52.5 L81.5 55.5 L83.2 61.5 L80.2 65.0 L82.6 72.0 L86.0 76.0 L82.6 78.5 L79.8 82.5 L75.0 83.0 L71.2 81.0 L67.4 80.0 L62.6 79.0 L57.8 82.0 L55.4 86.0 L56.1 89.5 L51.6 90.5 L46.1 89.0 L39.2 86.0 L32.3 86.0 L27.5 84.0 L22.2 80.3 L24.1 78.0 L25.8 68.0 L26.8 59.0 L26.1 52.0 L20.6 46.0 L19.3 41.0 L13.8 39.0 L5.5 36.0 L2.1 34.0 L1.7 30.0 L4.8 27.5 L13.8 26.0 L20.6 27.5 L24.1 27.5 L23.4 22.0 L21.7 17.5 L25.8 17.0 L26.8 20.5 L35.1 20.0 L35.8 17.0 L42.7 14.0 L45.4 12.0 L45.3 6.5 L47.1 4.5 Z'
const CO_PATH = 'M99.1 84.0 L100.1 93.0 L97.7 100.3 L93.6 95.0 L94.3 88.0 L98.4 86.5 Z'
const HQ = [50.6, 25.4]
const CITIES = [[55.5,7.7],[42.0,19.6],[22.8,32.9],[3.5,30.1],[23.7,41.8],[39.1,40.1],[47.5,35.0],[26.5,52.4],[30.4,65.6],[44.3,78.0],[54.4,87.0],[61.1,77.9],[64.4,75.6],[67.5,74.5],[71.3,81.0],[84.3,77.0],[73.8,62.1],[67.7,56.4],[55.7,56.2],[43.1,55.7],[69.1,40.8],[87.7,28.2],[76.9,22.8],[62.1,21.4],[31.9,22.2],[50.2,15.1],[50.9,43.2]]
// Courbe douce de chaque ville vers le siège
const arc = ([x, y]) => {
  const mx = (x + HQ[0]) / 2, my = (y + HQ[1]) / 2
  const dx = HQ[0] - x, dy = HQ[1] - y
  const k = 0.18
  return `M${x} ${y} Q${(mx - dy * k).toFixed(1)} ${(my + dx * k).toFixed(1)} ${HQ[0]} ${HQ[1]}`
}

const fmt = (n, lang) => Math.round(n).toLocaleString(lang === 'en' ? 'en-US' : 'fr-FR').replace(/ /g, ' ')

export default function Franchise() {
  const { t, lang } = useStore()
  const f = t.franchise
  const root = useRef(null)
  const pin = useRef(null)
  const svg = useRef(null)
  const cta = useMagnetic(0.3)
  const statEls = useRef([])
  const engEls = useRef([])
  const phaseEl = useRef(null)
  const phaseK = useRef(null)
  const phaseT = useRef(null)
  const hqProg = useRef(null)
  const [budget, setBudget] = useState(1000)
  const COST = 24
  const perMonth = Math.round(budget / COST)
  const planCta = (e) => {
    e.preventDefault()
    // Le champ « Contexte » reste entièrement libre : on ouvre simplement le formulaire
    window.dispatchEvent(new CustomEvent('scalify:prefill', { detail: {} }))
    try { window.dataLayer = window.dataLayer || []; window.dataLayer.push({ event: 'franchise_simulator', budget, estimate: perMonth }) } catch (_) {}
    scrollTo('#contact')
  }

  useEffect(() => {
    const el = root.current, s = svg.current
    if (!el || !s) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const flat = reduce
    const outline = s.querySelectorAll('.frx__land')
    const dots = s.querySelectorAll('.frx__pt')
    const lines = s.querySelectorAll('.frx__ln')
    const travelers = Array.from(s.querySelectorAll('.frx__tr'))
    const hq = s.querySelector('.frx__hq')
    const setStats = (p) => f.stats.forEach((st, i) => {
      const n = statEls.current[i]; if (n) n.textContent = st.pre + fmt(st.v * p, lang) + st.suf
    })

    if (flat) {
      el.classList.add('is-flat', 'is-live', 'is-p2')
      setStats(1)
      return
    }

    // Longueurs pour le tracé
    outline.forEach((o) => { const L = o.getTotalLength(); o.style.strokeDasharray = L; o.style.strokeDashoffset = L })
    const lens = Array.from(lines).map((l) => { const L = l.getTotalLength(); l.style.strokeDasharray = L; l.style.strokeDashoffset = L; return L })
    gsap.set(dots, { scale: 0, transformOrigin: 'center', transformBox: 'fill-box' })
    gsap.set(hq, { scale: 0, transformOrigin: 'center', transformBox: 'fill-box' })
    setStats(0)

    const state = { p2: 0 }
    const tl = gsap.timeline({ defaults: { ease: 'none' } })
    tl.to(outline, { strokeDashoffset: 0, duration: 0.18 }, 0)
      .to(s.querySelector('.frx__fill'), { opacity: 1, duration: 0.1 }, 0.12)
      .to(hq, { scale: 1, duration: 0.05, ease: 'back.out(3)' }, 0.16)
      .to(dots, { scale: 1, duration: 0.04, stagger: 0.009, ease: 'back.out(3)' }, 0.2)
      .to(lines, { strokeDashoffset: 0, duration: 0.08, stagger: 0.008 }, 0.5)
      .to(state, { p2: 1, duration: 0.3 }, 0.52)
      .to({}, { duration: 0.12 })

    const st = ScrollTrigger.create({
      trigger: pin.current, start: 'top top', end: '+=220%', pin: pin.current, scrub: 0.6,
      anticipatePin: 1, invalidateOnRefresh: true, animation: tl,
      onUpdate: (self) => {
        const p = self.progress
        const ph = p < 0.48 ? 0 : 1
        engEls.current.forEach((e, i) => e && e.classList.toggle('is-active', i === ph))
        el.classList.toggle('is-p2', ph === 1)
        // Légende de phase sur la carte + anneau de progression autour du siège
        if (phaseEl.current && phaseEl.current.dataset.ph !== String(ph)) {
          phaseEl.current.dataset.ph = String(ph)
          phaseK.current.textContent = `Phase ${ph + 1}/2`
          phaseT.current.textContent = f.phases[ph]
          phaseEl.current.classList.remove('is-swap'); void phaseEl.current.offsetWidth; phaseEl.current.classList.add('is-swap')
        }
        if (hqProg.current) hqProg.current.style.strokeDashoffset = String((1 - Math.min(1, Math.max(0, (p - 0.2) / 0.7))) * 100)
        const sp = Math.min(1, Math.max(0, (p - 0.2) / 0.6))
        setStats(sp)
      },
    })

    // Pulsations + voyageurs (candidats) : actifs seulement à l'écran
    let raf = 0, on = false
    const io = new IntersectionObserver(([e]) => {
      on = e.isIntersecting
      el.classList.toggle('is-live', on)
      if (on && !raf) loop()
    })
    io.observe(el)
    const t0 = performance.now()
    const loop = () => {
      if (!on) { raf = 0; return }
      const time = (performance.now() - t0) / 1000
      travelers.forEach((tr, i) => {
        const l = lines[i]; if (!l) return
        const u = ((time * 0.22 + i * 0.137) % 1)
        const pt = l.getPointAtLength(u * lens[i])
        tr.setAttribute('cx', pt.x); tr.setAttribute('cy', pt.y)
        tr.style.opacity = (state.p2 * Math.sin(u * Math.PI)).toFixed(2)
      })
      raf = requestAnimationFrame(loop)
    }
    return () => { st.kill(); tl.kill(); io.disconnect(); cancelAnimationFrame(raf) }
  }, [t, lang])

  const [tPre, tAccent] = f.title
  const go = (e) => { e.preventDefault(); scrollTo('#contact') }

  return (
    <section id="franchise" className="frx" ref={root}>
      <div className="frx__pin" ref={pin}>
        <span className="frx__glow" aria-hidden />
        <div className="wrap frx__grid">
          <div className="frx__l">
            <div className="frx__tag"><span className="frx__pulse" />{f.tag}</div>
            <h2 className="frx__title display">{tPre}<br /><em className="serif-italic accent">{tAccent}</em></h2>
            <p className="frx__desc">{f.desc}</p>

            <div className="frx__engines">
              {f.engines.map((e, i) => (
                <div key={i} className={`frx__eng ${i === 0 ? 'is-active' : ''}`} ref={(n) => (engEls.current[i] = n)}>
                  <span className="frx__eng-k mono">{e.label}</span>
                  <span className="frx__eng-n">{e.name}</span>
                  <span className="frx__eng-d">{e.desc}</span>
                  <span className="frx__eng-bar" aria-hidden />
                </div>
              ))}
            </div>

            <div className="frx__stats">
              {f.stats.map((s, i) => (
                <div className="frx__stat" key={i}>
                  <span className="frx__stat-v display" ref={(n) => (statEls.current[i] = n)}>{s.pre}{fmt(s.v, lang)}{s.suf}</span>
                  <span className="frx__stat-l">{s.l}</span>
                </div>
              ))}
            </div>

            <a ref={cta} href="#contact" onClick={go} className="btn btn--primary frx__cta" data-cursor>
              {f.cta} <span className="btn__arrow">→</span>
            </a>
          </div>

          <div className="frx__r">
            <div className="frx__hud frx__hud--tl mono"><span className="frx__dot" />{f.hud.cover}</div>
            <div className="frx__phase" ref={phaseEl} data-ph="0" aria-live="polite">
              <span className="frx__phase-k mono" ref={phaseK}>Phase 1/2</span>
              <span className="frx__phase-t display" ref={phaseT}>{f.phases[0]}</span>
            </div>
            <div className="frx__hud frx__hud--br mono">
              <span className="frx__hud-a">{f.hud.local}</span>
              <span className="frx__hud-b">{f.hud.recruit}</span>
            </div>
            <svg className="frx__map" viewBox="-4 -2 110 106" ref={svg} role="img" aria-label={f.hud.cover}>
              <defs>
                <radialGradient id="frxHq"><stop offset="0" stopColor="var(--accent)" stopOpacity=".55" /><stop offset="1" stopColor="var(--accent)" stopOpacity="0" /></radialGradient>
                <pattern id="frxGrid" width="2.4" height="2.4" patternUnits="userSpaceOnUse"><circle cx="1.2" cy="1.2" r=".22" fill="var(--fg)" opacity=".18" /></pattern>
                <clipPath id="frxClip"><path d={FR_PATH} /><path d={CO_PATH} /></clipPath>
              </defs>
              <g className="frx__fill"><rect x="-4" y="-2" width="110" height="106" fill="url(#frxGrid)" clipPath="url(#frxClip)" /></g>
              <path className="frx__land" d={FR_PATH} />
              <path className="frx__land" d={CO_PATH} />
              <g>{CITIES.map((c, i) => <path key={i} className="frx__ln" d={arc(c)} />)}</g>
              <g>
                {CITIES.map(([x, y], i) => (
                  <g key={i} className="frx__pt" style={{ '--d': `${(i % 9) * 0.35}s` }}>
                    <circle className="frx__ring" cx={x} cy={y} r="1" />
                    <circle className="frx__core" cx={x} cy={y} r=".9" />
                  </g>
                ))}
              </g>
              <g>{CITIES.map((_, i) => <circle key={i} className="frx__tr" r=".55" cx={HQ[0]} cy={HQ[1]} />)}</g>
              <g className="frx__hq">
                <circle cx={HQ[0]} cy={HQ[1]} r="7" fill="url(#frxHq)" />
                <circle className="frx__hq-ring" cx={HQ[0]} cy={HQ[1]} r="2.2" />
                <circle className="frx__hq-track" cx={HQ[0]} cy={HQ[1]} r="4.4" />
                <circle className="frx__hq-prog" ref={hqProg} cx={HQ[0]} cy={HQ[1]} r="4.4" pathLength="100" transform={`rotate(-90 ${HQ[0]} ${HQ[1]})`} />
                <circle cx={HQ[0]} cy={HQ[1]} r="1.5" fill="var(--accent)" />
                <text x={HQ[0] + 3.2} y={HQ[1] - 2.4} className="frx__hq-l">{f.hud.hq}</text>
              </g>
            </svg>
          </div>
        </div>
      </div>

      {/* Simulateur réseau : budget → estimation de candidatures, sur notre coût moyen réel */}
      <div className="wrap frs">
        <div className="frs__l">
          <div className="kicker">{f.sim.kicker}</div>
          <h3 className="frs__title display">{f.sim.title[0]} <em className="serif-italic accent">{f.sim.title[1]}</em></h3>
          <label className="frs__lab mono" htmlFor="frs-budget">{f.sim.budget}</label>
          <div className="frs__budget display">{fmt(budget, lang)} €<span className="mono">/{lang === 'en' ? 'mo' : 'mois'}</span></div>
          <input id="frs-budget" className="frs__range" type="range" min="500" max="10000" step="250" value={budget}
            onChange={(e) => setBudget(+e.target.value)} style={{ '--v': ((budget - 500) / 9500) * 100 + '%' }} />
          <div className="frs__scale mono"><span>500 €</span><span>10 000 €</span></div>
        </div>
        <div className="frs__r">
          <div className="frs__out">
            <span className="frs__big display">≈ {fmt(perMonth, lang)}</span>
            <span className="frs__unit">{f.sim.perMonth}</span>
          </div>
          <div className="frs__year mono">≈ {fmt(perMonth * 12, lang)} {f.sim.perYear}</div>
          <div className="frs__dots" aria-hidden>{Array.from({ length: 40 }).map((_, i) => <i key={i} className={i < Math.min(40, Math.round(perMonth / 10)) ? 'is-on' : ''} />)}</div>
          <p className="frs__note">{f.sim.note}</p>
          <a href="#contact" onClick={planCta} className="btn btn--primary frs__cta" data-cursor>{f.sim.cta} <span className="btn__arrow">→</span></a>
        </div>
      </div>
    </section>
  )
}
