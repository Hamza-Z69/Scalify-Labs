import React, { useEffect, useRef, useState } from 'react'
import { useStore } from '../lib/store.jsx'
import { useReveal, useMagnetic } from '../lib/anim.js'
import { RotatingWord } from './bits.jsx'
import { gsap, ScrollTrigger, scrollTo, getLenis } from '../lib/smooth.js'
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
  const { t, lang } = useStore()
  const ref = useReveal({ y: 32, stagger: 0.1 })
  const stage = useRef(null)
  const tube = useRef(null)
  const card = useRef(null)
  const cap = useRef(null)
  const counter = useRef(null)
  const nextT = useRef(null)
  const ticks = useRef(null)
  const stRef = useRef(null)
  const jump = (i) => {
    const st = stRef.current; if (!st) return
    const to = st.start + (st.end - st.start) * (i / Math.max(1, items.length - 1))
    const l = getLenis(); l ? l.scrollTo(to, { duration: 1 }) : window.scrollTo({ top: to, behavior: 'smooth' })
  }
  const [ni, setNi] = useState(0)

  useEffect(() => {
    const id = setInterval(() => setNi((n) => (n + 1) % t.sectors.niches.length), 2200)
    return () => clearInterval(id)
  }, [t])

  // « L'index » : liste typographique géante. La ligne active est centrée, remplie par la
  // photo du secteur (texte-masque, teinte orange) ; les autres restent en contour.
  // Une carte image se dévoile en clip-path à droite. Épinglé + snap par secteur.
  const items = t.sectors.items
  useEffect(() => {
    const list = tube.current, pin = stage.current
    if (!list || !pin) return
    const rows = Array.from(list.querySelectorAll('.idx__row'))
    const imgs = Array.from(card.current?.querySelectorAll('.idx__img') || [])
    const n = rows.length
    if (!n) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const flat = reduce
    if (flat) return
    let last = -1
    const update = (p) => {
      const f = p * (n - 1)
      const rowH = rows[0].offsetHeight
      list.style.transform = `translate3d(0, ${(-f * rowH).toFixed(1)}px, 0)`
      rows.forEach((r, i) => {
        const d = Math.abs(i - f)
        r.style.setProperty('--d', Math.min(1, d).toFixed(3))
        r.style.opacity = (d > 3.2 ? 0 : 1 - Math.min(1, d / 3.2) * 0.75).toFixed(3)
        r.style.setProperty('--bgy', (50 + (i - f) * 18).toFixed(1) + '%')
      })
      const act = Math.max(0, Math.min(n - 1, Math.round(f)))
      if (act !== last) {
        last = act
        rows.forEach((r, i) => r.classList.toggle('is-on', i === act))
        imgs.forEach((im, i) => im.classList.toggle('is-on', i === act))
        if (cap.current) cap.current.textContent = items[act]?.desc || ''
        if (counter.current) counter.current.textContent = String(act + 1).padStart(2, '0')
        // Pastille de guidage : où on en est + secteur suivant
        if (ticks.current) Array.from(ticks.current.children).forEach((k, i) => { k.classList.toggle('is-on', i === act); k.classList.toggle('is-past', i < act) })
        if (nextT.current) {
          const en = lang === 'en'
          const nx = items[act + 1]
          nextT.current.innerHTML = nx
            ? `${en ? 'Sector' : 'Secteur'} ${act + 1}/${n} · ${en ? 'Next:' : 'Suivant :'} <em>${nx.name}</em>`
            : `${n}/${n} · <em>${en ? 'Not listed? Ask us' : 'Pas dans la liste ? Demandez-nous'}</em>`
          nextT.current.parentElement.classList.toggle('is-end', !nx)
        }
      }
    }
    const st = stRef.current = ScrollTrigger.create({
      trigger: pin, start: 'top top', end: '+=' + (n * 28) + '%', pin, pinSpacing: true,
      scrub: 0.5, anticipatePin: 1, invalidateOnRefresh: true,
      snap: { snapTo: 1 / (n - 1), duration: { min: 0.2, max: 0.45 }, ease: 'power2.inOut', delay: 0.04 },
      onUpdate: (self) => update(self.progress),
      onRefresh: (self) => update(self.progress),
    })
    update(0)
    return () => st.kill()
  }, [t, lang])

  const [tPre, tAccent] = t.sectors.title

  return (
    <section id="secteurs" className="section sec" ref={ref} data-own-guide>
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

          {/* Desktop : index typographique + carte image */}
          <div className="idx">
            <div className="idx__view">
              <div className="idx__list" ref={tube}>
                {items.map((it, i) => (
                  <div className="idx__row" key={i} style={{ '--img': `url(${SECTOR_IMG[i % SECTOR_IMG.length]})` }} onClick={() => jump(i)} data-cursor>
                    <span className="idx__n mono">{String(i + 1).padStart(2, '0')}</span>
                    <span className="idx__name" data-t={it.name}>{it.name}</span>
                  </div>
                ))}
              </div>
              <span className="idx__beam" aria-hidden />
            </div>
            <div className="idx__card" ref={card} aria-hidden>
              {items.map((it, i) => (
                <div className={`idx__img ${i === 0 ? 'is-on' : ''}`} key={i} style={{ backgroundImage: `url(${SECTOR_IMG[i % SECTOR_IMG.length]})` }} />
              ))}
              <span className="idx__duo" />
              <div className="idx__meta">
                <span className="idx__count mono"><b ref={counter}>01</b> / {String(items.length).padStart(2, '0')}</span>
                <span className="idx__desc" ref={cap}>{items[0].desc}</span>
              </div>
            </div>
          </div>

          {/* Guidage : 10 repères cliquables + secteur suivant + invitation à continuer */}
          <div className="idx__next" aria-live="polite">
            <span className="idx__ticks" ref={ticks}>
              {items.map((it, i) => <button key={i} type="button" className={i === 0 ? 'is-on' : ''} onClick={() => jump(i)} aria-label={it.name} />)}
            </span>
            <span className="idx__next-t mono" ref={nextT}>
              {lang === 'en' ? 'Sector' : 'Secteur'} 1/{items.length} · {lang === 'en' ? 'Next:' : 'Suivant :'} <em>{items[1]?.name}</em>
            </span>
            <span className="idx__chev" aria-hidden>↓</span>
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

    </section>
  )
}
