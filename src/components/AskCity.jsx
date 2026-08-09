import { useEffect, useState } from 'react'
import Section from './Section'
import Reveal from './Reveal'
import Icon from './Icon'
import { lookupPostal, subscribeEmail } from '../lib/subscribers'

const inputStyle = {
  background: 'transparent',
  border: 'none',
  borderBottom: '1px solid var(--line)',
  padding: '16px 0',
  width: '100%',
  fontFamily: 'Space Grotesk, sans-serif',
  fontSize: 17,
  color: 'var(--fg)',
  outline: 'none',
  transition: 'border-color .2s',
}

function normalizePostal(country, value) {
  if (country === 'FR') return value.replace(/\D/g, '').slice(0, 5)
  return value.toUpperCase().replace(/[^A-Z0-9 ]/g, '').slice(0, 7)
}

function compactPostal(value) {
  return value.replace(/\s/g, '').toUpperCase()
}

function readyForLookup(country, postal) {
  const compact = compactPostal(postal)
  if (country === 'FR') return /^\d{5}$/.test(compact)
  return /^[ABCEGHJ-NPRSTVXY]\d[ABCEGHJ-NPRSTVWXYZ](?:\d[ABCEGHJ-NPRSTVWXYZ]\d)?$/.test(compact)
}

export default function AskCity() {
  const [country, setCountry] = useState('FR')
  const [postal, setPostal] = useState('')
  const [suggestions, setSuggestions] = useState([])
  const [selected, setSelected] = useState(null)
  const [lookupState, setLookupState] = useState('idle')
  const [email, setEmail] = useState('')
  const [focused, setFocused] = useState(null)
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [company, setCompany] = useState('')

  useEffect(() => {
    if (!readyForLookup(country, postal)) {
      setSuggestions([])
      setSelected(null)
      setLookupState('idle')
      return
    }

    const controller = new AbortController()
    const timer = setTimeout(async () => {
      setLookupState('loading')
      try {
        const next = await lookupPostal(country, compactPostal(postal), controller.signal)
        setSuggestions(next)
        setSelected(next.length === 1 ? next[0] : null)
        setLookupState(next.length ? 'ready' : 'empty')
      } catch (err) {
        if (err.name !== 'AbortError') setLookupState('error')
      }
    }, 350)

    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [country, postal])

  const changeCountry = (next) => {
    setCountry(next)
    setPostal('')
    setSuggestions([])
    setSelected(null)
    setLookupState('idle')
  }

  const submit = async (e) => {
    e.preventDefault()
    if (!email || !selected || busy) return
    setBusy(true)
    setError('')
    try {
      await subscribeEmail({
        email,
        source: 'ask_city',
        company,
        countryCode: country,
        postalCode: compactPostal(postal),
        city: selected.city,
        region: selected.region,
      })
      setSent(true)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Section
      id="demande-ville"
      eyebrow="03"
      tone="accent"
      title={<>Demande ta<br />ville</>}
      kicker="Pas de date chez toi ? Dis-moi où. Je t'écris dès que je passe."
    >
      <Reveal>
        {!sent ? (
          <form onSubmit={submit} style={{ maxWidth: 620 }}>
            <input
              type="text"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              style={{ position: 'absolute', left: '-9999px' }}
            />

            <div className="eyebrow" style={{ marginBottom: 10 }}>Ton pays</div>
            <div style={{ display: 'flex', gap: 8, marginBottom: 24 }}>
              {[
                { code: 'FR', label: 'France' },
                { code: 'CA', label: 'Canada / Québec' },
              ].map((item) => (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => changeCountry(item.code)}
                  style={{
                    padding: '10px 14px',
                    border: '1px solid var(--section-line, var(--line))',
                    background: country === item.code ? 'var(--section-fg, #0A0A0A)' : 'transparent',
                    color: country === item.code ? 'var(--section-bg, var(--accent))' : 'var(--section-fg, #0A0A0A)',
                    fontFamily: 'Space Grotesk, sans-serif',
                    cursor: 'pointer',
                  }}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <label style={{ display: 'block', marginBottom: 8 }}>
              <div
                className="eyebrow"
                style={{ marginBottom: 6, transition: 'color .2s', color: focused === 'postal' ? 'var(--accent)' : 'var(--fg-dim)' }}
              >
                Ton code postal
              </div>
              <input
                type="text"
                inputMode={country === 'FR' ? 'numeric' : 'text'}
                autoComplete="postal-code"
                placeholder={country === 'FR' ? '75011' : 'G1V 2L2'}
                value={postal}
                required
                onChange={(e) => {
                  setPostal(normalizePostal(country, e.target.value))
                  setSelected(null)
                }}
                onFocus={() => setFocused('postal')}
                onBlur={() => setFocused(null)}
                style={{
                  ...inputStyle,
                  borderBottomColor: focused === 'postal' ? 'var(--accent)' : 'var(--line)',
                  letterSpacing: '0.08em',
                }}
              />
            </label>

            <div style={{ marginTop: 8 }}>
              {lookupState === 'loading' && <div style={{ fontSize: 13, color: 'var(--fg-dim)' }}>Recherche de la ville…</div>}
              {lookupState === 'empty' && <div style={{ fontSize: 13, color: 'var(--fg-dim)' }}>Aucune ville trouvée pour ce code.</div>}
              {lookupState === 'error' && <div style={{ fontSize: 13, color: 'var(--fg-dim)' }}>Recherche indisponible. Réessaie dans un instant.</div>}
              {suggestions.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {suggestions.map((item) => {
                    const active = selected?.city === item.city && selected?.region === item.region
                    return (
                      <button
                        key={`${item.city}-${item.region}`}
                        type="button"
                        onClick={() => setSelected(item)}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          fontFamily: 'Space Grotesk, sans-serif',
                          fontSize: 13,
                          padding: '7px 12px',
                          border: '1px solid var(--section-fg, #0A0A0A)',
                          background: active ? 'var(--section-fg, #0A0A0A)' : 'transparent',
                          color: active ? 'var(--section-bg, var(--accent))' : 'var(--section-fg, #0A0A0A)',
                          cursor: 'pointer',
                        }}
                      >
                        {item.city}
                        {country === 'CA' && item.region ? ` · ${item.region}` : ''}
                      </button>
                    )
                  })}
                </div>
              )}
            </div>

            <label style={{ display: 'block', marginBottom: 8, marginTop: suggestions.length || lookupState !== 'idle' ? 14 : 8 }}>
              <div
                className="eyebrow"
                style={{ marginBottom: 6, transition: 'color .2s', color: focused === 'email' ? 'var(--accent)' : 'var(--fg-dim)' }}
              >
                Ton email
              </div>
              <input
                type="email"
                placeholder="ton@email.com"
                value={email}
                required
                disabled={busy}
                onChange={(e) => setEmail(e.target.value)}
                onFocus={() => setFocused('email')}
                onBlur={() => setFocused(null)}
                style={{
                  ...inputStyle,
                  borderBottomColor: focused === 'email' ? 'var(--accent)' : 'var(--line)',
                }}
              />
            </label>

            {error && <div style={{ color: '#8A1C1C', fontSize: 13, marginTop: 14 }}>{error}</div>}

            <div style={{ marginTop: 36 }}>
              <button
                type="submit"
                disabled={!selected || busy}
                className="mono-ish inline-flex items-center gap-3 cursor-pointer big-btn"
                style={{
                  background: 'var(--accent)',
                  color: '#0A0A0A',
                  border: '1px solid var(--accent)',
                  padding: '18px 32px',
                  fontSize: 13,
                  letterSpacing: '0.14em',
                  textTransform: 'uppercase',
                  fontWeight: 700,
                  transition: 'all .25s ease',
                  opacity: !selected || busy ? 0.5 : 1,
                  cursor: !selected || busy ? 'not-allowed' : 'pointer',
                }}
              >
                <span>{busy ? 'Envoi…' : 'Envoyer'}</span>
                <Icon name="arrow-right" size={16} stroke={2} />
              </button>
            </div>
          </form>
        ) : (
          <div
            data-accent-box
            className="flex items-center gap-5"
            style={{ border: '1px solid var(--accent)', padding: '32px 28px', maxWidth: 560 }}
          >
            <div
              data-accent-icon
              className="inline-flex items-center justify-center shrink-0"
              style={{ width: 40, height: 40, background: 'var(--accent)', color: '#000' }}
            >
              <Icon name="check" size={20} stroke={2.5} />
            </div>
            <div>
              <div className="display" style={{ fontSize: 28 }}>Reçu — {selected?.city}.</div>
              <div style={{ color: 'var(--fg-dim)', marginTop: 4, fontSize: 14 }}>
                Je t'écris dès qu'une date se débloque.
              </div>
            </div>
          </div>
        )}
      </Reveal>
    </Section>
  )
}
const legacyAskCitySource = String.raw`
import { useState } from 'react'
import { MC_POSTAL_CITIES } from '../data'
import Section from './Section'
import Reveal from './Reveal'
import Icon from './Icon'

const inputStyle = {
  background: 'transparent',
  border: 'none',
  borderBottom: '1px solid var(--line)',
  padding: '16px 0',
  width: '100%',
  fontFamily: 'Space Grotesk, sans-serif',
  fontSize: 17,
  color: 'var(--fg)',
  outline: 'none',
  transition: 'border-color .2s',
}

export default function AskCity() {
  const [sent, setSent]           = useState(false)
  const [postal, setPostal]       = useState('')
  const [cityName, setCityName]   = useState(null)   // resolved city from postal
  const [email, setEmail]         = useState('')
  const [focused, setFocused]     = useState(null)

  const resolveCity = (code) => {
    if (code.length === 5) {
      setCityName(MC_POSTAL_CITIES[code] || null)
    } else {
      setCityName(null)
    }
  }

  const handlePostalChange = (e) => {
    const val = e.target.value.replace(/\D/g, '').slice(0, 5)
    setPostal(val)
    resolveCity(val)
  }

  const submit = (e) => {
    e.preventDefault()
    if (!postal || !email) return
    setSent(true)
  }

  return (
    <Section
      id="demande-ville"
      eyebrow="03"
      tone="accent"
      title={<>Demande ta<br />ville</>}
      kicker="Pas de date chez toi ? Dis-moi où. Je t'écris dès que je passe."
    >
      <Reveal>
        {!sent ? (
          <form onSubmit={submit} style={{ maxWidth: 560 }}>
            {/* Postal code field */}
            <label style={{ display: 'block', marginBottom: 8 }}>
              <div
                className="eyebrow"
                style={{ marginBottom: 6, transition: 'color .2s', color: focused === 'postal' ? 'var(--accent)' : 'var(--fg-dim)' }}
              >
                Ton code postal
              </div>
              <input
                type="text"
                inputMode="numeric"
                placeholder="75011"
                value={postal}
                required
                onChange={handlePostalChange}
                onFocus={() => setFocused('postal')}
                onBlur={() => setFocused(null)}
                style={{
                  ...inputStyle,
                  borderBottomColor: focused === 'postal' ? 'var(--accent)' : 'var(--line)',
                  letterSpacing: '0.08em',
                }}
              />
              {/* City suggestion chip */}
              {cityName && (
                <div style={{ marginTop: 10, display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                  <span
                    data-accent-chip
                    style={{
                      fontFamily: 'Space Grotesk, sans-serif',
                      fontSize: 13,
                      padding: '5px 12px',
                      border: '1px solid var(--accent)',
                      color: 'var(--accent)',
                      letterSpacing: '0.06em',
                    }}
                  >
                    {cityName}
                  </span>
                  <span style={{ fontFamily: 'Space Grotesk, sans-serif', fontSize: 12, color: 'var(--fg-dim)' }}>
                    c'est bien ça ?
                  </span>
                </div>
              )}
              {postal.length === 5 && !cityName && (
                <div style={{ marginTop: 10, fontFamily: 'Space Grotesk, sans-serif', fontSize: 13, color: 'var(--fg-dim)' }}>
                  Code postal non reconnu — on notera quand même.
                </div>
              )}
            </label>

            {/* Email field */}
            <label style={{ display: 'block', marginBottom: 8, marginTop: 24 }}>
              <div
                className="eyebrow"
                style={{ marginBottom: 6, transition: 'color .2s', color: focused === 'email' ? 'var(--accent)' : 'var(--fg-dim)' }}
              >
                Ton email
              </div>
              <input
                type="email"
                placeholder="ton@email.com"
                value={email}
                required
                onChange={(e) => setEmail(e.target.value)}
                onFocus={() => setFocused('email')}
                onBlur={() => setFocused(null)}
                style={{
                  ...inputStyle,
                  borderBottomColor: focused === 'email' ? 'var(--accent)' : 'var(--line)',
                }}
              />
            </label>

            <div style={{ marginTop: 36 }}>
              <button
                type="submit"
                className="mono-ish inline-flex items-center gap-3 cursor-pointer big-btn"
                style={{
                  background: 'var(--accent)',
                  color: '#0A0A0A',
                  border: '1px solid var(--accent)',
                  padding: '18px 32px',
                  fontSize: 13,
                  letterSpacing: '0.14em',
                  textTransform: 'uppercase',
                  fontWeight: 700,
                  transition: 'all .25s ease',
                }}
              >
                <span>Envoyer</span>
                <Icon name="arrow-right" size={16} stroke={2} />
              </button>
            </div>
          </form>
        ) : (
          <div
            data-accent-box
            className="flex items-center gap-5"
            style={{ border: '1px solid var(--accent)', padding: '32px 28px', maxWidth: 560 }}
          >
            <div
              data-accent-icon
              className="inline-flex items-center justify-center shrink-0"
              style={{ width: 40, height: 40, background: 'var(--accent)', color: '#000' }}
            >
              <Icon name="check" size={20} stroke={2.5} />
            </div>
            <div>
              <div className="display" style={{ fontSize: 28 }}>
                Reçu — {cityName || postal}.
              </div>
              <div style={{ color: 'var(--fg-dim)', marginTop: 4, fontSize: 14 }}>
                Je t'écris dès qu'une date se débloque.
              </div>
            </div>
          </div>
        )}
      </Reveal>
    </Section>
  )
}
`
void legacyAskCitySource
