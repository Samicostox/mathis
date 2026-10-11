import { useEffect, useState, useRef } from 'react'
import { useConfigState, updateConfigCache } from '../config/ConfigContext'
import { DEFAULT_CONFIG } from '../config/defaults'
import { login, saveConfig, getStoredPassword, clearPassword } from './api'
import Subscribers from './Subscribers'
import {
  TextField, TextArea, Select, Toggle, ImageField, StringList, Card,
  labelStyle, ghostBtn, addBtn, palette as c,
} from './ui.jsx'

const SECTION_LABELS = {
  dates:      'Dates',
  show:       'Le Spectacle',
  askCity:    'Demande ta ville',
  videos:     'Vidéos',
  socials:    'Ailleurs',
  newsletter: 'Newsletter',
  press:      'Ils en parlent',
  bio:        'Bio',
  gallery:    'Galerie',
  contact:    'Contact',
}

function SectionOrderEditor({ value, onChange, hidden = [], onToggleHidden }) {
  const order = Array.isArray(value) && value.length ? value : DEFAULT_CONFIG.sectionOrder
  const [dragging, setDragging] = useState(null)
  const dragOver = useRef(null)

  const move = (from, to) => {
    if (from === to) return
    const next = [...order]
    const [item] = next.splice(from, 1)
    next.splice(to, 0, item)
    onChange(next)
  }

  const shift = (i, dir) => move(i, i + dir)

  const rowStyle = (isDragging, isHidden) => ({
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    padding: '10px 12px',
    marginBottom: 4,
    background: isDragging ? 'rgba(255,255,255,0.1)' : 'rgba(255,255,255,0.04)',
    border: '1px solid rgba(255,255,255,0.08)',
    cursor: 'grab',
    userSelect: 'none',
    opacity: isDragging ? 0.4 : isHidden ? 0.45 : 1,
    transition: 'background .15s, opacity .15s',
  })

  return (
    <div>
      {order.map((key, i) => {
        const isHidden = hidden.includes(key)
        return (
        <div
          key={key}
          draggable
          onDragStart={() => setDragging(i)}
          onDragEnter={() => { dragOver.current = i }}
          onDragEnd={() => { move(dragging, dragOver.current); setDragging(null) }}
          onDragOver={(e) => e.preventDefault()}
          style={rowStyle(dragging === i, isHidden)}
        >
          <span style={{ color: 'rgba(255,255,255,0.25)', fontSize: 11, fontVariantNumeric: 'tabular-nums', minWidth: 20 }}>
            {(i + 1).toString().padStart(2, '0')}
          </span>
          <span style={{ color: '#fff', fontSize: 13, flex: 1, textDecoration: isHidden ? 'line-through' : 'none' }}>
            {SECTION_LABELS[key] || key}
          </span>
          <button
            type="button"
            onClick={() => onToggleHidden?.(key)}
            title={isHidden ? 'Afficher cette section' : 'Masquer cette section'}
            style={{ background: 'none', border: 'none', color: isHidden ? 'rgba(255,255,255,0.3)' : c.accent, cursor: 'pointer', fontSize: 14, padding: '0 8px' }}
          >{isHidden ? '🚫' : '👁'}</button>
          <button
            type="button"
            onClick={() => shift(i, -1)}
            disabled={i === 0}
            style={{ background: 'none', border: 'none', color: 'rgba(255,255,255,0.4)', cursor: i === 0 ? 'default' : 'pointer', fontSize: 16, padding: '0 4px', opacity: i === 0 ? 0.2 : 1 }}
          >↑</button>
          <button
            type="button"
            onClick={() => shift(i, 1)}
            disabled={i === order.length - 1}
            style={{ background: 'none', border: 'none', color: 'rgba(255,255,255,0.4)', cursor: i === order.length - 1 ? 'default' : 'pointer', fontSize: 16, padding: '0 4px', opacity: i === order.length - 1 ? 0.2 : 1 }}
          >↓</button>
        </div>
        )
      })}
    </div>
  )
}

