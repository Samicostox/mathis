import { Helmet } from 'react-helmet-async'
import { openCookieSettings } from '../lib/consent'

export default function Cookies() {
  return (
    <div className="legal-page" style={{ minHeight: '100svh', background: 'var(--bg)', color: 'var(--fg)' }}>
      <Helmet>
        <title>Cookies — Mathis Charbonnier</title>
        <meta name="description" content="Cookies du pixel Meta sur le site officiel de Mathis Charbonnier." />
      </Helmet>

      <header style={{ borderBottom: '1px solid var(--line)' }}>
        <div className="flex items-center justify-between gap-6" style={{ maxWidth: 'var(--container)', margin: '0 auto', padding: '22px var(--pad-x)' }}>
          <a href="/" className="mono-ish" style={{ color: 'var(--fg)', fontSize: 14, fontWeight: 600 }}>
            Mathis<span style={{ color: 'var(--accent)' }}>·</span>Charbonnier
          </a>
          <a href="/" className="mono-ish hover-line" style={{ color: 'var(--fg-dim)', fontSize: 12, letterSpacing: '0.12em', textTransform: 'uppercase' }}>
            Retour au site
          </a>
        </div>
      </header>

      <main style={{ maxWidth: 900, margin: '0 auto', padding: 'clamp(64px, 10vw, 140px) var(--pad-x)' }}>
        <div className="eyebrow" style={{ marginBottom: 20 }}>Pixel Meta</div>
        <h1 className="display" style={{ fontSize: 'clamp(48px, 9vw, 112px)', margin: '0 0 clamp(52px, 8vw, 96px)', lineHeight: 0.9 }}>
          <span style={{ color: 'var(--accent)' }}>Cookies</span>
        </h1>

        <div className="legal-content">
          <section>
            <h2>Cookies déposés après acceptation</h2>
            <p>Si tu cliques sur « Accepter », le pixel Meta est chargé et dépose les cookies suivants sur ce site :</p>
            <ul className="legal-list">
              <li><strong>_fbp</strong> : identifie ton navigateur pour Meta. Durée : 90 jours.</li>
              <li><strong>_fbc</strong> : enregistre le clic sur le lien Facebook ou Instagram (par exemple une publicité) qui t'a amené sur le site. Déposé uniquement si tu arrives par un tel lien. Durée : 90 jours.</li>
            </ul>
            <p>Si tu es connecté à Facebook ou Instagram dans ton navigateur, Meta peut aussi lire ou déposer ses propres cookies sur ses domaines (facebook.com).</p>
            <p>Si tu refuses, le pixel Meta n'est pas chargé et aucun de ces cookies n'est déposé.</p>
          </section>

          <section>
            <h2>Finalité</h2>
            <p>Mesurer les visites et l'efficacité de mes publicités, et cibler mes publicités sur Instagram et Facebook.</p>
          </section>

          <section>
            <h2>Destinataire</h2>
            <p>Meta Platforms Ireland.</p>
          </section>

          <section>
            <h2>Responsable</h2>
            <p>SURPLACE — <a href="mailto:contact@surplaceprod.fr">contact@surplaceprod.fr</a></p>
          </section>

          <section>
            <h2>Ton choix</h2>
            <p>Ton choix (acceptation ou refus) est conservé 6 mois. Tu peux le modifier à tout moment avec le lien « Gérer les cookies » en bas du site ou ici :</p>
            <p>
              <button type="button" className="cookie-manage-link" onClick={openCookieSettings}>Gérer les cookies</button>
            </p>
          </section>
        </div>
      </main>
    </div>
  )
}
