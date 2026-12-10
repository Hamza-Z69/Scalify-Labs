import React, { useEffect, useRef, useState } from 'react'
import { useStore } from '../lib/store.jsx'
import { gsap, ScrollTrigger, scrollTo } from '../lib/smooth.js'
import './Proof.css'

// 12 chiffres → 6 chapitres par objectif (paires dans l'ordre de content.js)
const CHAPTERS = {
  fr: ['Budget & portée', 'Notoriété', 'Communauté', 'Commerce local', 'Franchise', 'E-commerce'],
  en: ['Budget & reach', 'Awareness', 'Community', 'Local business', 'Franchise', 'E-commerce'],
}

/* Odomètre : chaque chiffre est une bande 0→9 qui roule jusqu'à sa valeur */
function Odometer({ value, run, delay = 0 }) {
  const [go, setGo] = useState(false)
  useEffect(() => {
    if (!run) { setGo(false); return }
    const id = requestAnimationFrame(() => requestAnimationFrame(() => setGo(true)))
    return () => cancelAnimationFrame(id)
  }, [run, value])
  let di = 0
  return (
    <span className="odo" aria-label={value}>
      {value.split('').map((c, i) => {
        if (!/\d/.test(c)) return <span key={i} className="odo__ch" aria-hidden>{c === ' ' || c === ' ' ? ' ' : c}</span>
        const d = +c, k = di++
        return (
          <span key={i} className="odo__col" aria-hidden>
            <span className="odo__strip" style={{ transform: `translateY(${go ? -d * 10 : 0}%)`, transitionDelay: `${delay + k * 70}ms` }}>
              {'0123456789'.split('').map((n) => <span key={n}>{n}</span>)}
            </span>
            <span className="odo__sizer">0</span>
          </span>
        )
      })}
    </span>
  )
}

