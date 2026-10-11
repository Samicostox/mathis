import { ensureSubscribersTables, isAuthed, readBody, sql } from './_lib.js'

const SOURCES = new Set(['newsletter', 'popup', 'ask_city', 'ask_me'])
const COUNTRIES = new Set(['FR', 'CA'])
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const POSTAL_CODE_RE = /^[A-Z0-9][A-Z0-9 -]{1,10}[A-Z0-9]$/

function one(value, fallback = '') {
  return Array.isArray(value) ? value[0] : (value ?? fallback)
}

function clean(value, max = 160) {
  return typeof value === 'string' ? value.trim().slice(0, max) : ''
}

function csvCell(value) {
  const text = value == null ? '' : String(value)
  return `"${text.replaceAll('"', '""')}"`
}

function toCsv(rows, source) {
  if (source === 'ask_me') {
    const headers = ['name', 'email', 'message', 'received_at']
    const lines = rows.map((row) => [
      row.name,
      row.email,
      row.message,
      row.source_date,
    ].map(csvCell).join(','))
    return [headers.join(','), ...lines].join('\r\n')
  }
  const headers = ['email', 'source', 'country', 'postal_code', 'city', 'region', 'subscribed_at', 'updated_at']
  const lines = rows.map((row) => [
    row.email,
    source,
    row.country_code,
    row.postal_code,
    row.city,
    row.region,
    row.source_date,
    row.updated_at,
  ].map(csvCell).join(','))
  return [headers.join(','), ...lines].join('\r\n')
}

async function listSubscribers({ search, source, country, limit, offset }) {
  const pattern = `%${search}%`
  if (source === 'newsletter' || source === 'popup') {
    return sql`
      SELECT
        id, email, NULL::text AS country_code, postal_code,
        NULL::text AS city, NULL::text AS region,
        created_at, updated_at, created_at AS source_date
      FROM newsletter_subscribers
      WHERE (
        ${search} = ''
        OR email ILIKE ${pattern}
        OR COALESCE(postal_code, '') ILIKE ${pattern}
      )
      ORDER BY created_at DESC
      LIMIT ${limit}
      OFFSET ${offset}
    `
  }
  if (source === 'ask_me') {
    return sql`
      SELECT
        id, name, email, message,
        created_at, created_at AS updated_at, created_at AS source_date
      FROM ask_me_messages
      WHERE (
        ${search} = ''
        OR name ILIKE ${pattern}
        OR email ILIKE ${pattern}
        OR message ILIKE ${pattern}
      )
      ORDER BY created_at DESC
      LIMIT ${limit}
      OFFSET ${offset}
    `
  }
  return sql`
    SELECT
      id, email, country_code, postal_code, city, region,
      created_at, updated_at, created_at AS source_date
    FROM city_requests
    WHERE (
      ${search} = ''
      OR email ILIKE ${pattern}
      OR city ILIKE ${pattern}
      OR postal_code ILIKE ${pattern}
      OR COALESCE(region, '') ILIKE ${pattern}
    )
      AND (${country} = '' OR country_code = ${country})
    ORDER BY created_at DESC
    LIMIT ${limit}
    OFFSET ${offset}
  `
}

async function countSubscribers({ search, source, country }) {
  const pattern = `%${search}%`
  if (source === 'newsletter' || source === 'popup') {
    return sql`
      SELECT count(*)::int AS count
      FROM newsletter_subscribers
      WHERE (
        ${search} = ''
        OR email ILIKE ${pattern}
        OR COALESCE(postal_code, '') ILIKE ${pattern}
      )
    `
  }
  if (source === 'ask_me') {
    return sql`
      SELECT count(*)::int AS count
      FROM ask_me_messages
      WHERE (
        ${search} = ''
        OR name ILIKE ${pattern}
        OR email ILIKE ${pattern}
        OR message ILIKE ${pattern}
      )
    `
  }
  return sql`
    SELECT count(*)::int AS count
    FROM city_requests
    WHERE (
      ${search} = ''
      OR email ILIKE ${pattern}
      OR city ILIKE ${pattern}
      OR postal_code ILIKE ${pattern}
      OR COALESCE(region, '') ILIKE ${pattern}
    )
      AND (${country} = '' OR country_code = ${country})
  `
}

