import React, { useEffect, useRef, useState } from 'react'
import { useStore } from '../lib/store.jsx'
import GridCanvas from '../webgl/GridCanvas.jsx'
import { gsap, ScrollTrigger, getLenis } from '../lib/smooth.js'
import { useMagnetic } from '../lib/anim.js'
import './Footer.css'

// Clé d'accès Web3Forms (obtenue sur web3forms.com avec l'email destinataire)
const WEB3FORMS_KEY = 'b5e15c75-4079-48af-ba41-c8c60d06c4d4'

// --- Hachage SHA-256 côté navigateur (EMQ Meta) — Web Crypto natif, aucune dépendance ---
async function sha256Hex(value) {
  if (!value) return undefined
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

const normalizeEmail = (v) => (v || '').trim().toLowerCase() || undefined

// Prénom / nom : minuscules, sans espaces superflus (Meta garde les accents en UTF-8).
const normalizeName = (v) => (v || '').trim().toLowerCase().replace(/\s+/g, ' ') || undefined

// Téléphone au format Meta : chiffres uniquement, avec indicatif pays, sans "+" ni 0 initial.
// Défaut France (33) si le numéro commence par 0.
function normalizePhone(v) {
  let p = (v || '').replace(/[^\d+]/g, '')
  if (!p) return undefined
  if (p.startsWith('+')) p = p.slice(1)
  else if (p.startsWith('00')) p = p.slice(2)
  else if (p.startsWith('0')) p = '33' + p.slice(1)
  return p.replace(/\D/g, '') || undefined
}

// Pays déduit de l'indicatif (code ISO 2 lettres minuscules, format Meta).
function countryFromPhone(normalizedPhone) {
  if (!normalizedPhone) return undefined
  if (normalizedPhone.startsWith('212')) return 'ma'
  if (normalizedPhone.startsWith('33')) return 'fr'
  if (normalizedPhone.startsWith('32')) return 'be'
  if (normalizedPhone.startsWith('41')) return 'ch'
  return undefined
}

export default function Footer() {
  const { t, lang, setLang } = useStore()
  const [open, setOpen] = useState(false)
  const [sent, setSent] = useState(false)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState({ firstname: '', name: '', company: '', email: '', phone: '', message: '' })
  const [prefilled, setPrefilled] = useState(false)
  // Diagnostic Kurama → message pré-rempli + ouverture du formulaire une fois arrivé au contact
  useEffect(() => {
    const onPre = (e) => {
      setForm((f) => ({ ...f, message: e.detail?.message || f.message }))
      if (e.detail?.message) setPrefilled(true)
      setTimeout(() => setOpen(true), 1500)
    }
    window.addEventListener('scalify:prefill', onPre)
    return () => window.removeEventListener('scalify:prefill', onPre)
  }, [])
  const on = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))
  const F = t.contact.fields
  const end = useRef(null)
  const go = useMagnetic(0.45)

  // Transition « peinture orange » : vrai cercle centré (le point orange) qui s'ouvre au
  // scroll et peint la section. Le titre/GO n'apparaissent qu'une fois le cercle bien ouvert
  // (jamais de texte coupé). Boucle du récit : on ressort du point où le hero a plongé.
  useEffect(() => {
    const el = end.current
    if (!el) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const center = el.querySelector('.end__center')
    el.style.clipPath = 'circle(0% at 50% 40%)'
    if (center) center.style.opacity = '0'
    const st = ScrollTrigger.create({
      trigger: el, start: 'top 80%', end: 'top top', scrub: 0.5, invalidateOnRefresh: true,
      onUpdate: (self) => {
        const p = self.progress
        // origine calée sur le centre du viewport → vrai cercle centré (pas un dôme)
        const rect = el.getBoundingClientRect()
        const yRel = Math.max(0, Math.min(100, ((window.innerHeight / 2 - rect.top) / rect.height) * 100))
        el.style.clipPath = `circle(${(p * 150).toFixed(1)}% at 50% ${yRel.toFixed(1)}%)`
        const rev = Math.max(0, Math.min(1, (p - 0.5) / 0.35))
        if (center) { center.style.opacity = rev.toFixed(3); center.style.transform = `translateY(${((1 - rev) * 36).toFixed(1)}px)` }
      },
    })
    ScrollTrigger.refresh()
    return () => { st.kill(); el.style.clipPath = ''; if (center) { center.style.opacity = ''; center.style.transform = '' } }
  }, [])

  const submit = async (e) => {
    e.preventDefault()
    setSending(true); setError('')
    // Identifiant unique de l'événement — partagé entre le dataLayer et le payload
    // envoyé, pour la déduplication future avec l'API de conversions Meta (CAPI).
    const eventId = (typeof crypto !== 'undefined' && crypto.randomUUID)
      ? crypto.randomUUID()
      : String(Date.now()) + Math.random().toString(16).slice(2)
    try {
      const fd = new FormData()
      fd.append('access_key', WEB3FORMS_KEY)
      fd.append('event_id', eventId)
      fd.append('subject', `Nouveau lead Scalify — ${form.company || `${form.firstname} ${form.name}`}`)
      fd.append('from_name', 'Scalify Labs')
      fd.append('Prénom', form.firstname)
      fd.append('Nom', form.name)
      fd.append('Entreprise', form.company)
      fd.append('email', form.email)
      fd.append('Téléphone', form.phone)
      fd.append('Message', form.message)
      const res = await fetch('https://api.web3forms.com/submit', { method: 'POST', body: fd })
      const data = await res.json()
      if (data.success) {
        setSent(true); window.dispatchEvent(new Event('scalify:sent')); window.dispatchEvent(new Event('scalify:sent'))
        // Conversion : succès serveur confirmé (pas au clic).
        // On enrichit avec les identifiants hachés SHA-256 côté navigateur pour l'EMQ Meta —
        // jamais de donnée personnelle en clair dans le dataLayer.
        const lead = { event: 'generate_lead', event_id: eventId, form_name: 'audit_gratuit' }
        try {
          const phone = normalizePhone(form.phone)
          const [em, ph, fn, ln, country] = await Promise.all([
            sha256Hex(normalizeEmail(form.email)),
            sha256Hex(phone),
            sha256Hex(normalizeName(form.firstname)),
            sha256Hex(normalizeName(form.name)),
            sha256Hex(countryFromPhone(phone)),
          ])
          lead.user_data = {
            sha256_email_address: em,
            sha256_phone_number: ph,
            sha256_first_name: fn,
            sha256_last_name: ln,
            sha256_country: country,
            external_id: em, // identifiant stable du lead = hash de l'email
          }
        } catch (_) { /* hachage indisponible (navigateur ancien) — on pousse sans user_data */ }
        window.dataLayer = window.dataLayer || []
        window.dataLayer.push(lead)
      }
      else setError(lang === 'en' ? "Couldn't send — please retry." : "Envoi impossible — réessaie.")
    } catch (_) {
      setError(lang === 'en' ? "Couldn't send — please retry." : "Envoi impossible — réessaie.")
    } finally { setSending(false) }
  }

  useEffect(() => {
    const lenis = getLenis()
    if (open) lenis?.stop(); else lenis?.start()
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  return (
    <footer id="contact" className="end" ref={end}>
      <GridCanvas />

      <div className="end__center">
        <div className="end__kicker">{t.contact.kicker}</div>
        <h2 className="end__title">{t.contact.title}</h2>
        <button ref={go} className="end__go" onClick={() => setOpen(true)} data-cursor="Ouvrir">
          <span className="end__go-word">{t.end.go}</span>
          <span className="end__go-arrow"><svg className="ico-arrow" width="0.9em" height="0.9em" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 12 12 4M5.5 4H12v6.5" /></svg></span>
        </button>
        <ul className="end__bullets">
          {t.contact.bullets.map((bl) => <li key={bl}>{bl}</li>)}
        </ul>
      </div>

      <div className={`end__modal ${open ? 'is-open' : ''}`} onClick={(e) => { if (e.target === e.currentTarget) setOpen(false) }}>
        <div className="end__panel">
          <button className="end__close" onClick={() => setOpen(false)} aria-label="Fermer" data-cursor>✕</button>
          {sent ? (
            <div className="end__sent">
              <span className="end__big" data-text={t.contact.sentTitle}>{t.contact.sentTitle}</span>
              <p>{t.contact.sentBody}</p>
            </div>
          ) : (
            <form className="end__form" onSubmit={submit}>
              <div className="end__fhead">
                <p className="end__fk">{t.contact.kicker}</p>
                <p className="end__ft">{t.contact.bullets[0]}</p>
                <p className="end__fs">{t.contact.bullets.slice(1).join(' · ')}</p>
              </div>
              <div className="end__row2">
                <label className="efield"><span>{F.firstname}</span><input required value={form.firstname} onChange={on('firstname')} /></label>
                <label className="efield"><span>{F.name}</span><input required value={form.name} onChange={on('name')} /></label>
              </div>
              <label className="efield"><span>{F.company}</span><input value={form.company} onChange={on('company')} /></label>
              <div className="end__row2">
                <label className="efield"><span>{F.email}</span><input required type="email" value={form.email} onChange={on('email')} /></label>
                <label className="efield"><span>{F.phone}</span><input required type="tel" value={form.phone} onChange={on('phone')} /></label>
              </div>
              <label className="efield"><span>{F.message}
                {prefilled && form.message && (
                  <button type="button" className="efield__clear" onClick={(e) => { e.preventDefault(); setForm((f) => ({ ...f, message: '' })); setPrefilled(false) }}>
                    {lang === 'en' ? 'Pre-filled from your simulation · clear' : 'Pré-rempli d’après votre simulation · effacer'}
                  </button>
                )}</span><textarea rows={2} value={form.message} onChange={on('message')} /></label>
              {error && <div className="end__error">{error}</div>}
              <button type="submit" className="end__submit" data-cursor disabled={sending}>
                {sending ? (lang === 'en' ? 'Sending…' : 'Envoi…') : <>{t.contact.submit} <span><svg className="ico-arrow" width="0.9em" height="0.9em" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 12 12 4M5.5 4H12v6.5" /></svg></span></>}
              </button>
            </form>
          )}
        </div>
      </div>

      <div className="end__bar">
        <div className="end__barleft">
          <span className="end__copy">{t.footer.copy}</span>
          <nav className="end__legal">
            <a href="/mentions-legales">{lang === 'en' ? 'Legal notice' : 'Mentions légales'}</a>
            <a href="/confidentialite">{lang === 'en' ? 'Privacy' : 'Confidentialité'}</a>
          </nav>
        </div>
        <span className="end__logo-chip"><img className="end__logo" src="/logo-scalify.png" alt="Scalify Labs" /></span>
        <div className="end__lang">
          {['fr', 'en'].map((l) => (
            <button key={l} className={lang === l ? 'is-active' : ''} onClick={() => setLang(l)}>{l}</button>
          ))}
        </div>
      </div>
    </footer>
  )
}