const STATUS_OPTIONS = [
  { value: '', label: '— aucun —' },
  { value: 'complet', label: 'Complet' },
  { value: 'last', label: 'Dernières places' },
  { value: 'new', label: 'Nouveau' },
]
const VIDEO_FORMATS = [
  { value: 'youtube', label: 'YouTube (16:9)' },
  { value: 'short', label: 'Short (9:16)' },
  { value: 'instagram', label: 'Carré (1:1)' },
]

// Extract YouTube video ID from common URL formats
function youtubeId(url) {
  if (!url) return null
  const m = url.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/)|youtu\.be\/)([\w-]+)/)
  return m ? m[1] : null
}

// When the URL field changes on a video row, auto-fill poster from YouTube thumbnail
function onVideoFieldChange(key, value, row) {
  if (key !== 'url') return null
  const id = youtubeId(value)
  if (!id) return null
  // Only fill poster if it's empty — don't overwrite a manual upload
  if (row.poster) return null
  return { poster: `https://img.youtube.com/vi/${id}/maxresdefault.jpg` }
}
const ICON_OPTIONS = [
  { value: 'instagram', label: 'Instagram' },
  { value: 'tiktok', label: 'TikTok' },
  { value: 'youtube', label: 'YouTube' },
  { value: 'x', label: 'X / Twitter' },
]

// Generic list-of-objects editor.
function ObjectList({ label, value, onChange, fields, blank, onRowFieldChange }) {
  const list = value || []
  const update = (i, key, v) => {
    const updatedRow = { ...list[i], [key]: v }
    if (onRowFieldChange) {
      const extra = onRowFieldChange(key, v, updatedRow)
      if (extra) Object.assign(updatedRow, extra)
    }
    onChange(list.map((row, j) => (j === i ? updatedRow : row)))
  }
  const remove = (i) => onChange(list.filter((_, j) => j !== i))
  const add = () => onChange([...list, { ...blank }])
  const move = (i, dir) => {
    const j = i + dir
    if (j < 0 || j >= list.length) return
    const copy = [...list]
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
    onChange(copy)
  }
  return (
    <div style={{ marginBottom: 14 }}>
      {label && <span style={labelStyle}>{label}</span>}
      {list.map((row, i) => (
        <div key={i} style={{ border: c.border, borderRadius: 6, padding: 14, marginBottom: 12, background: '#0E0E0E' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
            <span style={{ fontSize: 11, color: c.dim, fontFamily: 'Space Grotesk' }}>#{i + 1}</span>
            <div style={{ display: 'flex', gap: 6 }}>
              <button type="button" onClick={() => move(i, -1)} style={{ ...ghostBtn, marginTop: 0, padding: '2px 8px' }}>↑</button>
              <button type="button" onClick={() => move(i, 1)} style={{ ...ghostBtn, marginTop: 0, padding: '2px 8px' }}>↓</button>
              <button type="button" onClick={() => remove(i)} style={{ ...ghostBtn, marginTop: 0, padding: '2px 8px' }}>✕</button>
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12 }}>
            {fields.map((f) => {
              const val = row[f.key]
              if (f.type === 'textarea') return <div key={f.key} style={{ gridColumn: '1 / -1' }}><TextArea label={f.label} value={val} onChange={(v) => update(i, f.key, v)} rows={3} /></div>
              if (f.type === 'select') return <Select key={f.key} label={f.label} value={val} options={f.options} onChange={(v) => update(i, f.key, v)} />
              if (f.type === 'bool') return <Toggle key={f.key} label={f.label} value={val} onChange={(v) => update(i, f.key, v)} />
              if (f.type === 'color') return (
                <div key={f.key}>
                  <span style={labelStyle}>{f.label}</span>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <input type="color" value={val || '#B6FF3C'} onChange={(e) => update(i, f.key, e.target.value)} style={{ width: 40, height: 36, padding: 0, border: c.border, background: 'transparent', cursor: 'pointer', borderRadius: 4 }} />
                    <input type="text" value={val || ''} placeholder="aucun" onChange={(e) => update(i, f.key, e.target.value)} style={{ flex: 1, background: '#0E0E0E', border: c.border, color: c.fg, padding: '10px 12px', fontSize: 14, fontFamily: 'Space Grotesk', borderRadius: 4 }} />
                    {val && <button type="button" onClick={() => update(i, f.key, '')} style={{ ...ghostBtn, marginTop: 0, padding: '6px 10px' }}>✕</button>}
                  </div>
                </div>
              )
              if (f.type === 'image') return <div key={f.key} style={{ gridColumn: '1 / -1' }}><ImageField label={f.label} value={val} onChange={(v) => update(i, f.key, v)} accept={f.accept} /></div>
              return <TextField key={f.key} label={f.label} value={val} onChange={(v) => update(i, f.key, v)} placeholder={f.placeholder} type={f.type} />
            })}
          </div>
        </div>
      ))}
      <button type="button" onClick={add} style={addBtn}>+ Ajouter</button>
    </div>
  )
}