export default function Proof() {
  const { t, lang } = useStore()
  const section = useRef(null)
  const bg = useRef(null)
  const rail = useRef(null)
  const items = t.proof.items
  const names = CHAPTERS[lang] || CHAPTERS.fr
  const chapters = names.map((n, i) => ({ name: n, a: items[i * 2], b: items[i * 2 + 1] })).filter((c) => c.a)
  const N = chapters.length
  const [act, setAct] = useState(0)
  const [flat, setFlat] = useState(false)
  const [seen, setSeen] = useState(() => new Set())

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const isFlat = window.matchMedia('(max-width: 900px)').matches || reduce
    setFlat(isFlat)
    if (isFlat) return
    const st = ScrollTrigger.create({
      trigger: section.current, start: 'top top', end: '+=' + N * 62 + '%', pin: true, scrub: true,
      anticipatePin: 1, invalidateOnRefresh: true,
      snap: { snapTo: 1 / (N - 1), duration: { min: 0.2, max: 0.5 }, ease: 'power2.inOut', delay: 0.05 },
      onUpdate: (self) => {
        const i = Math.min(N - 1, Math.round(self.progress * (N - 1)))
        setAct(i)
        if (rail.current) rail.current.style.transform = `scaleY(${self.progress})`
        if (bg.current) bg.current.style.transform = `translate3d(${-self.progress * 38}vw,0,0)`
      },
    })
    return () => st.kill()
  }, [N])

  // Mobile : chaque chapitre déclenche son odomètre à l'entrée
  useEffect(() => {
    if (!flat) return
    const els = section.current.querySelectorAll('.prf__m-chap')
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) setSeen((s) => new Set(s).add(+e.target.dataset.i))
    }), { threshold: 0.4 })
    els.forEach((e) => io.observe(e))
    return () => io.disconnect()
  }, [flat])

  const go = (e) => { e.preventDefault(); scrollTo('#contact') }
  const c = chapters[act]

  return (
    <section id="preuve" className={`prf section--cream ${flat ? 'is-flat' : ''}`} ref={section}>
      <div className="proof__bg" ref={bg} aria-hidden>
        <div className="proof__bg-inner">
          <div className="proof__bg-sym">×&nbsp;&nbsp;€&nbsp;&nbsp;%&nbsp;&nbsp;×&nbsp;&nbsp;€&nbsp;&nbsp;%&nbsp;&nbsp;×&nbsp;&nbsp;€&nbsp;&nbsp;%&nbsp;&nbsp;×&nbsp;&nbsp;€&nbsp;&nbsp;%</div>
          <div className="proof__bg-word">RENTABLE&nbsp;&nbsp;RENTABLE&nbsp;&nbsp;RENTABLE</div>
          <div className="proof__bg-sym alt">€&nbsp;&nbsp;%&nbsp;&nbsp;×&nbsp;&nbsp;€&nbsp;&nbsp;%&nbsp;&nbsp;×&nbsp;&nbsp;€&nbsp;&nbsp;%&nbsp;&nbsp;×&nbsp;&nbsp;€&nbsp;&nbsp;%&nbsp;&nbsp;×</div>
          <div className="proof__bg-word out">RENTABLE&nbsp;&nbsp;RENTABLE&nbsp;&nbsp;RENTABLE</div>
        </div>
      </div>

      {!flat && (
        <div className="prf__stage wrap">
          <header className="prf__head">
            <div className="kicker">{t.proof.kicker}</div>
            <h2 className="prf__title display">{lang === 'en' ? 'The numbers' : 'Les chiffres'} <em className="serif-italic accent">{lang === 'en' ? 'speak.' : 'parlent.'}</em></h2>
          </header>

          <nav className="prf__nav" aria-label={t.proof.kicker}>
            <span className="prf__nav-rail"><span ref={rail} /></span>
            {chapters.map((ch, i) => (
              <span key={i} className={`prf__nav-i ${i === act ? 'is-on' : i < act ? 'is-past' : ''}`}>
                <em className="mono">{String(i + 1).padStart(2, '0')}</em>{ch.name}
              </span>
            ))}
          </nav>

          <div className="prf__main" key={act}>
            <div className="prf__chap mono"><span className="prf__chap-dot" />{String(act + 1).padStart(2, '0')} / {String(N).padStart(2, '0')} — {c.name}</div>
            <div className="prf__big display"><Odometer value={c.a.big} run /></div>
            <p className="prf__label">{c.a.label}</p>
          </div>

          <aside className="prf__side" key={'s' + act}>
            <span className="prf__side-k mono">+</span>
            <div className="prf__small display"><Odometer value={c.b.big} run delay={260} /></div>
            <p className="prf__side-l">{c.b.label}</p>
          </aside>

          <footer className="prf__foot">
            <p className="prf__note mono">{t.proof.note}</p>
            <a href="#contact" onClick={go} className="prf__link" data-cursor>{lang === 'en' ? 'Your numbers are next' : 'Vos chiffres, les prochains'} →</a>
          </footer>
        </div>
      )}

      {flat && (
        <div className="wrap prf__m">
          <div className="kicker">{t.proof.kicker}</div>
          <h2 className="prf__title display">{lang === 'en' ? 'The numbers' : 'Les chiffres'} <em className="serif-italic accent">{lang === 'en' ? 'speak.' : 'parlent.'}</em></h2>
          {chapters.map((ch, i) => (
            <div className="prf__m-chap" data-i={i} key={i}>
              <div className="prf__chap mono"><span className="prf__chap-dot" />{String(i + 1).padStart(2, '0')} — {ch.name}</div>
              <div className="prf__m-row">
                <div><div className="prf__big display"><Odometer value={ch.a.big} run={seen.has(i)} /></div><p className="prf__label">{ch.a.label}</p></div>
                <div><div className="prf__small display"><Odometer value={ch.b.big} run={seen.has(i)} delay={200} /></div><p className="prf__side-l">{ch.b.label}</p></div>
              </div>
            </div>
          ))}
          <p className="prf__note mono">{t.proof.note}</p>
        </div>
      )}
    </section>
  )
}
