import { useState, useRef } from 'react'
import { useConfig } from '../config/ConfigContext'
import Section from './Section'
import Reveal from './Reveal'
import Icon from './Icon'
import Img from './Img'

// Aspect ratios per format
const FORMAT_RATIO = {
  youtube:   '16/9',
  short:     '9/16',
  instagram: '1/1',
}

// Returns { type: 'embed', src } for YouTube/TikTok,
// { type: 'link', href } for Instagram (no clean embed possible),
// or null for direct video files.
function getPlatformAction(url) {
  if (!url) return null
  // YouTube
  let m = url.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/)|youtu\.be\/)([\w-]+)/)
  if (m) return { type: 'embed', src: `https://www.youtube.com/embed/${m[1]}?autoplay=1&rel=0` }
  // TikTok
  m = url.match(/tiktok\.com\/@[\w.]+\/video\/(\d+)/)
  if (m) return { type: 'embed', src: `https://www.tiktok.com/embed/v2/${m[1]}` }
  // Instagram — no clean embed, open directly
  m = url.match(/instagram\.com\/(?:p|reel)\/([\w-]+)/)
  if (m) return { type: 'link', href: url }
  return null
}

function VideoCard({ v, seed }) {
  const [open, setOpen] = useState(false)
  const videoRef = useRef(null)

  const action = getPlatformAction(v.url)
  const isDirectVideo = v.url && !action

  const handleMouseEnter = () => {
    if (isDirectVideo && videoRef.current) videoRef.current.play().catch(() => {})
  }
  const handleMouseLeave = () => {
    if (isDirectVideo && videoRef.current) {
      videoRef.current.pause()
      videoRef.current.currentTime = 0
    }
  }

  const handleClick = () => {
    if (!action) return
    if (action.type === 'embed') setOpen(true)
    if (action.type === 'link') window.open(action.href, '_blank', 'noopener,noreferrer')
  }

  const ratio = FORMAT_RATIO[v.format] || '16/9'
  const borderStyle = v.borderColor ? { border: `2px solid ${v.borderColor}` } : {}

  return (
    <div
      className="video-card relative cursor-pointer"
      style={{ transition: 'transform .3s ease' }}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onClick={handleClick}
    >
      <div className="relative overflow-hidden" style={{ aspectRatio: ratio, ...borderStyle }}>
        {/* Poster (or placeholder) */}
        <div style={{ position: 'absolute', inset: 0 }}>
          <Img src={v.poster} label={v.tag.toUpperCase()} seed={seed} ratio={ratio} alt={v.title} grayscale={!v.color} />
        </div>

        {/* Hover preview for direct video files */}
        {isDirectVideo && (
          <video
            ref={videoRef}
            src={v.url}
            muted
            loop
            playsInline
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }}
          />
        )}

        {/* Play / open overlay */}
        <div className="absolute inset-0 flex items-center justify-center"
          style={{ background: 'linear-gradient(to top, rgba(0,0,0,0.4), rgba(0,0,0,0) 50%)' }}
        >
          {action?.type === 'link' ? (
            /* Instagram: external link icon */
            <div
              className="inline-flex items-center justify-center play-btn"
              style={{ width: 64, height: 64, borderRadius: '50%', background: 'var(--accent)', color: '#000', transition: 'transform .3s', fontSize: 22 }}
            >
              ↗
            </div>
          ) : (
            <div
              className="inline-flex items-center justify-center play-btn"
              style={{ width: 64, height: 64, borderRadius: '50%', background: 'var(--accent)', color: '#000', transition: 'transform .3s' }}
            >
              <Icon name="play" size={22} />
            </div>
          )}
        </div>

        {/* Tag badge */}
        <div className="mono-ish absolute"
          style={{ top: 14, left: 14, background: 'rgba(0,0,0,0.7)', color: 'var(--fg)', padding: '5px 10px', fontSize: 10, letterSpacing: '0.14em', textTransform: 'uppercase' }}
        >
          {v.tag}
        </div>

        {/* Duration */}
        {v.duration && (
          <div className="mono-ish absolute"
            style={{ bottom: 14, right: 14, background: 'rgba(0,0,0,0.7)', color: 'var(--fg)', padding: '5px 10px', fontSize: 11, letterSpacing: '0.08em', fontVariantNumeric: 'tabular-nums' }}
          >
            {v.duration}
          </div>
        )}
      </div>

      {/* Lightbox embed — only for YouTube / TikTok */}
      {open && action?.type === 'embed' && (
        <div
          style={{ position: 'fixed', inset: 0, zIndex: 2000, background: 'rgba(0,0,0,0.88)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
          onClick={(e) => { e.stopPropagation(); setOpen(false) }}
        >
          <div
            style={{ position: 'relative', width: '90vw', maxWidth: 960, aspectRatio: ratio }}
            onClick={(e) => e.stopPropagation()}
          >
            <iframe
              src={action.src}
              allow="autoplay; fullscreen; picture-in-picture"
              allowFullScreen
              style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 'none' }}
            />
            <button
              onClick={() => setOpen(false)}
              style={{ position: 'absolute', top: -40, right: 0, background: 'none', border: 'none', color: '#fff', fontSize: 28, cursor: 'pointer', lineHeight: 1 }}
            >
              ×
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default function Videos() {
  const { videos } = useConfig()

  // Separate wide (YouTube, Instagram) from vertical (Shorts) so they
  // never compete for the same grid row height.
  const wide   = videos.filter((v) => v.format !== 'short')
  const shorts = videos.filter((v) => v.format === 'short')
  const gap = 'clamp(10px, 1.5vw, 20px)'

  return (
    <Section
      id="videos"
      eyebrow="04"
      title="Vidéos"
      kicker="Quelques trucs marrants."
    >
      <Reveal>
        <div style={{ display: 'flex', flexDirection: 'column', gap }}>

          {/* Wide content: 2-col grid, each video fills one column */}
          {wide.length > 0 && (
            <div
              className="videos-wide"
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(2, 1fr)',
                gap,
                alignItems: 'start',
              }}
            >
              {wide.map((v, i) => {
                const idx = videos.indexOf(v)
                // Solo YouTube with nothing else → make it full-width
                const spanStyle = (wide.length === 1 && v.format === 'youtube')
                  ? { gridColumn: 'span 2' } : {}
                return (
                  <Reveal key={v.title || i} delay={i * 60} style={spanStyle}>
                    <VideoCard v={v} seed={11 + idx} />
                  </Reveal>
                )
              })}
            </div>
          )}

          {/* Vertical Shorts: side by side, capped at 280px each so they
              don't balloon. Max 4 per row then wraps. */}
          {shorts.length > 0 && (
            <div
              className="videos-shorts"
              style={{
                display: 'grid',
                gridTemplateColumns: `repeat(auto-fill, minmax(clamp(120px, 20vw, 280px), 1fr))`,
                gap,
                alignItems: 'start',
              }}
            >
              {shorts.map((v, i) => {
                const idx = videos.indexOf(v)
                return (
                  <Reveal key={v.title || i} delay={i * 60}>
                    <VideoCard v={v} seed={11 + idx} />
                  </Reveal>
                )
              })}
            </div>
          )}

        </div>
      </Reveal>
    </Section>
  )
}
