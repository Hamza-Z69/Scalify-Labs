import React, { useEffect, useRef, useState } from 'react'
import { useStore } from '../lib/store.jsx'
import { useMagnetic } from '../lib/anim.js'
import { gsap, ScrollTrigger, scrollTo, getLenis } from '../lib/smooth.js'
import './Studio.css'

/* Écrans de démonstration (DOM pur, aucun visuel externe) */
function SiteScreen() {
  return (
    <div className="stu__s stu__s--site">
      <div className="stu__nav"><span className="stu__logo" /><i /><i /><i /><b /></div>
      <div className="stu__hero">
        <div className="stu__hero-t"><i className="w90" /><i className="w70" /><i className="w40 acc" /><b className="stu__pill" /></div>
        <div className="stu__hero-img"><span /></div>
      </div>
      <div className="stu__cards">{[0, 1, 2].map((k) => <div className="stu__card" key={k}><span /><i /><i className="w60" /></div>)}</div>
    </div>
  )
}
function AppScreen() {
  return (
    <div className="stu__s stu__s--app">
      <div className="stu__status"><i /><i /></div>
      <div className="stu__apphead"><i className="w50" /><span className="stu__avatar" /></div>
      <div className="stu__appchips"><b className="on" /><b /><b /></div>
      <div className="stu__list">{[0, 1, 2, 3].map((k) => <div className="stu__row" key={k}><span className="stu__thumb" /><div><i className="w80" /><i className="w50" /></div><b /></div>)}</div>
      <span className="stu__fab">+</span>
      <div className="stu__tabs"><i className="on" /><i /><i /><i /></div>
    </div>
  )
}
function CrmScreen() {
  return (
    <div className="stu__s stu__s--crm">
      <aside className="stu__side">{[0, 1, 2, 3, 4].map((k) => <i key={k} className={k === 0 ? 'on' : ''} />)}</aside>
      <div className="stu__main">
        <div className="stu__kpis">{[0, 1, 2].map((k) => <div className="stu__kpi" key={k}><i className="w50" /><b className="stu__kpi-v" /><span className="stu__spark" /></div>)}</div>
        <div className="stu__lower">
          <div className="stu__chart">{[38, 52, 44, 66, 58, 74, 70, 88].map((h, k) => <span className="stu__cbar" key={k} style={{ '--h': h + '%' }} />)}</div>
          <div className="stu__pipe">
            {[0, 1, 2].map((c) => (
              <div className="stu__col" key={c}>
                <i className={`stu__colh c${c}`} />
                {[0, 1].map((k) => <div className="stu__deal" key={k}><i className="w70" /><i className="w40" /></div>)}
              </div>
            ))}
            <div className="stu__deal stu__deal--move"><i className="w70" /><i className="w40" /></div>
          </div>
        </div>
      </div>
    </div>
  )
}
const SCREENS = { site: SiteScreen, app: AppScreen, crm: CrmScreen }

