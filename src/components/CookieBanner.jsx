import { useEffect, useRef, useState } from 'react'
import { getConsent, setConsent, CONSENT_EVENTS } from '../lib/consent'

export default function CookieBanner() {
  const [open, setOpen] = useState(() => getConsent() === null)
  const firstBtn = useRef(null)

  useEffect(() => {
    const reopen = () => {
      setOpen(true)
      setTimeout(() => firstBtn.current?.focus(), 0)
    }
    window.addEventListener(CONSENT_EVENTS.OPEN_EVENT, reopen)
    return () => window.removeEventListener(CONSENT_EVENTS.OPEN_EVENT, reopen)
  }, [])

  if (!open) return null

  const choose = (value) => {
    setConsent(value)
    setOpen(false)
  }

  return (
    <div className="cookie-banner" role="region" aria-label="Cookies">
      <div className="cookie-banner__inner">
        <p className="cookie-banner__text">
          Mon site utilise des cookies de Meta pour mesurer les visites et mieux cibler mes pubs sur Instagram et Facebook. Ça m'aide à remplir mes dates de spectacles. Tu peux accepter ou refuser, ça ne change rien à ta visite.{' '}
          <a href="/cookies" className="cookie-banner__link">En savoir plus</a>
        </p>
        <div className="cookie-banner__actions">
          <button ref={firstBtn} type="button" className="cookie-banner__btn" onClick={() => choose('granted')}>
            Accepter
          </button>
          <button type="button" className="cookie-banner__btn" onClick={() => choose('denied')}>
            Refuser
          </button>
        </div>
      </div>
    </div>
  )
}
