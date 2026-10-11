import { neon } from '@neondatabase/serverless'

const connectionString =
  process.env.DATABASE_URL ||
  process.env.POSTGRES_URL ||
  process.env.DATABASE_URL_UNPOOLED

export const sql = neon(connectionString)

// Lazily ensure the single-row config table exists.
let ensured = false
export async function ensureTable() {
  if (ensured) return
  await sql`
    CREATE TABLE IF NOT EXISTS site_config (
      id INT PRIMARY KEY,
      data JSONB NOT NULL,
      updated_at TIMESTAMPTZ DEFAULT now()
    )
  `
  ensured = true
}

let subscribersEnsured = false
export async function ensureSubscribersTables() {
  if (subscribersEnsured) return

  // Keep the legacy table so existing subscriptions can be migrated safely.
  await sql`
    CREATE TABLE IF NOT EXISTS email_subscribers (
      id BIGSERIAL PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      sources TEXT[] NOT NULL DEFAULT '{}',
      source_dates JSONB NOT NULL DEFAULT '{}',
      country_code TEXT,
      postal_code TEXT,
      city TEXT,
      region TEXT,
      consent_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `

  await sql`
    CREATE TABLE IF NOT EXISTS newsletter_subscribers (
      id BIGSERIAL PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      postal_code TEXT,
      consent_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `
  await sql`
    ALTER TABLE newsletter_subscribers
    ADD COLUMN IF NOT EXISTS postal_code TEXT
  `
  await sql`
    CREATE TABLE IF NOT EXISTS popup_subscribers (
      id BIGSERIAL PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      consent_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `
  await sql`
    CREATE TABLE IF NOT EXISTS city_requests (
      id BIGSERIAL PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      country_code TEXT NOT NULL,
      postal_code TEXT NOT NULL,
      city TEXT NOT NULL,
      region TEXT,
      consent_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `
  await sql`
    CREATE TABLE IF NOT EXISTS ask_me_messages (
      id BIGSERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      message TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `

  // Idempotently copy subscriptions collected before the tables were split.
  await sql`
    INSERT INTO newsletter_subscribers (email, consent_at, created_at, updated_at)
    SELECT
      email,
      COALESCE((source_dates ->> 'newsletter')::timestamptz, consent_at),
      COALESCE((source_dates ->> 'newsletter')::timestamptz, created_at),
      updated_at
    FROM email_subscribers
    WHERE 'newsletter' = ANY(sources)
    ON CONFLICT (email) DO NOTHING
  `
  await sql`
    INSERT INTO popup_subscribers (email, consent_at, created_at, updated_at)
    SELECT
      email,
      COALESCE((source_dates ->> 'popup')::timestamptz, consent_at),
      COALESCE((source_dates ->> 'popup')::timestamptz, created_at),
      updated_at
    FROM email_subscribers
    WHERE 'popup' = ANY(sources)
    ON CONFLICT (email) DO NOTHING
  `
  await sql`
    INSERT INTO newsletter_subscribers (email, consent_at, created_at, updated_at)
    SELECT email, consent_at, created_at, updated_at
    FROM popup_subscribers
    ON CONFLICT (email) DO UPDATE SET
      updated_at = GREATEST(newsletter_subscribers.updated_at, EXCLUDED.updated_at)
  `
  await sql`
    INSERT INTO city_requests (
      email, country_code, postal_code, city, region, consent_at, created_at, updated_at
    )
    SELECT
      email,
      country_code,
      postal_code,
      city,
      region,
      COALESCE((source_dates ->> 'ask_city')::timestamptz, consent_at),
      COALESCE((source_dates ->> 'ask_city')::timestamptz, created_at),
      updated_at
    FROM email_subscribers
    WHERE 'ask_city' = ANY(sources)
      AND country_code IS NOT NULL
      AND postal_code IS NOT NULL
      AND city IS NOT NULL
    ON CONFLICT (email) DO NOTHING
  `

  await sql`
    CREATE INDEX IF NOT EXISTS newsletter_subscribers_created_at_idx
    ON newsletter_subscribers (created_at DESC)
  `
  await sql`
    CREATE INDEX IF NOT EXISTS popup_subscribers_created_at_idx
    ON popup_subscribers (created_at DESC)
  `
  await sql`
    CREATE INDEX IF NOT EXISTS city_requests_created_at_idx
    ON city_requests (created_at DESC)
  `
  await sql`
    CREATE INDEX IF NOT EXISTS ask_me_messages_created_at_idx
    ON ask_me_messages (created_at DESC)
  `
  subscribersEnsured = true
}

// Returns true if the request carries the correct admin password.
export function isAuthed(req) {
  const expected = process.env.ADMIN_PASSWORD
  if (!expected) return false
  const got = req.headers['x-admin-password']
  return typeof got === 'string' && got.length > 0 && got === expected
}

export function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body
  if (typeof req.body === 'string' && req.body.length) {
    try { return JSON.parse(req.body) } catch { return {} }
  }
  return {}
}
