import { useState } from 'react'
import { useConfig } from '../config/ConfigContext'
import Section from './Section'
import Reveal from './Reveal'
import Icon from './Icon'
import { subscribeEmail } from '../lib/subscribers'

export default function Newsletter() {
  const { newsletter } = useConfig()
  const [email, setEmail] = useState('')
  const [postalCode, setPostalCode] = useState('')
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [company, setCompany] = useState('')
  const [optIn, setOptIn] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    if (!email || !postalCode || busy) return
    if (!optIn) {
      setError('Coche la case ci-dessus pour confirmer ton inscription.')
      return
    }
    setBusy(true)
    setError('')
    try {
      await subscribeEmail({ email, postalCode, source: 'newsletter', company })
      setSent(true)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Section
      id="newsletter"
      eyebrow="06"
      tone="accent"
      title={<>La newsletter,<br />sans spam.</>}
      kicker={newsletter.kicker}
    >
      <Reveal>
        {!sent ? (
          <form onSubmit={submit} style={{ maxWidth: 820 }}>
            <div
              data-accent-fill
              className="grid newsletter-form"
              style={{ gridTemplateColumns: 'minmax(0, 1fr) minmax(150px, 0.45fr) auto', border: '1px solid var(--line)' }}
            >
              <input
                type="text"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
                style={{ position: 'absolute', left: '-9999px' }}
              />
              <input
                type="email" placeholder="ton@email.com" required
                value={email} onChange={(e) => setEmail(e.target.value)}
                disabled={busy}
                style={{ background: 'transparent', border: 'none', padding: '24px 24px', fontFamily: 'Space Grotesk, sans-serif', fontSize: 17, color: 'var(--fg)', outline: 'none' }}
              />
              <input
                className="newsletter-postcode"
                type="text"
                autoComplete="postal-code"
                placeholder="Code postal"
                aria-label="Code postal"
                required
                maxLength={12}
                value={postalCode}
                onChange={(e) => setPostalCode(e.target.value)}
                disabled={busy}
                style={{ background: 'transparent', border: 'none', borderLeft: '1px solid var(--line)', padding: '24px', fontFamily: 'Space Grotesk, sans-serif', fontSize: 17, color: 'var(--fg)', outline: 'none' }}
              />
              <button type="submit" disabled={busy} className="mono-ish inline-flex items-center gap-2 cursor-pointer" style={{ background: 'var(--fg)', color: '#0A0A0A', border: 'none', padding: '0 28px', fontSize: 13, letterSpacing: '0.14em', textTransform: 'uppercase', fontWeight: 700, opacity: busy || !optIn ? 0.65 : 1 }}>
                <span>{busy ? 'Envoi…' : "S'inscrire"}</span>
                <Icon name="arrow-right" size={16} stroke={2} />
              </button>
            </div>
            <label
              htmlFor="newsletter-optin"
              className="flex items-start gap-3 cursor-pointer"
              style={{ marginTop: 14, color: 'var(--fg-dim)', fontSize: 13, lineHeight: 1.5 }}
            >
              <input
                id="newsletter-optin"
                type="checkbox"
                checked={optIn}
                onChange={(e) => {
                  setOptIn(e.target.checked)
                  if (e.target.checked) setError('')
                }}
                disabled={busy}
                style={{ accentColor: 'var(--accent)', width: 16, height: 16, marginTop: 2, flexShrink: 0, cursor: 'pointer' }}
              />
              <span>{newsletter.consent}</span>
            </label>
            {error && (
              <div style={{ marginTop: 10, color: '#8A1C1C', fontSize: 13 }}>
                {error}
              </div>
            )}
          </form>
        ) : (
          <div data-accent-box className="flex items-center gap-5" style={{ border: '1px solid var(--accent)', padding: '28px', maxWidth: 720 }}>
            <div data-accent-icon className="inline-flex items-center justify-center shrink-0" style={{ width: 40, height: 40, background: 'var(--accent)', color: '#000' }}>
              <Icon name="check" size={20} stroke={2.5} />
            </div>
            <div>
              <div className="display" style={{ fontSize: 24 }}>C'est noté.</div>
              <div style={{ color: 'var(--fg-dim)', marginTop: 4, fontSize: 14 }}>Tu recevras les prochaines nouvelles ici.</div>
            </div>
          </div>
        )}
      </Reveal>
    </Section>
  )
}
