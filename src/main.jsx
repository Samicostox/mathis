import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HelmetProvider } from 'react-helmet-async'
import posthog from 'posthog-js'
import './index.css'
import App from './App.jsx'
import Admin from './admin/Admin.jsx'
import Legal from './components/Legal.jsx'
import Cookies from './components/Cookies.jsx'
import CookieBanner from './components/CookieBanner.jsx'
import { initConsent } from './lib/consent'
import { ConfigProvider } from './config/ConfigContext'

// Only run analytics on the public site, not in the admin or local dev
if (!window.location.pathname.startsWith('/admin') && import.meta.env.VITE_POSTHOG_KEY) {
  posthog.init(import.meta.env.VITE_POSTHOG_KEY, {
    api_host: import.meta.env.VITE_POSTHOG_HOST || 'https://eu.i.posthog.com',
    capture_pageview: true,
    capture_pageleave: true,
    persistence: 'localStorage+cookie',
  })
}

const pathname = window.location.pathname.replace(/\/$/, '')
const isAdmin = pathname === '/admin' || pathname.startsWith('/admin/')
const isLegal = pathname === '/mentions-legales'
const isCookies = pathname === '/cookies'

// Pixel Meta : chargé uniquement si le visiteur a déjà accepté (sinon après "Accepter")
if (!isAdmin) initConsent()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <HelmetProvider>
      <ConfigProvider>
        {isAdmin ? <Admin /> : isLegal ? <Legal /> : isCookies ? <Cookies /> : <App />}
        {!isAdmin && <CookieBanner />}
      </ConfigProvider>
    </HelmetProvider>
  </StrictMode>,
)
