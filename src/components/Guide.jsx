import React, { useEffect, useRef, useState } from 'react'
import { useStore } from '../lib/store.jsx'
import { ScrollTrigger, scrollTo, getLenis } from '../lib/smooth.js'
import './Guide.css'

/**
 * Guidage de visite (pour les visiteurs peu habitués au scroll « cinéma ») :
 *  1. Indice de scroll dans le hero (disparaît au 1er scroll, pulse après 4 s d'inactivité)
 *  2. Aide dans les sections épinglées : après 3 s d'arrêt en plein milieu → « Continuez ↓ · Passer → »
 *  3. Sommaire cliquable (rail à droite) : où je suis, ce qu'il reste, saut direct
 *  4. Mobile : bouton « Audit gratuit » fixe après le hero
 *  7. Mesure : événements dataLayer (section_view, guide_skip, guide_rail_click)
 */
const SECTIONS = {
  fr: [['top', 'Accueil'], ['preuve', 'Résultats'], ['clients', 'Clients'], ['services', 'Services'], ['studio', 'Sur-mesure'], ['methode', 'Méthode'], ['secteurs', 'Pour qui'], ['franchise', 'Franchise'], ['contact', 'Contact']],
  en: [['top', 'Home'], ['preuve', 'Results'], ['clients', 'Clients'], ['services', 'Services'], ['studio', 'Custom'], ['methode', 'Method'], ['secteurs', 'Who for'], ['franchise', 'Franchise'], ['contact', 'Contact']],
}
const TXT = {
  fr: { cueD: 'Scrollez pour plonger', cueM: 'Glissez vers le haut', cont: 'Continuez', skip: 'Passer', cta: 'Audit gratuit · 45 min' },
  en: { cueD: 'Scroll to dive in', cueM: 'Swipe up', cont: 'Keep scrolling', skip: 'Skip', cta: 'Free audit · 45 min' },
}
const push = (o) => { try { window.dataLayer = window.dataLayer || []; window.dataLayer.push(o) } catch (_) {} }

