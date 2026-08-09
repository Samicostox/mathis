export async function subscribeEmail(payload) {
  const response = await fetch('/api/subscribers', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new Error(data.error || 'Impossible d’enregistrer ton email pour le moment.')
  }
  return data
}

export async function lookupPostal(country, postal, signal) {
  const params = new URLSearchParams({ country, postal })
  const response = await fetch(`/api/postal?${params}`, { signal })
  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new Error(data.error || 'Recherche de ville indisponible.')
  }
  return data.suggestions || []
}
