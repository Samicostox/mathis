import { Helmet } from 'react-helmet-async'
import { useConfig } from '../config/ConfigContext'

export default function Seo() {
  const { seo, hero } = useConfig()

  const title       = seo?.title       || `${hero?.firstName || 'Mathis'} ${hero?.lastName || 'Charbonnier'} — Humoriste`
  const description = seo?.description || 'Site officiel. Dates de tournée, billetterie, vidéos, contact booking.'
  const canonical   = seo?.canonicalUrl || ''
  const ogImage     = seo?.ogImage      || ''
  const twitter     = seo?.twitterHandle || ''

  return (
    <Helmet>
      {/* Primary */}
      <title>{title}</title>
      <meta name="description" content={description} />
      {canonical && <link rel="canonical" href={canonical} />}

      {/* Open Graph (Facebook, WhatsApp, LinkedIn…) */}
      <meta property="og:type"        content="website" />
      <meta property="og:title"       content={title} />
      <meta property="og:description" content={description} />
      {canonical && <meta property="og:url" content={canonical} />}
      {ogImage   && <meta property="og:image" content={ogImage} />}
      {ogImage   && <meta property="og:image:width"  content="1200" />}
      {ogImage   && <meta property="og:image:height" content="630" />}

      {/* Twitter / X card */}
      <meta name="twitter:card"        content={ogImage ? 'summary_large_image' : 'summary'} />
      <meta name="twitter:title"       content={title} />
      <meta name="twitter:description" content={description} />
      {twitter && <meta name="twitter:site"    content={twitter} />}
      {twitter && <meta name="twitter:creator" content={twitter} />}
      {ogImage && <meta name="twitter:image"   content={ogImage} />}

      {/* Mobile / PWA */}
      <meta name="theme-color" content="#0A0A0A" />
    </Helmet>
  )
}