function LoginGate({ onSuccess }) {
  const [pw, setPw] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true); setErr('')
    try {
      await login(pw)
      onSuccess()
    } catch (ex) {
      setErr(String(ex?.message || ex))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#0A0A0A', padding: 20 }}>
      <form onSubmit={submit} style={{ width: '100%', maxWidth: 360, background: c.bg, border: c.border, borderRadius: 10, padding: 32 }}>
        <h1 style={{ fontFamily: 'Archivo', fontWeight: 800, fontSize: 26, margin: '0 0 6px', textTransform: 'uppercase' }}>Admin</h1>
        <p style={{ color: c.dim, fontSize: 13, margin: '0 0 24px', fontFamily: 'Space Grotesk' }}>Espace de gestion du site.</p>
        <TextField label="Mot de passe" type="password" value={pw} onChange={setPw} />
        {err && <div style={{ color: '#FF6B6B', fontSize: 13, marginBottom: 12 }}>{err}</div>}
        <button type="submit" disabled={busy} style={{ width: '100%', background: c.accent, color: '#0A0A0A', border: 'none', padding: '14px', fontSize: 14, fontWeight: 700, cursor: 'pointer', borderRadius: 4, fontFamily: 'Space Grotesk', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
          {busy ? 'Connexion…' : 'Entrer'}
        </button>
      </form>
    </div>
  )
}

function SubscriberDataPage({ onLogout }) {
  return (
    <div style={{ minHeight: '100vh', background: '#0A0A0A', color: c.fg, fontFamily: 'Inter, system-ui, sans-serif' }}>
      <div style={{ position: 'sticky', top: 0, zIndex: 10, background: 'rgba(10,10,10,0.92)', backdropFilter: 'blur(12px)', borderBottom: c.border, padding: '14px var(--pad-x, 24px)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
        <div style={{ fontFamily: 'Archivo', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.04em' }}>Mathis · Données</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <a href="/admin" style={{ ...ghostBtn, marginTop: 0, textDecoration: 'none', display: 'inline-block' }}>← Contenu</a>
          <a href="/" style={{ ...ghostBtn, marginTop: 0, textDecoration: 'none', display: 'inline-block' }}>Voir le site</a>
          <button type="button" onClick={onLogout} style={{ ...ghostBtn, marginTop: 0 }}>Déconnexion</button>
        </div>
      </div>
      <div style={{ maxWidth: 1180, margin: '0 auto', padding: '32px 24px 120px' }}>
        <Subscribers />
      </div>
    </div>
  )
}

export default function Admin() {
  const { config, loading } = useConfigState()
  const [authed, setAuthed] = useState(!!getStoredPassword())
  const [draft, setDraft] = useState(null)
  const [saveState, setSaveState] = useState('idle') // idle | saving | saved | error
  const [saveErr, setSaveErr] = useState('')

  // Initialise the editable draft once config has hydrated.
  useEffect(() => {
    if (!loading && draft === null) setDraft(JSON.parse(JSON.stringify(config)))
  }, [loading, config, draft])

  const isDataPage = window.location.pathname.replace(/\/$/, '') === '/admin/data'

  if (!authed) return <LoginGate onSuccess={() => setAuthed(true)} />
  if (isDataPage) return <SubscriberDataPage onLogout={() => { clearPassword(); setAuthed(false) }} />
  if (draft === null) {
    return <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', background: '#0A0A0A', color: c.dim, fontFamily: 'Space Grotesk' }}>Chargement…</div>
  }

  const up = (section, value) => setDraft((d) => ({ ...d, [section]: value }))
  const upField = (section, key, value) => setDraft((d) => ({ ...d, [section]: { ...d[section], [key]: value } }))

  const save = async () => {
    setSaveState('saving'); setSaveErr('')
    try {
      await saveConfig(draft)
      updateConfigCache(draft)   // update localStorage so public site is instant on next load
      setSaveState('saved')
      setTimeout(() => setSaveState('idle'), 2500)
    } catch (ex) {
      setSaveState('error')
      setSaveErr(String(ex?.message || ex))
    }
  }

  const resetDefaults = () => {
    if (confirm('Réinitialiser tout le contenu aux valeurs par défaut ? (non sauvegardé tant que tu ne cliques pas sur Sauvegarder)')) {
      setDraft(JSON.parse(JSON.stringify(DEFAULT_CONFIG)))
    }
  }

  const logout = () => { clearPassword(); setAuthed(false) }

  const h = draft.hero
  const sh = draft.show
  const nl = draft.newsletter
  const gal = draft.gallery
  const ct = draft.contacts

  return (
    <div style={{ minHeight: '100vh', background: '#0A0A0A', color: c.fg, fontFamily: 'Inter, system-ui, sans-serif' }}>
      {/* Top bar */}
      <div style={{ position: 'sticky', top: 0, zIndex: 10, background: 'rgba(10,10,10,0.92)', backdropFilter: 'blur(12px)', borderBottom: c.border, padding: '14px var(--pad-x, 24px)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
        <div style={{ fontFamily: 'Archivo', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.04em' }}>Mathis · Admin</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          {saveState === 'saved' && <span style={{ color: c.accent, fontSize: 13 }}>Sauvegardé ✓</span>}
          {saveState === 'error' && <span style={{ color: '#FF6B6B', fontSize: 13 }}>{saveErr}</span>}
          <a href="/admin/data" style={{ ...ghostBtn, marginTop: 0, textDecoration: 'none', display: 'inline-block' }}>Données emails</a>
          <a href="/" style={{ ...ghostBtn, marginTop: 0, textDecoration: 'none', display: 'inline-block' }}>Voir le site</a>
          <button type="button" onClick={logout} style={{ ...ghostBtn, marginTop: 0 }}>Déconnexion</button>
          <button type="button" onClick={save} disabled={saveState === 'saving'} style={{ background: c.accent, color: '#0A0A0A', border: 'none', padding: '10px 22px', fontSize: 13, fontWeight: 700, cursor: 'pointer', borderRadius: 4, fontFamily: 'Space Grotesk', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
            {saveState === 'saving' ? 'Sauvegarde…' : 'Sauvegarder'}
          </button>
        </div>
      </div>

      <div style={{ maxWidth: 860, margin: '0 auto', padding: '32px 24px 120px' }}>
        <Card title="SEO & Partage">
          <TextField label="Titre de la page (onglet + Google)" value={draft.seo?.title} onChange={(v) => upField('seo', 'title', v)} placeholder="Mathis Charbonnier — Humoriste" />
          <TextArea label="Description (Google, partages)" value={draft.seo?.description} onChange={(v) => upField('seo', 'description', v)} rows={2} />
          <TextField label="URL canonique" value={draft.seo?.canonicalUrl} onChange={(v) => upField('seo', 'canonicalUrl', v)} placeholder="https://mathischarbonnier.fr/" />
          <TextField label="Handle Twitter/X (ex: @mathischrb)" value={draft.seo?.twitterHandle} onChange={(v) => upField('seo', 'twitterHandle', v)} />
          <ImageField label="Image de partage (1200×630 recommandé)" value={draft.seo?.ogImage} onChange={(v) => upField('seo', 'ogImage', v)} />
        </Card>

        <Card title="En-tête (logo)">
          <ImageField label="Logo (laisser vide pour afficher le texte)" value={draft.header?.logo} onChange={(v) => upField('header', 'logo', v)} />
          <TextField label="Texte de marque (si pas de logo) — le · devient vert" value={draft.header?.brandText} onChange={(v) => upField('header', 'brandText', v)} />
        </Card>

        <Card title="Hero">
          <ImageField label="Image de fond" value={h.image} onChange={(v) => upField('hero', 'image', v)} />
          <div style={{ ...labelStyle, marginBottom: 10 }}>Cadrage — ordinateur</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
            <TextField label="Horizontal X (%)" type="number" value={h.imageX} onChange={(v) => upField('hero', 'imageX', v === '' ? '' : Number(v))} />
            <TextField label="Vertical Y (%)" type="number" value={h.imageY} onChange={(v) => upField('hero', 'imageY', v === '' ? '' : Number(v))} />
            <TextField label="Zoom (%)" type="number" value={h.imageZoom} onChange={(v) => upField('hero', 'imageZoom', v === '' ? '' : Number(v))} />
          </div>
          <div style={{ ...labelStyle, marginBottom: 10 }}>Cadrage — mobile</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
            <TextField label="Horizontal X (%)" type="number" value={h.imageXMobile} onChange={(v) => upField('hero', 'imageXMobile', v === '' ? '' : Number(v))} />
            <TextField label="Vertical Y (%)" type="number" value={h.imageYMobile} onChange={(v) => upField('hero', 'imageYMobile', v === '' ? '' : Number(v))} />
            <TextField label="Zoom (%)" type="number" value={h.imageZoomMobile} onChange={(v) => upField('hero', 'imageZoomMobile', v === '' ? '' : Number(v))} />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <TextField label="Prénom" value={h.firstName} onChange={(v) => upField('hero', 'firstName', v)} />
            <TextField label="Nom (en vert)" value={h.lastName} onChange={(v) => upField('hero', 'lastName', v)} />
          </div>
          <StringList label="Annonces (point vert) — max 3" value={h.announcements} max={3} onChange={(v) => upField('hero', 'announcements', v)} placeholder="Texte de l'annonce" />
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div>
              <TextField label="Bouton 1 — texte" value={h.ctaPrimary?.label} onChange={(v) => upField('hero', 'ctaPrimary', { ...h.ctaPrimary, label: v })} />
              <TextField label="Bouton 1 — lien" value={h.ctaPrimary?.href} onChange={(v) => upField('hero', 'ctaPrimary', { ...h.ctaPrimary, href: v })} />
            </div>
            <div>
              <TextField label="Bouton 2 — texte" value={h.ctaSecondary?.label} onChange={(v) => upField('hero', 'ctaSecondary', { ...h.ctaSecondary, label: v })} />
              <TextField label="Bouton 2 — lien" value={h.ctaSecondary?.href} onChange={(v) => upField('hero', 'ctaSecondary', { ...h.ctaSecondary, href: v })} />
            </div>
          </div>
        </Card>

        <Card title="Bandeau défilant (ticker)">
          <ObjectList
            value={draft.ticker}
            onChange={(v) => up('ticker', v)}
            blank={{ text: '', accent: false }}
            fields={[
              { key: 'text', label: 'Texte' },
              { key: 'accent', label: 'En vert', type: 'bool' },
            ]}
          />
        </Card>

        <Card title="Dates">
          <ObjectList
            value={draft.dates}
            onChange={(v) => up('dates', v)}
            blank={{ date: '2026-01-01', time: '20:30', city: '', venue: '', status: null, url: '#' }}
            fields={[
              { key: 'date', label: 'Date', placeholder: '2026-05-14', type: 'date' },
              { key: 'time', label: 'Heure', type: 'time' },
              { key: 'city', label: 'Ville' },
              { key: 'venue', label: 'Salle' },
              { key: 'status', label: 'Statut', type: 'select', options: STATUS_OPTIONS },
              { key: 'url', label: 'Lien billetterie' },
            ]}
          />
        </Card>

        <Card title="Le Spectacle">
          <TextField label="Titre" value={sh.title} onChange={(v) => upField('show', 'title', v)} />
          <TextField label="Sous-titre" value={sh.subtitle} onChange={(v) => upField('show', 'subtitle', v)} />
          <TextArea label="Description" value={sh.description} onChange={(v) => upField('show', 'description', v)} rows={5} />
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <TextField label="Bouton — texte" value={sh.cta} onChange={(v) => upField('show', 'cta', v)} />
            <TextField label="Bouton — lien" value={sh.ctaUrl} onChange={(v) => upField('show', 'ctaUrl', v)} />
          </div>
          <ImageField label="Affiche du spectacle — 1200 × 1500 px recommandé (ratio 4:5)" value={sh.image} onChange={(v) => upField('show', 'image', v)} />
          <Toggle label="Afficher l'affiche en couleur" value={sh.color} onChange={(v) => upField('show', 'color', v)} />
        </Card>

        <Card title="Vidéos">
          <ObjectList
            value={draft.videos}
            onChange={(v) => up('videos', v)}
            onRowFieldChange={onVideoFieldChange}
            blank={{ title: '', tag: '', duration: '', views: '', format: 'youtube', url: '', poster: null, color: false, borderColor: '' }}
            fields={[
              { key: 'title', label: 'Titre' },
              { key: 'tag', label: 'Tag (ex: Scène)' },
              { key: 'duration', label: 'Durée (ex: 3:15)' },
              { key: 'views', label: 'Vues (ex: 840k)' },
              { key: 'format', label: 'Format', type: 'select', options: VIDEO_FORMATS },
              { key: 'poster', label: 'Vignette (image)', type: 'image' },
              { key: 'url', label: 'Lien YouTube / Instagram / TikTok' },
              { key: 'color', label: 'Vignette en couleur', type: 'bool' },
              { key: 'borderColor', label: 'Couleur du contour', type: 'color' },
            ]}
          />
        </Card>

        <Card title="Ailleurs (réseaux sociaux)">
          <ObjectList
            value={draft.socials}
            onChange={(v) => up('socials', v)}
            blank={{ name: '', handle: '', url: '#', icon: 'instagram' }}
            fields={[
              { key: 'name', label: 'Nom' },
              { key: 'handle', label: 'Pseudo / handle' },
              { key: 'url', label: 'Lien' },
              { key: 'icon', label: 'Icône', type: 'select', options: ICON_OPTIONS },
            ]}
          />
        </Card>

        <Card title="Newsletter">
          <TextField label="Accroche" value={nl.kicker} onChange={(v) => upField('newsletter', 'kicker', v)} />
          <TextField label="Texte de consentement (case à cocher)" value={nl.consent} onChange={(v) => upField('newsletter', 'consent', v)} />
        </Card>

        <Card title="Ils en parlent (presse)">
          <ObjectList
            value={draft.press}
            onChange={(v) => up('press', v)}
            blank={{ media: '', quote: null }}
            fields={[
              { key: 'media', label: 'Média' },
              { key: 'quote', label: 'Citation (vide = logo seul)', type: 'textarea' },
            ]}
          />
        </Card>

        <Card title="Bio">
          <StringList label="Paragraphes (le 1er est en gros, en vert)" value={draft.bio.paragraphs} onChange={(v) => upField('bio', 'paragraphs', v)} placeholder="Paragraphe…" />
        </Card>

        <Card title="Galerie">
          <TextField label="Nombre de placeholders (si aucune image)" type="number" value={gal.count} onChange={(v) => upField('gallery', 'count', Number(v) || 0)} />
          <ObjectList
            label="Images"
            value={(gal.images || []).map((url) => ({ url }))}
            onChange={(rows) => upField('gallery', 'images', rows.map((r) => r.url))}
            blank={{ url: null }}
            fields={[{ key: 'url', label: 'Photo', type: 'image' }]}
          />
        </Card>

        <Card title="Contact — Textes">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <TextField label="Numéro / surtitre de section" value={ct.sectionEyebrow} onChange={(v) => upField('contacts', 'sectionEyebrow', v)} />
            <TextField label="Titre de section" value={ct.sectionTitle} onChange={(v) => upField('contacts', 'sectionTitle', v)} />
          </div>
          <TextField label="Surtitre professionnels" value={ct.prosEyebrow} onChange={(v) => upField('contacts', 'prosEyebrow', v)} />
          <TextField label="Titre professionnels" value={ct.prosTitle} onChange={(v) => upField('contacts', 'prosTitle', v)} />
          <TextArea label="Texte professionnels" value={ct.prosDescription} onChange={(v) => upField('contacts', 'prosDescription', v)} rows={3} />
          <TextField label="Surtitre fans" value={ct.fansEyebrow} onChange={(v) => upField('contacts', 'fansEyebrow', v)} />
          <TextField label="Titre fans" value={ct.fansTitle} onChange={(v) => upField('contacts', 'fansTitle', v)} />
          <TextArea label="Texte fans" value={ct.fansDescription} onChange={(v) => upField('contacts', 'fansDescription', v)} rows={3} />
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 12 }}>
            <TextField label="Libellé nom" value={ct.nameLabel} onChange={(v) => upField('contacts', 'nameLabel', v)} />
            <TextField label="Libellé email" value={ct.emailLabel} onChange={(v) => upField('contacts', 'emailLabel', v)} />
            <TextField label="Libellé message" value={ct.messageLabel} onChange={(v) => upField('contacts', 'messageLabel', v)} />
            <TextField label="Bouton envoyer" value={ct.submitLabel} onChange={(v) => upField('contacts', 'submitLabel', v)} />
            <TextField label="Bouton copier" value={ct.copyLabel} onChange={(v) => upField('contacts', 'copyLabel', v)} />
            <TextField label="État copié" value={ct.copiedLabel} onChange={(v) => upField('contacts', 'copiedLabel', v)} />
            <TextField label="Accessibilité bouton copier" value={ct.copyAriaLabel} onChange={(v) => upField('contacts', 'copyAriaLabel', v)} />
            <TextField label="Nom par défaut après envoi" value={ct.successNameFallback} onChange={(v) => upField('contacts', 'successNameFallback', v)} />
          </div>
          <TextField label="Titre après envoi ({name} = nom saisi)" value={ct.successTitle} onChange={(v) => upField('contacts', 'successTitle', v)} />
          <TextField label="Texte après envoi" value={ct.successMessage} onChange={(v) => upField('contacts', 'successMessage', v)} />
        </Card>

        <Card title="Contact — Booking">
          <ObjectList
            value={ct.booking}
            onChange={(v) => upField('contacts', 'booking', v)}
            blank={{ name: '', role: '', email: '' }}
            fields={[
              { key: 'name', label: 'Nom' },
              { key: 'role', label: 'Rôle' },
              { key: 'email', label: 'Email' },
            ]}
          />
        </Card>

        <Card title="Contact — Presse">
          <ObjectList
            value={ct.press}
            onChange={(v) => upField('contacts', 'press', v)}
            blank={{ name: '', role: '', email: '' }}
            fields={[
              { key: 'name', label: 'Nom' },
              { key: 'role', label: 'Rôle' },
              { key: 'email', label: 'Email' },
            ]}
          />
        </Card>

        <Card title="Footer">
          <TextArea label="Crédits (une ligne par crédit)" value={draft.footer?.credits} onChange={(v) => upField('footer', 'credits', v)} rows={3} />
          <TextField label="Petite phrase (bas de page)" value={draft.footer?.tagline} onChange={(v) => upField('footer', 'tagline', v)} />
        </Card>

        <Card title="Ordre & visibilité des sections">
          <p style={{ color: 'rgba(255,255,255,0.45)', fontSize: 12, marginBottom: 16 }}>
            Glisse les lignes pour changer l'ordre. Clique sur l'œil pour masquer / afficher une section.
          </p>
          <SectionOrderEditor
            value={draft.sectionOrder}
            onChange={(v) => up('sectionOrder', v)}
            hidden={draft.hiddenSections || []}
            onToggleHidden={(key) => {
              const cur = draft.hiddenSections || []
              up('hiddenSections', cur.includes(key) ? cur.filter((k) => k !== key) : [...cur, key])
            }}
          />
        </Card>

        <div style={{ marginTop: 32, display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
          <button type="button" onClick={resetDefaults} style={{ ...ghostBtn, marginTop: 0 }}>Réinitialiser aux valeurs par défaut</button>
          <button type="button" onClick={save} disabled={saveState === 'saving'} style={{ background: c.accent, color: '#0A0A0A', border: 'none', padding: '12px 28px', fontSize: 13, fontWeight: 700, cursor: 'pointer', borderRadius: 4, fontFamily: 'Space Grotesk', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
            {saveState === 'saving' ? 'Sauvegarde…' : 'Sauvegarder'}
          </button>
        </div>
      </div>
    </div>
  )
}
