const FR_RE = /^\d{5}$/
const CA_RE = /^[ABCEGHJ-NPRSTVXY]\d[ABCEGHJ-NPRSTVWXYZ](?:\d[ABCEGHJ-NPRSTVWXYZ]\d)?$/

function one(value) {
  return Array.isArray(value) ? value[0] : value
}

function normalizePostal(country, value) {
  const raw = String(value || '').trim().toUpperCase()
  if (country === 'FR') return raw.replace(/\D/g, '').slice(0, 5)
  return raw.replace(/[^A-Z0-9]/g, '').slice(0, 6)
}

async function fetchJson(url) {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 5000)
  try {
    const response = await fetch(url, {
      headers: { Accept: 'application/json', 'User-Agent': 'mathischarbonnier.com postal lookup' },
      signal: controller.signal,
    })
    if (!response.ok) throw new Error(`Postal provider returned ${response.status}`)
    return response.json()
  } finally {
    clearTimeout(timeout)
  }
}

function uniqueSuggestions(items) {
  const seen = new Set()
  return items.filter((item) => {
    const key = `${item.postalCode}|${item.city}|${item.region}`
    if (!item.city || seen.has(key)) return false
    seen.add(key)
    return true
  }).slice(0, 8)
}

async function lookupZippopotam(country, postal) {
  const queryCode = country === 'CA' ? postal.slice(0, 3) : postal
  const data = await fetchJson(`https://api.zippopotam.us/${country.toLowerCase()}/${encodeURIComponent(queryCode)}`)
  return uniqueSuggestions((data.places || []).map((place) => ({
    postalCode: country === 'CA' ? queryCode : (data['post code'] || postal),
    city: place['place name'] || '',
    region: place.state || place['state abbreviation'] || '',
    countryCode: country,
    label: [place['place name'], place.state].filter(Boolean).join(', '),
  })))
}

async function lookupFrance(postal) {
  try {
    const params = new URLSearchParams({
      q: postal,
      postcode: postal,
      limit: '15',
      autocomplete: '0',
    })
    const data = await fetchJson(`https://data.geopf.fr/geocodage/search?${params}`)
    const suggestions = uniqueSuggestions((data.features || [])
      .filter((feature) => (feature.properties?.postcode || postal) === postal)
      .map((feature) => {
      const props = feature.properties || {}
      return {
        postalCode: props.postcode || postal,
        city: props.city || props.municipality || '',
        region: props.context || '',
        countryCode: 'FR',
        label: [props.city || props.municipality, props.context].filter(Boolean).join(', '),
      }
      }))
    if (suggestions.length) return suggestions
  } catch {
    // Fall back to Zippopotam when the official service is unavailable.
  }
  return lookupZippopotam('FR', postal)
}

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET')
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const country = String(one(req.query?.country) || 'FR').toUpperCase()
  const postalCode = normalizePostal(country, one(req.query?.postal))

  if (!['FR', 'CA'].includes(country)) {
    return res.status(400).json({ error: 'Pays invalide.' })
  }
  if (country === 'FR' && !FR_RE.test(postalCode)) {
    return res.status(200).json({ suggestions: [] })
  }
  if (country === 'CA' && !CA_RE.test(postalCode)) {
    return res.status(200).json({ suggestions: [] })
  }

  try {
    const suggestions = country === 'FR'
      ? await lookupFrance(postalCode)
      : await lookupZippopotam('CA', postalCode)
    res.setHeader('Cache-Control', 's-maxage=86400, stale-while-revalidate=604800')
    return res.status(200).json({ suggestions })
  } catch {
    return res.status(200).json({ suggestions: [] })
  }
}
