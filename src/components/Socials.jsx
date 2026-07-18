import { useConfig } from '../config/ConfigContext'
import Section from './Section'
import Icon from './Icon'

export default function Socials() {
  const { socials } = useConfig()
  return (
    <Section id="socials" eyebrow="05" title="Ailleurs" bg="var(--bg-2)">
      <div
        className="socials-grid grid"
        style={{ gridTemplateColumns: `repeat(${socials.length || 1}, 1fr)`, gap: 0, border: '1px solid var(--line)', overflow: 'hidden' }}
      >
        {socials.map((s, i) => (
          <a
            key={s.name}
            href={s.url}
            target="_blank"
            rel="noopener noreferrer"
            className="social-cell flex flex-col justify-between"
            style={{
              padding: 'clamp(16px, 3vw, 40px) clamp(14px, 2.5vw, 28px)',
              borderRight: i < socials.length - 1 ? '1px solid var(--line)' : 'none',
              gap: 'clamp(16px, 2.5vw, 28px)',
              transition: 'background .2s, color .2s',
              minHeight: 'clamp(120px, 15vw, 200px)',
              minWidth: 0,
              overflow: 'hidden',
            }}
          >
            <div style={{ color: 'var(--fg)', flexShrink: 0 }}><Icon name={s.icon} size={32} stroke={1.2} /></div>
            <div style={{ minWidth: 0 }}>
              <div className="display" style={{ fontSize: 'clamp(16px, 2.5vw, 24px)', marginBottom: 4, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.name}</div>
              <div className="mono-ish" style={{ fontSize: 'clamp(10px, 1.2vw, 12px)', color: 'var(--fg-dim)', letterSpacing: '0.04em', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.handle}</div>
            </div>
          </a>
        ))}
      </div>
    </Section>
  )
}
