import React, { useEffect, useRef, useState } from 'react'
import { useStore } from '../lib/store.jsx'
import { scrollTo, getLenis } from '../lib/smooth.js'
import './Mascot.css'

const SIZE = 82

/* ---------- Kurama : guide de visite + mini-diagnostic ---------- */
const G = {
  fr: {
    hello: 'Salut, moi c’est Kurama 🦊',
    helloSub: 'Je te guide. En 30 secondes, je te dis par où commencer.',
    start: 'Faire mon diagnostic · 30 s',
    nav: 'Aller à…',
    navItems: [['preuve', 'Les chiffres'], ['secteurs', 'Pour qui'], ['franchise', 'Franchise'], ['studio', 'Site · App · CRM']],
    cookies: 'Préférences cookies',
    back: '← Retour',
    steps: [
      { q: 'Ton objectif n°1 ?', k: 'goal', o: [['local', 'Plus de clients en point de vente'], ['franchise', 'Recruter des franchisés'], ['ecom', 'Vendre en ligne'], ['brand', 'Gagner en notoriété']] },
      { q: 'Ton activité ?', k: 'sector', o: [['commerce', 'Commerce / restauration'], ['services', 'Services / santé / libéral'], ['reseau', 'Réseau / franchise'], ['marque', 'Marque / e-commerce']] },
      { q: 'Budget pub mensuel ?', k: 'budget', o: [['s', 'Moins de 1 000 €'], ['m', '1 000 – 5 000 €'], ['l', 'Plus de 5 000 €'], ['x', 'Je ne sais pas encore']] },
    ],
    reco: {
      local: { t: 'Acquisition locale géociblée', d: 'Meta + Google autour de chaque point de vente, avec un objectif simple : des appels, des RDV, des visites.', ref: 'Repère réel : 9 € le lead qualifié en moyenne pour nos commerces locaux.', go: 'preuve' },
      franchise: { t: 'Les deux moteurs franchise', d: 'Un tunnel candidats dédié (Lead Ads + qualification) et l’acquisition locale de vos points de vente, avec un reporting siège.', ref: 'Repère réel : 24 € par candidature en moyenne sur 18 réseaux.', go: 'franchise' },
      ecom: { t: 'Performance e-commerce', d: 'Structure Meta & Google orientée ventes, tracking serveur propre, créas testées chaque semaine.', ref: 'Repère réel : ROAS moyen ×7,2 sur nos comptes e-commerce.', go: 'preuve' },
      brand: { t: 'Notoriété vidéo', d: 'Formats courts Reels / TikTok, diffusion large maîtrisée, puis reciblage des personnes engagées.', ref: 'Repère réel : 1,33 € les 1 000 affichages en campagne notoriété.', go: 'preuve' },
    },
    budget: { s: 'On démarre sur un seul levier, bien réglé.', m: 'Deux leviers en parallèle, arbitrés chaque semaine.', l: 'Un plan multi-plateforme complet.', x: 'On calibre le budget ensemble pendant l’audit.' },
    resultK: 'Ma recommandation',
    book: 'Réserver mon audit gratuit',
    see: 'Voir la section',
    restart: 'Recommencer',
    prefill: (r, a) => `Diagnostic Kurama — Objectif : ${a.goal} · Activité : ${a.sector} · Budget : ${a.budget}. Recommandation : ${r}.`,
    nudges: {
      preuve: ['Ces chiffres sont réels. On regarde les tiens ?', 'Mon diagnostic · 30 s'],
      franchise: ['Tu développes un réseau ? Je te montre la méthode.', 'Faire le diagnostic'],
      studio: ['Il te faut aussi un site qui convertit ?', 'Demander un devis'],
      secteurs: ['Ton secteur n’est pas listé ? On le couvre sûrement.', 'En parler'],
      contact: ['Dernière étape : 45 min, gratuit, sans engagement.', ''],
    },
    wake: 'Toujours là ? Je peux t’aider à choisir 👀',
  },
  en: {
    hello: 'Hi, I’m Kurama 🦊',
    helloSub: 'I’ll guide you. In 30 seconds I’ll tell you where to start.',
    start: 'Run my diagnostic · 30 s',
    nav: 'Jump to…',
    navItems: [['preuve', 'The numbers'], ['secteurs', 'Who for'], ['franchise', 'Franchise'], ['studio', 'Site · App · CRM']],
    cookies: 'Cookie preferences',
    back: '← Back',
    steps: [
      { q: 'Your #1 goal?', k: 'goal', o: [['local', 'More customers in store'], ['franchise', 'Recruit franchisees'], ['ecom', 'Sell online'], ['brand', 'Build awareness']] },
      { q: 'Your business?', k: 'sector', o: [['commerce', 'Retail / food'], ['services', 'Services / health / pro'], ['reseau', 'Network / franchise'], ['marque', 'Brand / e-commerce']] },
      { q: 'Monthly ad budget?', k: 'budget', o: [['s', 'Under €1,000'], ['m', '€1,000 – 5,000'], ['l', 'Over €5,000'], ['x', 'Not sure yet']] },
    ],
    reco: {
      local: { t: 'Geo-targeted local acquisition', d: 'Meta + Google around each location, with one clear goal: calls, bookings, visits.', ref: 'Real benchmark: €9 per qualified lead on average for our local businesses.', go: 'preuve' },
      franchise: { t: 'The two franchise engines', d: 'A dedicated candidate funnel (Lead Ads + qualification) plus local acquisition for your locations, with HQ reporting.', ref: 'Real benchmark: €24 per application on average across 18 networks.', go: 'franchise' },
      ecom: { t: 'E-commerce performance', d: 'Sales-driven Meta & Google structure, clean server tracking, creatives tested weekly.', ref: 'Real benchmark: ×7.2 average ROAS on our e-commerce accounts.', go: 'preuve' },
      brand: { t: 'Video awareness', d: 'Short Reels / TikTok formats, controlled broad reach, then retargeting engaged viewers.', ref: 'Real benchmark: €1.33 per 1,000 impressions on awareness campaigns.', go: 'preuve' },
    },
    budget: { s: 'We start with one lever, finely tuned.', m: 'Two levers in parallel, arbitrated weekly.', l: 'A full multi-platform plan.', x: 'We’ll size the budget together during the audit.' },
    resultK: 'My recommendation',
    book: 'Book my free audit',
    see: 'See the section',
    restart: 'Start over',
    prefill: (r, a) => `Kurama diagnostic — Goal: ${a.goal} · Business: ${a.sector} · Budget: ${a.budget}. Recommendation: ${r}.`,
    nudges: {
      preuve: ['These numbers are real. Shall we look at yours?', 'My 30 s diagnostic'],
      franchise: ['Growing a network? Let me show you the method.', 'Run the diagnostic'],
      studio: ['Need a website that converts too?', 'Request a quote'],
      secteurs: ['Your field isn’t listed? We probably cover it.', 'Talk to us'],
      contact: ['Last step: 45 min, free, no commitment.', ''],
    },
    wake: 'Still there? I can help you choose 👀',
  },
}
const WATCH = ['top', 'preuve', 'services', 'studio', 'secteurs', 'franchise', 'contact']

