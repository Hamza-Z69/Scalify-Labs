import React, { useEffect, useRef, useState } from 'react'
import { useStore } from '../lib/store.jsx'
import { useReveal, useMagnetic } from '../lib/anim.js'
import { RotatingWord } from './bits.jsx'
import { gsap, ScrollTrigger, scrollTo } from '../lib/smooth.js'
import MeshCanvas from '../webgl/MeshCanvas.jsx'
import './Sectors.css'

// Photos HD par secteur (Unsplash, 1080×1350, libres) — visuels propres, sans texte incrusté.
const SECTOR_IMG = [
  '/sectors/retail.jpg',    // Commerces & boutiques
  '/sectors/resto.jpg',     // Restauration
  '/sectors/sante.jpg',     // Santé & praticiens
  '/sectors/conseil.jpg',   // Professions libérales
  '/sectors/beaute.jpg',    // Beauté & bien-être
  '/sectors/immo.jpg',      // Immobilier
  '/sectors/b2b.jpg',       // Services aux entreprises
  '/sectors/ecom.jpg',      // E-commerce & marques
  '/sectors/sport.jpg',     // Sport & fitness
  '/sectors/formation.jpg', // Éducation & formation
]

export default function Sectors() {
  const { t } = useStore()
  const ref = useReveal({ y: 32, stagger: 0.1 })
  const cta = useMagnetic(0.3)
  const stage = useRef(null)
  const tube = useRef(null)
  const card = useRef(null)
  const cap = useRef(null)
  const [ni, setNi] = useState(0)

  useEffect(() => {
    const id = setInterval(() => setNi((n) => (n + 1) % t.sectors.niches.length), 2200)
    return () => clearInterval(id)
  }, [t])

  // Tube typographique (noms de secteurs sur un petit cylindre CSS 3D) + UNE carte image
  // portrait qui se fond à chaque secteur. Épinglé, snap par secteur, header toujours visible.
  // Mobile / reduced-motion : liste verticale (bloc dédié .sec__list).
  const items = t.sectors.items
  useEffect(() => {
    const ring = tube.current, pin = stage.current
    if (!ring || !pin) return
    const lines = Array.from(ring.querySelectorAll('.sec__line'))
    const imgs = Array.from(card.current?.querySelectorAll('.sec__card-img') || [])
    const n = lines.length
    if (!n) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const flat = window.matchMedia('(max-width: 900px)').matches || reduce
    if (flat) return                                  // mobile : bloc liste à plat (CSS), pas de 3D
    const step = 360 / n
    const R = 150                                     // petit rayon : objet 3D discret, ~3 lignes visibles
    lines.forEach((l, i) => { l.style.transform = `rotateX(${i * step}deg) translateZ(${R}px)` })
    const span = (n - 1) * step
    let last = -1
    const update = (p) => {
      const rot = p * span
      ring.style.transform = `rotateX(${(-rot).toFixed(2)}deg)`
      lines.forEach((l, i) => {
        const ang = (((i * step - rot) % 360) + 540) % 360 - 180
        const aa = Math.abs(ang)
        l.style.opacity = aa > 42 ? '0' : (0.16 + Math.cos(ang * Math.PI / 180) * 0.84).toFixed(3)
        l.classList.toggle('is-front', aa < step / 2)
      })
      const act = Math.max(0, Math.min(n - 1, Math.round(rot / step)))
      if (act !== last) {
        last = act
        imgs.forEach((im, i) => im.classList.toggle('is-active', i === act))
        if (cap.current) cap.current.textContent = items[act]?.desc || ''
      }
    }
    const st = ScrollTrigger.create({
      trigger: pin, start: 'top top', end: '+=' + (n * 30) + '%', pin, pinSpacing: true,
      scrub: 0.6, anticipatePin: 1, invalidateOnRefresh: true,
      snap: { snapTo: 1 / (n - 1), duration: 0.3, ease: 'power2.inOut' },
      onUpdate: (self) => update(self.progress),
    })
    update(0.0001)
    return () => st.kill()
  }, [t])

  const [tPre, tAccent] = t.sectors.title

  return (
    <section id="secteurs" className="section sec" ref={ref}>
      <div className="sec__pin" ref={stage}>
        <MeshCanvas intensity={0.26} bgVar="--bg" lineVar="--accent" />
        <div className="sec__veil" />
        <div className="wrap sec__inner">
          <header className="sec__head">
            <div className="sec__head-l">
              <div className="kicker" data-reveal>{t.sectors.kicker}</div>
              <h2 className="sec__title display" data-reveal>
                {tPre} <em className="serif-italic accent">{tAccent}</em>
              </h2>
            </div>
            <div className="sec__head-r" data-reveal>
              <div className="sec__notlisted">
                <span className="sec__nl-k">{t.sectors.notListed}</span>
                <span className="sec__nl-t">
                  {t.sectors.notListedPre}
                  <RotatingWord words={t.sectors.niches} index={ni} className="accent serif-italic" />
                  {t.sectors.notListedPost}
                </span>
                <a href="#contact" onClick={(e) => { e.preventDefault(); scrollTo('#contact') }} className="sec__ask" data-cursor>{t.sectors.ask} →</a>
              </div>
            </div>
          </header>

          {/* Desktop : tube typographique + carte image fondue */}
          <div className="sec__stage">
            <div className="sec__tubewrap">
              <div className="sec__tube" ref={tube}>
                {items.map((it, i) => (
                  <div className="sec__line" key={i}>
                    <span className="sec__line-idx mono">{String(i + 1).padStart(2, '0')}</span>
                    <span className="sec__line-name display">{it.name}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="sec__card" ref={card} aria-hidden>
              {items.map((it, i) => (
                <div className={`sec__card-img ${i === 0 ? 'is-active' : ''}`} data-i={i} key={i} style={{ backgroundImage: `url(${SECTOR_IMG[i % SECTOR_IMG.length]})` }} />
              ))}
              <span className="sec__card-duo" />
              <span className="sec__card-grad" />
              <div className="sec__card-cap"><span className="sec__card-desc" ref={cap}>{items[0].desc}</span></div>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile : liste verticale nom + image (pas de 3D) */}
      <div className="wrap sec__list">
        {items.map((it, i) => (
          <article className="sec__li" key={i}>
            <div className="sec__li-img" style={{ backgroundImage: `url(${SECTOR_IMG[i % SECTOR_IMG.length]})` }} />
            <div className="sec__li-txt">
              <span className="sec__li-idx mono">{String(i + 1).padStart(2, '0')}</span>
              <span className="sec__li-name display">{it.name}</span>
              <span className="sec__li-desc">{it.desc}</span>
            </div>
          </article>
        ))}
      </div>

      {/* Bande Franchise */}
      <div className="wrap">
        <div className="fr__band" data-reveal>
          <span className="fr__netbg" aria-hidden />
          <div className="fr__band-l">
            <div className="fr__tag"><span className="fr__pulse" />{t.franchise.tag}</div>
            <h3 className="fr__title display">{t.franchise.title}</h3>
            <p className="fr__desc">{t.franchise.desc}</p>
            <a ref={cta} href="#contact" onClick={(e) => { e.preventDefault(); scrollTo('#contact') }} className="btn btn--primary fr__cta" data-cursor>
              {t.franchise.cta} <span className="btn__arrow">→</span>
            </a>
          </div>
          <div className="fr__engines">
            {t.franchise.engines.map((e, i) => (
              <article className="fr__engine" key={i}>
                <div className="fr__engine-top">
                  <span className="fr__engine-num display">0{i + 1}</span>
                  <span className="fr__engine-label">{e.label}</span>
                </div>
                <div className="fr__engine-name display">{e.name}</div>
                <p className="fr__engine-desc">{e.desc}</p>
                <div className="fr__engine-metric">{e.metric}</div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
