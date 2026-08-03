import { useState, useEffect } from 'react'
import Reveal from './Reveal'
import BigButton from './BigButton'
import { useConfig } from '../config/ConfigContext'

export default function Hero() {
  const { hero, ticker } = useConfig()
  const [isMobile, setIsMobile] = useState(() => typeof window !== 'undefined' && window.innerWidth <= 600)

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth <= 600)
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  const clamp = (value, min, max, fallback) => {
    const number = Number(value)
    return Number.isFinite(number) ? Math.min(max, Math.max(min, number)) : fallback
  }
  const imageX = clamp(isMobile ? hero.imageXMobile : hero.imageX, 0, 100, 50)
  const imageY = clamp(isMobile ? hero.imageYMobile : hero.imageY, 0, 100, 20)
  const imageZoom = clamp(isMobile ? hero.imageZoomMobile : hero.imageZoom, 100, 180, 100)
  const objectPosition = `${imageX}% ${imageY}%`

  return (
    <section
      id="top"
      className="hero-section relative flex flex-col"
    >
      {/* Full-bleed background image — lighter overlay so photo breathes */}
      <div className="absolute inset-0 overflow-hidden">
        <img
          src={hero.image}
          alt=""
          aria-hidden="true"
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            objectPosition,
            display: 'block',
            filter: 'grayscale(1) contrast(1.05)',
            transform: `scale(${imageZoom / 100})`,
            transformOrigin: objectPosition,
            transition: 'transform .35s ease, object-position .35s ease',
          }}
        />
        {/* Subtle overlay — keeps text readable without masking the photo */}
        <div
          className="absolute inset-0"
          style={{
            background: 'linear-gradient(to right, rgba(10,10,10,0.55) 0%, rgba(10,10,10,0.2) 60%, rgba(10,10,10,0.05) 100%), linear-gradient(to top, rgba(10,10,10,0.85) 0%, transparent 35%)',
          }}
        />
      </div>

      {/* Content — pinned to bottom-left, text rides over the photo */}
      <div
        className="relative flex flex-col justify-end flex-1"
        style={{ paddingTop: 120, paddingBottom: 0 }}
      >
        <div className="hero-content" style={{ maxWidth: 'var(--container)', margin: '0 auto', width: '100%' }}>

          {/* Announcements — up to 3 green-dot lines */}
          {hero.announcements?.length > 0 && (
            <Reveal>
              <div style={{ marginBottom: 28, display: 'flex', flexDirection: 'column', gap: 9 }}>
                {hero.announcements.map((line, i) => (
                  <div
                    key={i}
                    className="flex items-center gap-3"
                    style={{
                      fontFamily: 'Space Grotesk, sans-serif',
                      fontSize: 12,
                      fontWeight: 600,
                      letterSpacing: '0.14em',
                      textTransform: 'uppercase',
                      color: 'var(--fg)',
                      textShadow: '0 1px 12px rgba(0,0,0,0.6)',
                    }}
                  >
                    <span style={{ width: 8, height: 8, background: 'var(--accent)', display: 'inline-block', flexShrink: 0, boxShadow: '0 0 10px var(--accent)' }} />
                    {line}
                  </div>
                ))}
              </div>
            </Reveal>
          )}

          {/* H1 — Eden Strader style: large display text overlaid on photo */}
          <Reveal delay={80}>
            <h1
              className="display"
              style={{
                fontSize: 'clamp(40px, 8.5vw, 128px)',
                margin: '0 0 28px',
                hyphens: 'none',
                lineHeight: 0.9,
                textShadow: '0 2px 30px rgba(0,0,0,0.4)',
              }}
            >
              <span className="block">{hero.firstName}</span>
              <span className="block" style={{ color: 'var(--accent)' }}>{hero.lastName}</span>
            </h1>
          </Reveal>

          <Reveal delay={180}>
            <div className="flex flex-wrap gap-4">
              {hero.ctaPrimary?.label && (
                <BigButton href={hero.ctaPrimary.href} icon="arrow-right">{hero.ctaPrimary.label}</BigButton>
              )}
              {hero.ctaSecondary?.label && (
                <BigButton href={hero.ctaSecondary.href} variant="outline" icon="play">{hero.ctaSecondary.label}</BigButton>
              )}
            </div>
          </Reveal>
        </div>

        {/* Ticker */}
        <div
          className="ticker-wrap overflow-hidden relative cursor-default"
          style={{
            borderTop: '1px solid var(--line)',
            fontFamily: 'Space Grotesk, sans-serif',
            fontSize: 13,
            letterSpacing: '0.16em',
            textTransform: 'uppercase',
          }}
        >
          <div className="ticker-track" style={{ display: 'inline-flex', gap: 48, padding: '18px 0', whiteSpace: 'nowrap' }}>
            {[0, 1].map((i) => (
              <span key={i} style={{ display: 'inline-flex', gap: 48 }}>
                {ticker.map((item, j) => (
                  <span key={j} style={{ color: item.accent ? 'var(--accent)' : 'var(--fg-dim)' }}>
                    {item.text}
                  </span>
                ))}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