export default function Mascot() {
  const { t, lang } = useStore()
  const g = G[lang] || G.fr
  const wrap = useRef(null)
  const fox = useRef(null)
  const [sec, setSec] = useState('top')
  const [pose, setPose] = useState('idle')        // idle | held | sleep | celebrate | wind | look
  const [panel, setPanel] = useState(null)        // null | 'home' | 0 | 1 | 2 | 'result'
  const [ans, setAns] = useState({})
  const [nudge, setNudge] = useState(null)        // { text, cta, sec }
  const [entered, setEntered] = useState(false)
  const [confetti, setConfetti] = useState(false)
  const [cookie, setCookie] = useState(false)
  const shown = useRef(new Set())
  const nudgeCount = useRef(0)
  const poseRef = useRef('idle'); poseRef.current = pose
  const uiRef = useRef(false); uiRef.current = panel !== null || cookie
  const nudgeRef = useRef(null); nudgeRef.current = nudge
  const footRef = useRef(false)

  const P = useRef({ tk: 0, lastScroll: 0, pos: { x: 0, y: 0 }, prev: { x: 0, y: 0 }, vel: { x: 0, y: 0 }, home: { x: 0, y: 0 }, ptr: { x: -1, y: -1 }, target: { x: 0, y: 0 }, held: false, flung: false, settleT: 0, lastActivity: Date.now(), down: null })

  const celebrate = (ms = 2200) => { setPose('celebrate'); setConfetti(true); setTimeout(() => setConfetti(false), 1500); setTimeout(() => setPose('idle'), ms) }

  // Physique : ancré en bas à droite (ne suit plus le curseur), regarde le pointeur, attrapable/lançable
  useEffect(() => {
    const s = P.current
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const sx = window.innerWidth - SIZE - 22, sy = window.innerHeight - SIZE - 22
    s.pos = { x: sx, y: sy }; s.prev = { ...s.pos }; s.home = { ...s.pos }
    setTimeout(() => setEntered(true), 900)
    let raf, lastY = window.scrollY, lastT = performance.now(), windT = 0
    const loop = () => {
      const w = window.innerWidth, h = window.innerHeight
      const maxX = w - SIZE - 18, maxY = h - SIZE - 20
      if (!s.held && !s.flung) { s.home.x = maxX; s.home.y = maxY }
      s.prev.x = s.pos.x; s.prev.y = s.pos.y
      if (s.held) {
        s.pos.x += (s.target.x - s.pos.x) * 0.5; s.pos.y += (s.target.y - s.pos.y) * 0.5
        s.vel.x = s.pos.x - s.prev.x; s.vel.y = s.pos.y - s.prev.y
      } else if (s.flung) {
        s.vel.y += 0.9; s.pos.x += s.vel.x; s.pos.y += s.vel.y
        if (s.pos.x < 12) { s.pos.x = 12; s.vel.x *= -0.62 }
        if (s.pos.x > maxX) { s.pos.x = maxX; s.vel.x *= -0.62 }
        if (s.pos.y > maxY) { s.pos.y = maxY; s.vel.y *= -0.5; s.vel.x *= 0.86 }
        if (s.pos.y < 8) { s.pos.y = 8; s.vel.y *= -0.5 }
        s.vel.x *= 0.99
        if (Math.abs(s.vel.x) < 0.8 && Math.abs(s.vel.y) < 1.2 && s.pos.y >= maxY - 1) { if (!s.settleT) s.settleT = Date.now(); if (Date.now() - s.settleT > 450) { s.flung = false; s.settleT = 0 } } else s.settleT = 0
      } else {
        s.pos.x += (s.home.x - s.pos.x) * 0.08; s.pos.y += (s.home.y - s.pos.y) * 0.08
      }
      // Il regarde le pointeur : légère inclinaison vers lui
      let look = 0
      if (!reduce && s.ptr.x >= 0 && !s.held) look = Math.max(-12, Math.min(12, (s.ptr.x - (s.pos.x + SIZE / 2)) / 40))
      const lean = Math.max(-14, Math.min(14, (s.pos.x - s.prev.x) * 1.2)) + look
      const sc = s.held ? 1.1 : 1
      // Rangé automatiquement : il se cache sur le côté pendant qu'on fait défiler, sur la barre du
      // bas (FR/EN, mentions) et quand le formulaire est ouvert ; il revient dès qu'on s'arrête de lire.
      const modalOpen = !!document.querySelector('.end__modal.is-open')
      const scrolling = Date.now() - s.lastScroll < 1600
      const tuck = !uiRef.current && !s.held && !s.flung && (footRef.current || modalOpen || (scrolling && !nudgeRef.current))
      s.tk += ((tuck ? 1 : 0) - s.tk) * 0.12
      if (wrap.current) {
        wrap.current.style.transform = `translate3d(${(s.pos.x + s.tk * (SIZE + 30)).toFixed(1)}px, ${s.pos.y}px, 0)`
        wrap.current.style.pointerEvents = s.tk > 0.5 ? 'none' : ''
        wrap.current.classList.toggle('is-tucked', s.tk > 0.3)
      }
      if (fox.current) fox.current.style.transform = `rotate(${lean.toFixed(2)}deg) scale(${sc})`
      // Scroll rapide → il s'accroche (pose « wind »)
      const now = performance.now(), y = window.scrollY
      const v = Math.abs(y - lastY) / Math.max(1, now - lastT); lastY = y; lastT = now
      if (v > 4 && poseRef.current === 'idle') { setPose('wind'); windT = now }
      if (poseRef.current === 'wind' && now - windT > 700 && v < 1.5) setPose('idle')
      if (Date.now() - s.lastActivity > 14000 && !s.held && !s.flung && poseRef.current === 'idle' && !uiRef.current) setPose('sleep')
      raf = requestAnimationFrame(loop)
    }
    loop()
    const wakeUp = () => { s.lastActivity = Date.now(); if (poseRef.current === 'sleep') setPose('idle') }
    const onMove = (e) => { s.ptr = { x: e.clientX, y: e.clientY }; wakeUp(); if (s.held && s.down) s.target = { x: e.clientX - s.down.ox, y: e.clientY - s.down.oy } }
    const onScroll = () => { s.lastScroll = Date.now(); wakeUp() }
    window.addEventListener('pointermove', onMove); window.addEventListener('scroll', onScroll, { passive: true })
    const bar = document.querySelector('.end__bar')
    const fio = bar ? new IntersectionObserver(([e]) => { footRef.current = e.isIntersecting }, { threshold: 0 }) : null
    if (fio) fio.observe(bar)
    return () => { cancelAnimationFrame(raf); window.removeEventListener('pointermove', onMove); window.removeEventListener('scroll', onScroll); fio && fio.disconnect() }
  }, [])

  // Section courante
  useEffect(() => {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting && e.target.id) setSec(e.target.id) }), { threshold: 0.45 })
    WATCH.forEach((id) => { const el = document.getElementById(id); if (el) io.observe(el) })
    return () => io.disconnect()
  }, [])

  // Bulles contextuelles : 1 fois par section, après 1,4 s de présence, 4 max par visite.
  // Sur mobile : aucune bulle automatique (elles masquaient le contenu) — Kurama parle au clic.
  useEffect(() => {
    setNudge(null)
    if (window.matchMedia('(max-width: 640px)').matches) return
    const n = g.nudges[sec]
    if (sec === 'top') {
      if (shown.current.has('top')) return
      const id = setTimeout(() => { if (!uiRef.current) { shown.current.add('top'); setNudge({ text: g.hello, cta: g.start, sec: 'top' }) } }, 4200)
      const c = setTimeout(() => setNudge((x) => (x?.sec === 'top' ? null : x)), 4200 + 6500)
      return () => { clearTimeout(id); clearTimeout(c) }
    }
    if (!n || shown.current.has(sec) || nudgeCount.current >= 4) return
    const id = setTimeout(() => {
      if (uiRef.current) return
      shown.current.add(sec); nudgeCount.current++
      setNudge({ text: n[0], cta: n[1], sec })
      if (sec === 'contact') { setPose('celebrate'); setTimeout(() => setPose('idle'), 1600) }
    }, 1400)
    const c = setTimeout(() => setNudge((x) => (x?.sec === sec ? null : x)), 1400 + 6500)
    return () => { clearTimeout(id); clearTimeout(c) }
  }, [sec, lang])

  // Réveil : après une longue inactivité, une seule relance douce
  useEffect(() => {
    if (pose !== 'sleep' || shown.current.has('wake') || window.matchMedia('(max-width: 640px)').matches) return
    const id = setTimeout(() => { shown.current.add('wake'); setPose('idle'); setNudge({ text: g.wake, cta: g.start, sec: 'wake' }) }, 9000)
    return () => clearTimeout(id)
  }, [pose])

  // Cookies (inchangé)
  useEffect(() => { let st = null; try { st = localStorage.getItem('scalify-consent') } catch (_) {} if (!st) setCookie(true) }, [])
  // Bandeau cookies affiché → le bouton « Audit gratuit » passe au-dessus (classe lue par Guide.css)
  useEffect(() => { document.documentElement.classList.toggle('has-cookiebar', cookie) }, [cookie])
  const chooseCookie = (val) => {
    try { localStorage.setItem('scalify-consent', val) } catch (_) {}
    try { window.dataLayer = window.dataLayer || []; window.dataLayer.push({ event: 'cookie_consent', consent_status: val }) } catch (_) {}
    setCookie(false)
    if (val === 'accepted') celebrate(2000)
  }

  useEffect(() => {
    const onSent = () => celebrate(2600)
    window.addEventListener('scalify:sent', onSent)
    return () => window.removeEventListener('scalify:sent', onSent)
  }, [])

  // Fermer le panneau en cliquant ailleurs / Échap
  useEffect(() => {
    if (panel === null) return
    const onDoc = (e) => { if (!e.target.closest?.('.mascot')) setPanel(null) }
    const onKey = (e) => { if (e.key === 'Escape') setPanel(null) }
    window.addEventListener('pointerdown', onDoc); window.addEventListener('keydown', onKey)
    return () => { window.removeEventListener('pointerdown', onDoc); window.removeEventListener('keydown', onKey) }
  }, [panel])

  const onDown = (e) => {
    const s = P.current
    e.currentTarget.setPointerCapture?.(e.pointerId)
    s.down = { ox: e.clientX - s.pos.x, oy: e.clientY - s.pos.y, x: e.clientX, y: e.clientY, t: Date.now() }
    s.target = { x: s.pos.x, y: s.pos.y }; s.held = true; s.flung = false; s.lastActivity = Date.now()
    setPose('held')
  }
  const onUp = (e) => {
    const s = P.current
    if (!s.down) return
    const moved = Math.hypot(e.clientX - s.down.x, e.clientY - s.down.y)
    const dt = Date.now() - s.down.t
    s.held = false
    if (moved < 6 && dt < 300) { setNudge(null); setPanel((p) => (p === null ? 'home' : null)) }
    else { s.flung = true; setPanel(null) }
    setPose('idle'); s.down = null
  }

  const go = (id) => { setPanel(null); setNudge(null); scrollTo('#' + id) }
  const pick = (k, v, label) => {
    const next = { ...ans, [k]: v, [k + 'L']: label }
    setAns(next)
    setPanel((p) => (p === 2 ? 'result' : p + 1))
    if (panel === 2) celebrate(1800)
  }
  const reco = ans.goal ? g.reco[ans.goal] : null
  const book = () => {
    const msg = g.prefill(reco?.t || '', { goal: ans.goalL, sector: ans.sectorL, budget: ans.budgetL })
    window.dispatchEvent(new CustomEvent('scalify:prefill', { detail: { message: msg } }))
    try { window.dataLayer = window.dataLayer || []; window.dataLayer.push({ event: 'kurama_diagnostic', goal: ans.goal, sector: ans.sector, budget: ans.budget }) } catch (_) {}
    go('contact')
  }
  const nudgeAction = () => {
    if (!nudge) return
    if (nudge.sec === 'studio' || nudge.sec === 'secteurs') return go('contact')
    setNudge(null); setAns({}); setPanel(0)
  }

  const step = typeof panel === 'number' ? g.steps[panel] : null

  return (
    <>
      {cookie && (
        <div className="cookiebar" role="dialog" aria-label="Consentement cookies">
          <p className="cookiebar__text">
            <b className="cookiebar__q">{t.mascot.cookie.q}</b>
            <span className="cookiebar__long">{t.mascot.cookie.txt} <a className="cookiebar__link" href="/confidentialite" target="_blank" rel="noopener">{lang === 'en' ? 'Learn more' : 'En savoir plus'}</a></span>
          </p>
          <div className="cookiebar__btns">
            <button className="cookiebar__ok" onClick={() => chooseCookie('accepted')}>{t.mascot.cookie.accept}</button>
            <button className="cookiebar__no" onClick={() => chooseCookie('refused')}>{t.mascot.cookie.refuse}</button>
          </div>
        </div>
      )}

      <div className={`mascot ${entered ? 'is-in' : ''} ${cookie ? 'is-shy' : ''}`} ref={wrap}>
        {/* Bulle contextuelle avec action */}
        {nudge && panel === null && !cookie && (
          <div className="kur__nudge" role="status">
            <button className="kur__x" onClick={() => setNudge(null)} aria-label="Fermer">×</button>
            <p>{nudge.text}</p>
            {nudge.cta && <button className="kur__chip is-accent" onClick={nudgeAction}>{nudge.cta} →</button>}
          </div>
        )}

        {/* Panneau guide */}
        {panel !== null && (
          <div className="kur__panel" role="dialog" aria-label="Kurama">
            {panel === 'home' && (
              <div className="kur__view">
                <div className="kur__k mono"><span className="kur__live" />Kurama · guide</div>
                <p className="kur__h">{g.hello}</p>
                <p className="kur__p">{g.helloSub}</p>
                <button className="kur__primary" onClick={() => { setAns({}); setPanel(0) }}>{g.start} <span>→</span></button>
                <div className="kur__sep mono">{g.nav}</div>
                <div className="kur__grid">
                  {g.navItems.map(([id, lb]) => <button key={id} className="kur__chip" onClick={() => go(id)}>{lb}</button>)}
                </div>
                <button className="kur__link" onClick={() => { setPanel(null); setCookie(true) }}>{g.cookies}</button>
              </div>
            )}

            {step && (
              <div className="kur__view" key={panel}>
                <div className="kur__k mono">
                  <button className="kur__back" onClick={() => setPanel(panel === 0 ? 'home' : panel - 1)}>{g.back}</button>
                  <span>{panel + 1} / 3</span>
                </div>
                <div className="kur__bar"><span style={{ width: `${((panel + 1) / 3) * 100}%` }} /></div>
                <p className="kur__h">{step.q}</p>
                <div className="kur__opts">
                  {step.o.map(([v, lb]) => (
                    <button key={v} className={`kur__opt ${ans[step.k] === v ? 'is-on' : ''}`} onClick={() => pick(step.k, v, lb)}>{lb}</button>
                  ))}
                </div>
              </div>
            )}

            {panel === 'result' && reco && (
              <div className="kur__view">
                <div className="kur__k mono"><span className="kur__live" />{g.resultK}</div>
                <p className="kur__h kur__h--big">{reco.t}</p>
                <p className="kur__p">{reco.d} {g.budget[ans.budget]}</p>
                <p className="kur__ref mono">{reco.ref}</p>
                <button className="kur__primary" onClick={book}>{g.book} <span>→</span></button>
                <div className="kur__row">
                  <button className="kur__link" onClick={() => go(reco.go)}>{g.see}</button>
                  <button className="kur__link" onClick={() => { setAns({}); setPanel(0) }}>{g.restart}</button>
                </div>
              </div>
            )}
          </div>
        )}

        <button ref={fox} className={`mascot__fox pose-${pose} ${panel !== null ? 'is-active' : ''}`} onPointerDown={onDown} onPointerUp={onUp} onPointerCancel={onUp} aria-label="Kurama, guide de visite" aria-expanded={panel !== null}>
          {confetti && <span className="mascot__confetti">{'✦●✦●✦●'.split('').map((c, i) => <i key={i} style={{ '--i': i }}>{c}</i>)}</span>}
          <span className="mascot__zzz">z</span>
          <span className="kur__ping" aria-hidden />
          <img className="mascot__img" src="/kurama.webp" alt="" draggable="false" />
        </button>
      </div>
    </>
  )
}