export default async function handler(req, res) {
  try {
    await ensureSubscribersTables()

    if (req.method === 'POST') {
      const body = readBody(req)

      // Honeypot: return success so bots cannot tune their payload.
      if (clean(body.company, 200)) return res.status(200).json({ ok: true })

      const email = clean(body.email, 254).toLowerCase()
      const source = clean(body.source, 30)
      const countryCode = clean(body.countryCode, 2).toUpperCase()
      const postalCode = clean(body.postalCode, 12).toUpperCase()
      const city = clean(body.city, 120)
      const region = clean(body.region, 120)
      const name = clean(body.name, 120)
      const message = clean(body.message, 5000)

      if (!EMAIL_RE.test(email) || !SOURCES.has(source)) {
        return res.status(400).json({ error: 'Adresse email ou source invalide.' })
      }
      if ((source === 'newsletter' || source === 'popup') && !POSTAL_CODE_RE.test(postalCode)) {
        return res.status(400).json({ error: 'Code postal invalide.' })
      }
      if (source === 'ask_city') {
        if (!COUNTRIES.has(countryCode) || !postalCode || !city) {
          return res.status(400).json({ error: 'Choisis une ville valide.' })
        }
      }
      if (source === 'ask_me' && (!name || !message)) {
        return res.status(400).json({ error: 'Nom ou message manquant.' })
      }

      if (source === 'newsletter' || source === 'popup') {
        await sql`
          INSERT INTO newsletter_subscribers (email, postal_code)
          VALUES (${email}, ${postalCode})
          ON CONFLICT (email) DO UPDATE SET
            postal_code = EXCLUDED.postal_code,
            updated_at = now()
        `
      } else if (source === 'ask_city') {
        await sql`
          INSERT INTO city_requests (email, country_code, postal_code, city, region)
          VALUES (${email}, ${countryCode}, ${postalCode}, ${city}, ${region || null})
          ON CONFLICT (email) DO UPDATE SET
            country_code = EXCLUDED.country_code,
            postal_code = EXCLUDED.postal_code,
            city = EXCLUDED.city,
            region = EXCLUDED.region,
            updated_at = now()
        `
      } else {
        await sql`
          INSERT INTO ask_me_messages (name, email, message)
          VALUES (${name}, ${email}, ${message})
        `
      }

      return res.status(200).json({ ok: true })
    }

    if (req.method === 'GET') {
      if (!isAuthed(req)) {
        return res.status(401).json({ error: 'Mot de passe invalide.' })
      }

      const source = clean(one(req.query?.source), 30)
      if (!SOURCES.has(source)) {
        return res.status(400).json({ error: 'Source invalide.' })
      }

      const search = clean(one(req.query?.search), 120)
      const rawCountry = clean(one(req.query?.country), 2).toUpperCase()
      const country = COUNTRIES.has(rawCountry) ? rawCountry : ''
      const format = clean(one(req.query?.format), 10)

      if (format === 'csv') {
        const rows = await listSubscribers({ search, source, country, limit: 10000, offset: 0 })
        const csv = toCsv(rows, source)
        res.setHeader('Content-Type', 'text/csv; charset=utf-8')
        res.setHeader('Content-Disposition', `attachment; filename="${source}-data.csv"`)
        return res.status(200).send(`\uFEFF${csv}`)
      }

      const page = Math.max(1, Number.parseInt(one(req.query?.page, '1'), 10) || 1)
      const pageSize = Math.min(100, Math.max(10, Number.parseInt(one(req.query?.pageSize, '25'), 10) || 25))
      const offset = (page - 1) * pageSize

      const [rows, countRows] = await Promise.all([
        listSubscribers({ search, source, country, limit: pageSize, offset }),
        countSubscribers({ search, source, country }),
      ])

      return res.status(200).json({
        subscribers: rows,
        total: countRows[0]?.count || 0,
        page,
        pageSize,
      })
    }

    res.setHeader('Allow', 'GET, POST')
    return res.status(405).json({ error: 'Method not allowed' })
  } catch (err) {
    return res.status(500).json({ error: String(err?.message || err) })
  }
}
