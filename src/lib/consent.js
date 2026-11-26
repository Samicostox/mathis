// Consentement cookies + pixel Meta.
// Le script Meta (connect.facebook.net) n'est chargé qu'après "Accepter",
// ou dès l'arrivée si le visiteur avait accepté lors d'une visite précédente.

export const META_PIXEL_ID = '1043611915431687'

const CONSENT_KEY = 'mc_consent'
const OPEN_EVENT = 'mc:manage-cookies'
const CHANGE_EVENT = 'mc:consent-change'

// ---------- Stockage du choix (6 mois, refus compris) ----------

function expiryDate() {
  const d = new Date()
  d.setMonth(d.getMonth() + 6)
  return d
}

function readCookie(name) {
  try {
    const m = document.cookie.match(new RegExp('(?:^|; )' + name + '=([^;]*)'))
    return m ? decodeURIComponent(m[1]) : null
  } catch { return null }
}

// Renvoie 'granted', 'denied' ou null (pas encore de choix / choix expiré).
export function getConsent() {
  const fromCookie = readCookie(CONSENT_KEY)
  if (fromCookie === 'granted' || fromCookie === 'denied') return fromCookie
  // Secours si les cookies sont bloqués : localStorage avec date d'expiration.
  try {
    const raw = localStorage.getItem(CONSENT_KEY)
    if (!raw) return null
    const { value, expires } = JSON.parse(raw)
    if ((value === 'granted' || value === 'denied') && Date.now() < expires) return value
    localStorage.removeItem(CONSENT_KEY)
  } catch {}
  return null
}

function saveConsent(value) {
  const exp = expiryDate()
  const secure = location.protocol === 'https:' ? '; Secure' : ''
  try {
    document.cookie = `${CONSENT_KEY}=${value}; expires=${exp.toUTCString()}; path=/; SameSite=Lax${secure}`
  } catch {}
  try {
    localStorage.setItem(CONSENT_KEY, JSON.stringify({ value, expires: exp.getTime() }))
  } catch {}
}

// ---------- Pixel Meta ----------

let pixelLoaded = false
let pageViewSent = false

function loadPixel() {
  if (pixelLoaded || window.fbq) { pixelLoaded = true; return }
  pixelLoaded = true
  /* eslint-disable */
  !function(f,b,e,v,n,t,s)
  {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
  n.callMethod.apply(n,arguments):n.queue.push(arguments)};
  if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
  n.queue=[];t=b.createElement(e);t.async=!0;
  t.src=v;s=b.getElementsByTagName(e)[0];
  s.parentNode.insertBefore(t,s)}(window, document,'script',
  'https://connect.facebook.net/en_US/fbevents.js');
  /* eslint-enable */
  // Désactive les événements automatiques de Meta (ex. SubscribedButtonClick) :
  // seuls PageView et ClicBilletterie sont envoyés.
  window.fbq('set', 'autoConfig', false, META_PIXEL_ID)
  window.fbq('init', META_PIXEL_ID)
}

function startPixel() {
  if (!pixelLoaded) {
    loadPixel()
  } else if (window.fbq) {
    // Le pixel était déjà chargé sur cette page puis l'accord a été retiré.
    window.fbq('consent', 'grant')
  }
  if (!pageViewSent && window.fbq) {
    window.fbq('track', 'PageView')
    pageViewSent = true
  }
}

// Supprime les cookies Meta déposés sur notre domaine (_fbp, _fbc).
function deleteMetaCookies() {
  const host = location.hostname
  const parts = host.split('.')
  const domains = ['', host, '.' + host]
  // Domaine "racine" (ex. .mathischarbonnier.fr depuis www.mathischarbonnier.fr)
  for (let i = 1; i < parts.length - 1; i++) {
    const d = parts.slice(i).join('.')
    domains.push(d, '.' + d)
  }
  for (const name of ['_fbp', '_fbc']) {
    for (const d of domains) {
      const domainAttr = d ? `; domain=${d}` : ''
      document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/${domainAttr}`
    }
  }
}

function stopPixel() {
  if (window.fbq) window.fbq('consent', 'revoke')
  deleteMetaCookies()
}

// ---------- API publique ----------

export function setConsent(value) {
  saveConsent(value)
  if (value === 'granted') startPixel()
  else stopPixel()
  window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: value }))
}

export function openCookieSettings() {
  window.dispatchEvent(new Event(OPEN_EVENT))
}

export const CONSENT_EVENTS = { OPEN_EVENT, CHANGE_EVENT }

// Événement "ClicBilletterie" : délégation sur le document, donc fonctionne
// aussi pour les dates générées dynamiquement depuis le back-office.
// Chaque ligne de date porte data-billetterie-ville / data-billetterie-date.
function onTicketClick(e) {
  if (getConsent() !== 'granted' || !window.fbq) return
  const link = e.target.closest && e.target.closest('a[href]')
  if (!link) return
  const row = link.closest('[data-billetterie-ville]')
  if (!row) return

  window.fbq('trackCustom', 'ClicBilletterie', {
    ville: row.getAttribute('data-billetterie-ville'),
    date: row.getAttribute('data-billetterie-date'),
  })

  // Lien dans le même onglet : on laisse ~300 ms à l'événement pour partir.
  const newTab = link.target === '_blank'
  const modified = e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey
  const href = link.getAttribute('href')
  if (!newTab && !modified && !e.defaultPrevented && href && !href.startsWith('#')) {
    e.preventDefault()
    setTimeout(() => { window.location.href = link.href }, 300)
  }
}

let initialized = false
export function initConsent() {
  if (initialized) return
  initialized = true
  if (getConsent() === 'granted') startPixel()
  document.addEventListener('click', onTicketClick)
}