export default function Studio() {
  const { t, lang } = useStore()
  const s = t.studio
  const root = useRef(null)
  const pin = useRef(null)
  const scene = useRef(null)
  const dev = useRef(null)
  const cta = useMagnetic(0.3)
  const [active, setActive] = useState(0)
  const [prog, setProg] = useState(0)
  const stRef = useRef(null)
  // Clic sur une étape : on se place directement dessus
  const jump = (i) => {
    const st = stRef.current; if (!st) return
    const to = st.start + (st.end - st.start) * [0.12, 0.5, 0.86][i]
    const l = getLenis(); l ? l.scrollTo(to, { duration: 1.1 }) : window.scrollTo({ top: to, behavior: 'smooth' })
  }
  const go = (e) => { e.preventDefault(); scrollTo('#contact') }

  useEffect(() => {
    const el = root.current, d = dev.current, sc = scene.current
    if (!el || !d || !sc) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const flat = reduce
    if (flat) { el.classList.add('is-flat'); return }

    const q = (sel) => d.querySelectorAll(sel)
    const W = () => sc.clientWidth, H = () => sc.clientHeight
    const ctx = gsap.context(() => {
      gsap.set(d, { width: () => W(), height: () => W() * 0.62, borderRadius: 16 })
      gsap.set([q('.stu__s--app'), q('.stu__s--crm')], { autoAlpha: 0 })
      gsap.set(q('.stu__s--site > *'), { y: 26, autoAlpha: 0 })
      gsap.set(q('.stu__row, .stu__appchips, .stu__apphead'), { x: 30, autoAlpha: 0 })
      gsap.set(q('.stu__fab'), { scale: 0 })
      gsap.set(q('.stu__kpi'), { y: 20, autoAlpha: 0 })
      gsap.set(q('.stu__cbar'), { scaleY: 0, transformOrigin: 'bottom' })
      gsap.set(q('.stu__col .stu__deal'), { y: 14, autoAlpha: 0 })
      gsap.set(q('.stu__deal--move'), { autoAlpha: 0 })

      const tl = gsap.timeline({ defaults: { ease: 'power2.out' } })
      // 1 — Site web : la page se construit
      ScrollTrigger.create({ trigger: el, start: 'top 65%', once: true,
        onEnter: () => gsap.to(q('.stu__s--site > *'), { y: 0, autoAlpha: 1, stagger: 0.09, duration: 0.9, ease: 'power3.out' }) })
      tl.to(q('.stu__hero-img span'), { scale: 1.1, duration: 0.3, ease: 'none' }, 0)
      // 2 — Morph vers téléphone
        .to(q('.stu__s--site'), { autoAlpha: 0, duration: 0.04 }, 0.3)
        .to(d, { width: () => Math.min(W() * 0.4, H() * 0.48), height: () => Math.min(H() * 0.92, W() * 0.82), borderRadius: 34, rotateY: -14, rotateX: 4, duration: 0.12, ease: 'power3.inOut' }, 0.3)
        .to(el.querySelector('.stu__url'), { autoAlpha: 0, duration: 0.04 }, 0.3)
        .to(q('.stu__s--app'), { autoAlpha: 1, duration: 0.05 }, 0.32)
        .to(q('.stu__apphead, .stu__appchips, .stu__row'), { x: 0, autoAlpha: 1, stagger: 0.015, duration: 0.06 }, 0.33)
        .to(q('.stu__fab'), { scale: 1, duration: 0.05, ease: 'back.out(3)' }, 0.42)
      // 3 — Morph vers dashboard
        .to(q('.stu__s--app'), { autoAlpha: 0, duration: 0.05 }, 0.63)
        .to(d, { width: () => W(), height: () => W() * 0.66, borderRadius: 16, rotateY: 0, rotateX: 0, duration: 0.12, ease: 'power3.inOut' }, 0.63)
        .to(el.querySelector('.stu__url'), { autoAlpha: 1, duration: 0.04 }, 0.66)
        .to(q('.stu__s--crm'), { autoAlpha: 1, duration: 0.05 }, 0.65)
        .to(q('.stu__kpi'), { y: 0, autoAlpha: 1, stagger: 0.02, duration: 0.06 }, 0.66)
        .to(q('.stu__cbar'), { scaleY: 1, stagger: 0.01, duration: 0.07 }, 0.68)
        .to(q('.stu__col .stu__deal'), { y: 0, autoAlpha: 1, stagger: 0.01, duration: 0.05 }, 0.7)
        .fromTo(q('.stu__deal--move'), { autoAlpha: 1, xPercent: 0, left: '2%' }, { left: '68%', duration: 0.12, ease: 'power2.inOut' }, 0.86)
        .to({}, { duration: 0.04 })

      stRef.current = ScrollTrigger.create({
        trigger: pin.current, start: 'top top', end: '+=260%', pin: pin.current, scrub: 0.7,
        anticipatePin: 1, invalidateOnRefresh: true, animation: tl,
        onUpdate: (self) => {
          const p = self.progress
          setActive(p < 0.36 ? 0 : p < 0.68 ? 1 : 2)
          setProg(p)
        },
      })

      // Inclinaison légère à la souris
      const rx = gsap.quickTo(sc, 'rotationX', { duration: 0.6, ease: 'power3' })
      const ry = gsap.quickTo(sc, 'rotationY', { duration: 0.6, ease: 'power3' })
      const onMove = (e) => {
        const r = sc.getBoundingClientRect()
        ry(((e.clientX - r.left) / r.width - 0.5) * 8)
        rx(-((e.clientY - r.top) / r.height - 0.5) * 6)
      }
      const onLeave = () => { rx(0); ry(0) }
      sc.addEventListener('mousemove', onMove); sc.addEventListener('mouseleave', onLeave)
      return () => { sc.removeEventListener('mousemove', onMove); sc.removeEventListener('mouseleave', onLeave) }
    }, el)
    return () => ctx.revert()
  }, [t])

  return (
    <section id="studio" className="stu" ref={root} data-own-guide>
      <div className="stu__pin" ref={pin}>
        <div className="stu__bgword" aria-hidden><span>SUR-MESURE · SITE · APP · CRM · SUR-MESURE · SITE · APP · CRM ·</span></div>
        <div className="wrap stu__grid">
          <div className="stu__l">
            <div className="kicker">{s.kicker}</div>
            <h2 className="stu__title display">{s.title_pre}<em className="serif-italic accent">{s.title_accent}</em></h2>
            <p className="stu__sub">{s.sub}</p>
            <ol className="stu__steps" style={{ '--p': prog }}>
              <span className="stu__rail" aria-hidden><span /></span>
              {s.steps.map((st, i) => {
                const lo = [0, 0.36, 0.68][i], hi = [0.36, 0.68, 1][i]
                const sp = Math.max(0, Math.min(1, (prog - lo) / (hi - lo)))
                return (
                <li key={st.i} className={`stu__step ${active === i ? 'is-active' : ''} ${sp >= 1 ? 'is-done' : ''}`} style={{ '--sp': sp }} onClick={() => jump(i)} data-cursor>
                  <span className="stu__step-k mono"><span className="stu__ring" aria-hidden />0{i + 1}</span>
                  <div className="stu__step-b">
                    <span className="stu__step-n">{st.n}</span>
                    <span className="stu__step-d">{st.d}</span>
                    <span className="stu__step-tags">{st.tags.map((tg) => <em key={tg}>{tg}</em>)}</span>
                  </div>
                </li>
                )
              })}
            </ol>
            <a ref={cta} href="#contact" onClick={go} className="btn btn--primary stu__cta" data-cursor>{s.cta} <span className="btn__arrow">→</span></a>
          </div>

          <div className="stu__r">
            <div className="stu__scene" ref={scene}>
              <div className="stu__dev" ref={dev}>
                <div className="stu__bar"><span className="stu__dots"><i /><i /><i /></span><span className="stu__url mono">{s.url[active]}</span></div>
                <div className="stu__screen"><SiteScreen /><AppScreen /><CrmScreen /></div>
              </div>
            </div>
            {/* Guide de progression : où on en est, ce qui vient, et qu'il faut continuer */}
            <div className={`stu__next ${prog > 0.97 ? 'is-end' : ''}`} aria-live="polite">
              <span className="stu__segs">{[0, 1, 2].map((i) => {
                const lo = [0, 0.36, 0.68][i], hi = [0.36, 0.68, 1][i]
                return <i key={i}><b style={{ transform: `scaleX(${Math.max(0, Math.min(1, (prog - lo) / (hi - lo)))})` }} /></i>
              })}</span>
              <span className="stu__next-t mono">
                {prog > 0.97
                  ? (lang === 'en' ? '3/3 · All set — keep scrolling' : '3/3 · C’est complet — continuez')
                  : active < 2
                    ? <>{lang === 'en' ? 'Step' : 'Étape'} {active + 1}/3 · {lang === 'en' ? 'Next:' : 'Suivant :'} <em>{s.steps[active + 1]?.n}</em></>
                    : <>{lang === 'en' ? 'Step 3/3 · ' : 'Étape 3/3 · '}<em>{lang === 'en' ? 'Last one' : 'Dernière étape'}</em></>}
              </span>
              <span className="stu__chev" aria-hidden>↓</span>
            </div>
          </div>
        </div>

        {/* Mobile / reduced motion : trois maquettes statiques */}
        <div className="wrap stu__flat">
          {s.steps.map((st, i) => {
            const S = SCREENS[st.i]
            return (
              <div className={`stu__dev stu__dev--${st.i}`} key={st.i}>
                <div className="stu__bar"><span className="stu__dots"><i /><i /><i /></span><span className="stu__url mono">{s.url[i]}</span></div>
                <div className="stu__screen"><S /></div>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
