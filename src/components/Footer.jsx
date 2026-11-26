import { useConfig } from '../config/ConfigContext'
import { openCookieSettings } from '../lib/consent'

const siteLinks = [
  { href: '#dates',   label: 'Dates' },
  { href: '#videos',  label: 'Vidéos' },
  { href: '#bio',     label: 'Bio' },
  { href: '#contact', label: 'Contact' },
]

export default function Footer() {
  const { footer, socials, hero } = useConfig()
  const year = new Date().getFullYear()
  const creditsLines = (footer?.credits || '').split('\n')

  return (
    <footer className="overflow-hidden" style={{ borderTop: '1px solid var(--line)', padding: 'var(--pad-y) 0 40px', background: '#070707' }}>
      <div style={{ maxWidth: 'var(--container)', margin: '0 auto', padding: '0 var(--pad-x)' }}>
        <div style={{ lineHeight: 0.88, margin: '0 0 60px' }}>
          <div className="display" style={{ fontSize: 'clamp(72px, 14vw, 240px)' }}>{hero?.firstName || 'MATHIS'}</div>
          <div className="display" style={{ fontSize: 'clamp(42px, 7.8vw, 134px)', color: 'var(--accent)' }}>{hero?.lastName || 'CHARBONNIER'}</div>
        </div>

        <div className="footer-grid grid gap-10" style={{ gridTemplateColumns: 'repeat(4, 1fr)', paddingTop: 40, borderTop: '1px solid var(--line)' }}>
          <div>
            <div className="eyebrow" style={{ marginBottom: 14 }}>Suivre</div>
            <div className="flex flex-col gap-2">
              {(socials || []).map((s) => (
                <a key={s.name} href={s.url} className="hover-line" style={{ fontSize: 14, color: 'var(--fg)' }}>{s.name}</a>
              ))}
            </div>
          </div>
          <div>
            <div className="eyebrow" style={{ marginBottom: 14 }}>Site</div>
            <div className="flex flex-col gap-2">
              {siteLinks.map((l) => (
                <a key={l.href} href={l.href} className="hover-line" style={{ fontSize: 14, color: 'var(--fg)' }}>{l.label}</a>
              ))}
            </div>
          </div>
          <div>
            <div className="eyebrow" style={{ marginBottom: 14 }}>Légal</div>
            <div className="flex flex-col gap-2">
              <a href="/mentions-legales" className="hover-line" style={{ fontSize: 14, color: 'var(--fg-dim)' }}>Mentions légales</a>
              <a href="/cookies" className="hover-line" style={{ fontSize: 14, color: 'var(--fg-dim)' }}>Cookies</a>
              <button type="button" onClick={openCookieSettings} className="hover-line cookie-manage-link" style={{ fontSize: 14, color: 'var(--fg-dim)' }}>Gérer les cookies</button>
            </div>
          </div>
          <div>
            <div className="eyebrow" style={{ marginBottom: 14 }}>Crédits</div>
            <div style={{ fontSize: 13, color: 'var(--fg-dim)', lineHeight: 1.7 }}>
              {creditsLines.map((line, i) => (
                <span key={i}>{line}{i < creditsLines.length - 1 && <br />}</span>
              ))}
            </div>
          </div>
        </div>

        <div
          className="flex justify-between items-center flex-wrap gap-5"
          style={{ marginTop: 60, paddingTop: 20, borderTop: '1px solid var(--line)', fontSize: 12, color: 'var(--fg-mute)', letterSpacing: '0.1em', fontFamily: 'Space Grotesk, sans-serif', textTransform: 'uppercase' }}
        >
          <span>© {year} {hero?.firstName || 'Mathis'} {hero?.lastName || 'Charbonnier'}</span>
          {footer?.tagline && <span>{footer.tagline}</span>}
        </div>
      </div>
    </footer>
  )
}
