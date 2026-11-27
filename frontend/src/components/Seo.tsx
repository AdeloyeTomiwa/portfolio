import { Helmet } from 'react-helmet-async'

import { absoluteUrl, DEFAULT_OG_IMAGE, SITE_NAME, SITE_URL } from '@/lib/site'

interface SeoProps {
  /** Full page title, e.g. "EK-Hub Speakers · Oluwatomiwa Adeloye". */
  title: string
  description: string
  /** Site path for the canonical URL, e.g. "/" or "/projects/ek-hub-speakers". */
  path: string
  /** Absolute URL or path; defaults to the 1200×630 og-image.png. */
  image?: string | null
  type?: 'website' | 'article' | 'profile'
  noindex?: boolean
  /** Structured data (schema.org), rendered as JSON-LD. */
  jsonLd?: Record<string, unknown>
}

/** Per-page SEO (PRD FR-12): title, description, canonical, Open Graph, Twitter card, JSON-LD. */
export function Seo({
  title,
  description,
  path,
  image,
  type = 'website',
  noindex,
  jsonLd,
}: SeoProps) {
  const url = `${SITE_URL}${path}`
  const ogImage = absoluteUrl(image || DEFAULT_OG_IMAGE)
  const isDefaultImage = !image

  return (
    <Helmet>
      <title>{title}</title>
      <meta name="description" content={description} />
      <link rel="canonical" href={url} />
      {noindex && <meta name="robots" content="noindex" />}

      <meta property="og:site_name" content={SITE_NAME} />
      <meta property="og:locale" content="en_NG" />
      <meta property="og:type" content={type} />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:url" content={url} />
      <meta property="og:image" content={ogImage} />
      {isDefaultImage && <meta property="og:image:width" content="1200" />}
      {isDefaultImage && <meta property="og:image:height" content="630" />}
      <meta property="og:image:alt" content={title} />

      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={ogImage} />

      {jsonLd && <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>}
    </Helmet>
  )
}
