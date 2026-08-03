import { Helmet } from 'react-helmet-async'

export default function Legal() {
  return (
    <div className="legal-page" style={{ minHeight: '100svh', background: 'var(--bg)', color: 'var(--fg)' }}>
      <Helmet>
        <title>Mentions légales — Mathis Charbonnier</title>
        <meta name="description" content="Mentions légales du site officiel de Mathis Charbonnier." />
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
        <div className="eyebrow" style={{ marginBottom: 20 }}>Informations légales</div>
        <h1 className="display" style={{ fontSize: 'clamp(48px, 9vw, 112px)', margin: '0 0 clamp(52px, 8vw, 96px)', lineHeight: 0.9 }}>
          Mentions<br /><span style={{ color: 'var(--accent)' }}>légales</span>
        </h1>

        <div className="legal-content">
          <section>
            <h2>Éditeur du site</h2>
            <p>Ce site est le site officiel de Mathis Charbonnier.</p>
            <p>Pour toute demande, utilisez la rubrique <a href="/#contact">Contact</a> du site.</p>
          </section>

          <section>
            <h2>Propriété intellectuelle</h2>
            <p>
              Les textes, photographies, vidéos, éléments graphiques, logos et autres contenus présents sur ce site
              sont protégés par le droit de la propriété intellectuelle. Toute reproduction, représentation ou
              adaptation, totale ou partielle, nécessite une autorisation préalable.
            </p>
          </section>

          <section>
            <h2>Données et mesure d’audience</h2>
            <p>
              Le site peut utiliser un outil de mesure d’audience afin de comprendre son utilisation et d’améliorer
              son contenu. Selon la configuration active, cet outil peut enregistrer des informations dans le
              stockage local du navigateur ou au moyen de cookies.
            </p>
          </section>

          <section>
            <h2>Responsabilité</h2>
            <p>
              Les informations publiées sont fournies à titre indicatif et peuvent être modifiées à tout moment.
              Les liens vers des sites externes relèvent de la responsabilité de leurs éditeurs respectifs.
            </p>
          </section>
        </div>
      </main>
    </div>
  )
}
