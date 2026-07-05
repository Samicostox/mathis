import { useState } from 'react'
import { useConfig } from '../config/ConfigContext'
import Section from './Section'
import Reveal from './Reveal'
import Img from './Img'
import Icon from './Icon'

export default function Gallery() {
  const { gallery } = useConfig()
  const [open, setOpen] = useState(null)

  // Use uploaded images if present (ignore empty slots), otherwise N placeholders.
  const filled = (gallery.images || []).filter(Boolean)
  const images = filled.length
    ? filled
    : Array.from({ length: gallery.count || 8 }, () => null)

  // Repeating bento rhythm: some tiles span 2 cols and/or 2 rows for a
  // dynamic mosaic. Pattern length 6 keeps it balanced on a 4-col grid.
  const bento = [
    { col: 2, row: 2 }, // big square
    { col: 1, row: 1 },
    { col: 1, row: 1 },
    { col: 1, row: 2 }, // tall
    { col: 2, row: 1 }, // wide
    { col: 1, row: 1 },
  ]

  return (
    <Section id="gallery" eyebrow="09" title="Galerie" bg="var(--bg-2)" kicker="Scène, coulisses, tournées. Tout en noir et blanc.">
      <div className="gallery-bento">
        {images.map((src, i) => {
          const span = bento[i % bento.length]
          return (
            <Reveal
              key={i}
              delay={i * 40}
              style={{ gridColumn: `span ${span.col}`, gridRow: `span ${span.row}` }}
            >
              <button
                type="button"
                onClick={() => setOpen(i)}
                className="gallery-tile cursor-pointer"
                style={{ background: 'transparent', border: 'none', padding: 0, width: '100%', height: '100%', display: 'block' }}
              >
                <Img
                  src={src}
                  label={`#${(i + 1).toString().padStart(2, '0')}`}
                  seed={40 + i}
                  ratio={undefined}
                  style={{ height: '100%', aspectRatio: 'auto' }}
                />
              </button>
            </Reveal>
          )
        })}
      </div>

      {open !== null && (
        <div
          onClick={() => setOpen(null)}
          className="fixed inset-0 z-[100] flex items-center justify-center cursor-zoom-out"
          style={{ background: 'rgba(0,0,0,0.92)', padding: '5vw' }}
        >
          <div style={{ maxWidth: 1200, width: '100%', maxHeight: '90vh' }}>
            <Img src={images[open]} label={`#${(open + 1).toString().padStart(2, '0')}`} seed={40 + open} ratio="3/2" />
          </div>
          <button
            onClick={() => setOpen(null)}
            className="absolute inline-flex items-center justify-center cursor-pointer"
            style={{ top: 24, right: 24, background: 'transparent', border: '1px solid var(--line)', color: 'var(--fg)', width: 48, height: 48 }}
          >
            <Icon name="close" size={20} />
          </button>
        </div>
      )}
    </Section>
  )
}
