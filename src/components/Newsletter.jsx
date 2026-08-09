import { useState } from 'react'
import { useConfig } from '../config/ConfigContext'
import Section from './Section'
import Reveal from './Reveal'
import Icon from './Icon'
import { subscribeEmail } from '../lib/subscribers'

export default function Newsletter() {
  const { newsletter } = useConfig()
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [company, setCompany] = useState('')

  const submit = async (e) => {
    e.preventDefault()
    if (!email || busy) return
    setBusy(true)
    setError('')
    try {
      await subscribeEmail({ email, source: 'newsletter', company })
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
          <form
            data-accent-fill
            onSubmit={submit}
            className="grid newsletter-form"
            style={{ gridTemplateColumns: '1fr auto', border: '1px solid var(--line)', maxWidth: 720 }}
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
            <button type="submit" disabled={busy} className="mono-ish inline-flex items-center gap-2 cursor-pointer" style={{ background: 'var(--fg)', color: '#0A0A0A', border: 'none', padding: '0 28px', fontSize: 13, letterSpacing: '0.14em', textTransform: 'uppercase', fontWeight: 700, opacity: busy ? 0.65 : 1 }}>
              <span>{busy ? 'Envoi…' : "S'inscrire"}</span>
              <Icon name="arrow-right" size={16} stroke={2} />
            </button>
            {error && (
              <div style={{ gridColumn: '1 / -1', padding: '10px 16px', color: '#8A1C1C', fontSize: 13 }}>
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
