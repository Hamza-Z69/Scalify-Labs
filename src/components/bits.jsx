import React, { useEffect, useRef, useState } from 'react'
import { gsap, ScrollTrigger } from '../lib/smooth.js'

const SCR_GLYPHS = 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789/#<>*·'

/* Mot rotatif avec effet de décodage (scramble façon terminal) */
export function ScrambleWord({ words, className }) {
  const [i, setI] = useState(0)
  const [display, setDisplay] = useState(words[0])
  useEffect(() => {
    const id = setInterval(() => setI((n) => (n + 1) % words.length), 3200)
    return () => clearInterval(id)
  }, [words.length])
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setDisplay(words[i]); return }
    const target = words[i]
    const start = performance.now()
    let raf
    const tick = () => {
      const tt = Math.min(1, (performance.now() - start) / 620)
      const settled = Math.floor(tt * target.length)
      let s = ''
      for (let k = 0; k < target.length; k++) s += k < settled ? target[k] : (target[k] === ' ' ? ' ' : SCR_GLYPHS[Math.floor(Math.random() * SCR_GLYPHS.length)])
      setDisplay(s)
      if (tt < 1) raf = requestAnimationFrame(tick); else setDisplay(target)
    }
    tick()
    return () => cancelAnimationFrame(raf)
  }, [i, words])
  return <span className={`intro__scramble ${className || ''}`}>{display}</span>
}

/* Count-up animé au scroll. Parse "> 100k€", "×4,3", "−38%", "> 25". */
export function CountUp({ value, className }) {
  const ref = useRef(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const m = value.match(/-?[\d.,]+/)
    if (!m || reduce) { el.textContent = value; return }
    const numStr = m[0]
    const target = parseFloat(numStr.replace(',', '.'))
    const decimals = (numStr.split(/[.,]/)[1] || '').length
    const prefix = value.slice(0, m.index)
    const suffix = value.slice(m.index + numStr.length)
    const obj = { v: 0 }
    const st = ScrollTrigger.create({
      trigger: el, start: 'top 85%', once: true,
      onEnter: () => gsap.to(obj, {
        v: target, duration: 1.6, ease: 'power3.out',
        onUpdate: () => {
          const s = obj.v.toFixed(decimals).replace('.', ',')
          el.textContent = prefix + s + suffix
        },
      }),
    })
    el.textContent = prefix + '0'.padEnd(decimals ? decimals + 2 : 1, '0').replace(/^(\d)(\d+)/, '$1,$2') + suffix
    return () => st.kill()
  }, [value])
  return <span ref={ref} className={className}>{value}</span>
}

/* Mot rotatif inline, aligné sur la ligne de base (sizer invisible en flux) */
export function RotatingWord({ words, index, className = '' }) {
  return (
    <span className="rotw">
      <span className={`rotw__sizer ${className}`}>{words[index]}</span>
      {words.map((w, i) => (
        <span key={i} className={`rotw__w ${className} ${i === index ? 'is-in' : i === (index - 1 + words.length) % words.length ? 'is-out' : ''}`}>{w}</span>
      ))}
    </span>
  )
}

/* Marquee infini (kinetic band) */
export function Marquee({ items, speed = 40, className = '' }) {
  const track = useRef(null)
  useEffect(() => {
    const el = track.current
    if (!el) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduce) return
    let x = 0
    let raf
    const w = el.scrollWidth / 2
    const loop = () => {
      x -= speed / 60
      if (-x >= w) x = 0
      el.style.transform = `translateX(${x}px)`
      raf = requestAnimationFrame(loop)
    }
    loop()
    return () => cancelAnimationFrame(raf)
  }, [speed])
  const doubled = [...items, ...items]
  return (
    <div className={`marquee ${className}`}>
      <div className="marquee__track" ref={track}>
        {doubled.map((it, i) => (
          <span className="marquee__item" key={i}>{it}<span className="marquee__dot">✦</span></span>
        ))}
      </div>
    </div>
  )
}