export default function Guide() {
  const { lang } = useStore()
  const S = SECTIONS[lang] || SECTIONS.fr
  const T = TXT[lang] || TXT.fr
  const [cue, setCue] = useState(true)          // indice hero visible
  const [cuePulse, setCuePulse] = useState(false)
  const [stuck, setStuck] = useState(null)      // { st, p } section épinglée où l'on s'est arrêté
  const [act, setAct] = useState(0)
  const [showCta, setShowCta] = useState(false)
  const seen = useRef(new Set())
  const stuckRef = useRef(null); stuckRef.current = stuck
  const mobile = typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches

  useEffect(() => {
    let idle = null, cueIdle = null, raf = null
    const hasScrolled = { v: false }
    cueIdle = setTimeout(() => { if (!hasScrolled.v) setCuePulse(true) }, 4000)

    const activePin = () => {
      const all = ScrollTrigger.getAll().filter((s) => s.pin && s.isActive && !(s.trigger && s.trigger.closest && s.trigger.closest('[data-own-guide]')))
      if (!all.length) return null
      const st = all[all.length - 1]
      return st.progress > 0.03 && st.progress < 0.96 ? st : null
    }
    const tick = () => {
      raf = null
      const y = window.scrollY, vh = window.innerHeight
      if (y > 40 && !hasScrolled.v) { hasScrolled.v = true; setCue(false); setCuePulse(false) }
      // Section courante (dernier titre passé au-dessus du milieu de l'écran)
      let a = 0
      S.forEach(([id], i) => { const el = document.getElementById(id); if (el && el.getBoundingClientRect().top < vh * 0.5) a = i })
      setAct(a)
      const id = S[a][0]
      if (!seen.current.has(id)) { seen.current.add(id); push({ event: 'section_view', section_id: id, section_index: a + 1 }) }
      // Bouton audit mobile : après le hero, masqué au contact
      const contact = document.getElementById('contact')
      const nearEnd = contact && contact.getBoundingClientRect().top < vh * 0.9
      // …et masqué quand un autre bouton « devis / audit » de la page est déjà en bas de l'écran
      const other = [...document.querySelectorAll('main a[href="#contact"], section a[href="#contact"]')]
        .some((a) => { if (a.classList.contains('gd-cta')) return false; const r = a.getBoundingClientRect(); return r.height > 0 && r.top < vh && r.bottom > vh * 0.68 })
      // Mobile : dans une section qui a sa propre pastille de guidage, le bouton s'efface
      const ownGuide = window.innerWidth < 768 && [...document.querySelectorAll('[data-own-guide]')]
        .some((el) => { const r = el.getBoundingClientRect(); return r.top <= 2 && r.bottom >= vh - 2 })
      setShowCta(y > vh * 1.2 && !nearEnd && !other && !ownGuide)
      // Aide « bloqué » : relancée à chaque arrêt de 3 s dans une section épinglée
      if (stuckRef.current) setStuck(null)
      clearTimeout(idle)
      idle = setTimeout(() => { const st = activePin(); if (st) setStuck({ st, p: st.progress }) }, 3000)
    }
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(tick) }
    window.addEventListener('scroll', onScroll, { passive: true })
    tick()
    return () => { window.removeEventListener('scroll', onScroll); clearTimeout(idle); clearTimeout(cueIdle); if (raf) cancelAnimationFrame(raf) }
  }, [lang])

  const goSection = (id, i) => { push({ event: 'guide_rail_click', section_id: id, section_index: i + 1 }); scrollTo('#' + id, { offset: 0 }) }
  // « Passer » : saute directement au début de la section suivante (après la fin de l'épinglage)
  const skip = () => {
    const st = stuck?.st; if (!st) return
    setStuck(null)
    const next = S.map(([id]) => document.getElementById(id)).find((el) => el && el.getBoundingClientRect().top + window.scrollY > st.end + 2)
    push({ event: 'guide_skip', section_id: S[act]?.[0] || '', to: next?.id || '' })
    const l = getLenis(), target = next || st.end + 4
    if (l) l.scrollTo(target, { offset: 0, duration: 1.4 }); else window.scrollTo({ top: (next ? next.getBoundingClientRect().top + window.scrollY : st.end + 4), behavior: 'smooth' })
  }
  const nudge = () => { setStuck(null); const l = getLenis(); const to = window.scrollY + window.innerHeight * 0.6; l ? l.scrollTo(to, { duration: 1 }) : window.scrollTo({ top: to, behavior: 'smooth' }) }

  return (
    <>
      {/* 1 — Indice de scroll (hero) */}
      <button className={`gd-cue ${cue ? 'is-on' : ''} ${cuePulse ? 'is-pulse' : ''}`} onClick={nudge} aria-label={mobile ? T.cueM : T.cueD}>
        <span className="gd-cue__track"><span className="gd-cue__dot" /></span>
        <span className="gd-cue__t mono">{mobile ? T.cueM : T.cueD}</span>
      </button>

      {/* 2 — Aide dans les sections épinglées */}
      <div className={`gd-stuck ${stuck ? 'is-on' : ''} ${showCta ? 'has-cta' : ''}`} role="status">
        <button className="gd-stuck__go" onClick={nudge}><span className="gd-stuck__arrow">↓</span>{T.cont}</button>
        <span className="gd-stuck__bar"><span style={{ transform: `scaleX(${stuck?.p || 0})` }} /></span>
        <button className="gd-stuck__skip" onClick={skip}>{T.skip} →</button>
      </div>

      {/* 3 — Sommaire cliquable */}
      <nav className="gd-rail" aria-label={lang === 'en' ? 'Page sections' : 'Sections de la page'}>
        {S.map(([id, lb], i) => (
          <button key={id} className={`gd-rail__i ${i === act ? 'is-on' : i < act ? 'is-past' : ''}`} onClick={() => goSection(id, i)} aria-label={lb} aria-current={i === act ? 'true' : undefined}>
            <span className="gd-rail__lb">{lb}</span>
            <span className="gd-rail__dot" />
          </button>
        ))}
      </nav>

      {/* 4 — Bouton audit fixe (mobile) */}
      <a href="#contact" className={`gd-cta ${showCta ? 'is-on' : ''}`} onClick={(e) => { e.preventDefault(); push({ event: 'guide_cta_click' }); scrollTo('#contact') }}>
        {T.cta} <span>→</span>
      </a>
    </>
  )
}
