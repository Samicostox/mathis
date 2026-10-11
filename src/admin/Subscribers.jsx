import { useEffect, useState } from 'react'
import { downloadSubscribersCsv, getSubscribers } from './api'

const palette = {
  border: '1px solid rgba(255,255,255,0.14)',
  bg: '#141414',
  input: '#0E0E0E',
  fg: '#F5F5F5',
  dim: 'rgba(245,245,245,0.5)',
  accent: '#B6FF3C',
}

const VIEWS = [
  { source: 'newsletter', title: 'Emails — Newsletter', description: 'Inscriptions depuis le bloc newsletter et la popup.', postcode: true },
  { source: 'ask_city', title: 'Demandes de ville', description: 'Emails et villes demandées depuis le formulaire postal.', location: true },
  { source: 'ask_me', title: 'Messages — Ask me', description: 'Questions envoyées depuis le formulaire de contact.', message: true },
]

function formatDate(value) {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? '—'
    : new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeStyle: 'short' }).format(date)
}

function SubscriberTable({ view }) {
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [country, setCountry] = useState('')
  const [page, setPage] = useState(1)
  const [data, setData] = useState({ subscribers: [], total: 0, pageSize: 25 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [exporting, setExporting] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search)
      setPage(1)
    }, 300)
    return () => clearTimeout(timer)
  }, [search])

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    getSubscribers({ source: view.source, search: debouncedSearch, country, page })
      .then((result) => { if (active) setData(result) })
      .catch((err) => { if (active) setError(err.message) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [view.source, debouncedSearch, country, page])

  const pageCount = Math.max(1, Math.ceil(data.total / data.pageSize))

  const exportCsv = async () => {
    setExporting(true)
    setError('')
    try {
      await downloadSubscribersCsv({ source: view.source, search: debouncedSearch, country })
    } catch (err) {
      setError(err.message)
    } finally {
      setExporting(false)
    }
  }

  const controlStyle = {
    background: palette.input,
    border: palette.border,
    color: palette.fg,
    padding: '10px 12px',
    fontSize: 13,
    borderRadius: 4,
    fontFamily: 'Space Grotesk, sans-serif',
  }

  return (
    <section style={{ background: palette.bg, border: palette.border, borderRadius: 8, padding: 24, marginBottom: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16, alignItems: 'flex-start', flexWrap: 'wrap', marginBottom: 18 }}>
        <div>
          <h2 style={{ fontFamily: 'Archivo, sans-serif', fontWeight: 800, fontSize: 20, margin: '0 0 5px', textTransform: 'uppercase' }}>
            {view.title}
          </h2>
          <div style={{ color: palette.dim, fontSize: 12 }}>{view.description}</div>
        </div>
        <button
          type="button"
          onClick={exportCsv}
          disabled={exporting}
          style={{ ...controlStyle, background: palette.accent, color: '#0A0A0A', border: 'none', cursor: 'pointer', fontWeight: 700 }}
        >
          {exporting ? 'Export…' : 'Télécharger CSV'}
        </button>
      </div>

      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 16 }}>
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={view.location || view.postcode ? 'Rechercher email ou code postal…' : view.message ? 'Rechercher nom, email ou message…' : 'Rechercher un email…'}
          style={{ ...controlStyle, flex: '1 1 260px' }}
        />
        {view.location && (
          <select
            value={country}
            onChange={(e) => { setCountry(e.target.value); setPage(1) }}
            style={controlStyle}
          >
            <option value="">Tous les pays</option>
            <option value="FR">France</option>
            <option value="CA">Canada / Québec</option>
          </select>
        )}
      </div>

      {error && <div style={{ color: '#FF9090', fontSize: 13, marginBottom: 14 }}>{error}</div>}

      <div style={{ overflowX: 'auto', border: palette.border }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: view.location || view.message ? 760 : 480 }}>
          <thead>
            <tr style={{ color: palette.dim, fontSize: 10, letterSpacing: '0.1em', textTransform: 'uppercase', textAlign: 'left' }}>
              <th style={{ padding: '11px 12px' }}>Email</th>
              {view.postcode && <th style={{ padding: '11px 12px' }}>Code postal</th>}
              {view.location && <th style={{ padding: '11px 12px' }}>Localisation</th>}
              {view.message && <th style={{ padding: '11px 12px' }}>Nom</th>}
              {view.message && <th style={{ padding: '11px 12px' }}>Message</th>}
              <th style={{ padding: '11px 12px' }}>{view.message ? 'Reçu' : 'Inscription'}</th>
            </tr>
          </thead>
          <tbody>
            {!loading && data.subscribers.length === 0 && (
              <tr><td colSpan={view.message ? 4 : view.location || view.postcode ? 3 : 2} style={{ padding: 20, color: palette.dim, textAlign: 'center' }}>Aucun résultat.</td></tr>
            )}
            {loading && (
              <tr><td colSpan={view.message ? 4 : view.location || view.postcode ? 3 : 2} style={{ padding: 20, color: palette.dim, textAlign: 'center' }}>Chargement…</td></tr>
            )}
            {!loading && data.subscribers.map((subscriber) => (
              <tr key={subscriber.id} style={{ borderTop: palette.border, fontSize: 13 }}>
                <td style={{ padding: '12px', color: palette.fg }}>{subscriber.email}</td>
                {view.postcode && <td style={{ padding: '12px', color: palette.fg }}>{subscriber.postal_code || '—'}</td>}
                {view.location && (
                  <td style={{ padding: '12px', color: palette.fg }}>
                    <div>{[subscriber.city, subscriber.region].filter(Boolean).join(', ') || '—'}</div>
                    <div style={{ color: palette.dim, fontSize: 11, marginTop: 2 }}>
                      {[subscriber.country_code, subscriber.postal_code].filter(Boolean).join(' · ')}
                    </div>
                  </td>
                )}
                {view.message && <td style={{ padding: '12px', color: palette.fg }}>{subscriber.name}</td>}
                {view.message && (
                  <td style={{ padding: '12px', color: palette.fg, whiteSpace: 'pre-wrap', minWidth: 280 }}>
                    {subscriber.message}
                  </td>
                )}
                <td style={{ padding: '12px', color: palette.dim, whiteSpace: 'nowrap' }}>{formatDate(subscriber.source_date)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginTop: 14, color: palette.dim, fontSize: 12 }}>
        <span>{data.total} résultat{data.total === 1 ? '' : 's'}</span>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <button type="button" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1} style={{ ...controlStyle, cursor: page <= 1 ? 'default' : 'pointer', opacity: page <= 1 ? 0.4 : 1 }}>←</button>
          <span>{page} / {pageCount}</span>
          <button type="button" onClick={() => setPage((p) => Math.min(pageCount, p + 1))} disabled={page >= pageCount} style={{ ...controlStyle, cursor: page >= pageCount ? 'default' : 'pointer', opacity: page >= pageCount ? 0.4 : 1 }}>→</button>
        </div>
      </div>
    </section>
  )
}

export default function Subscribers() {
  return (
    <div style={{ marginBottom: 32 }}>
      {VIEWS.map((view) => <SubscriberTable key={view.source} view={view} />)}
    </div>
  )
}
