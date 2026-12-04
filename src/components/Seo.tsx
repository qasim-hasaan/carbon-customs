import { useLocation } from 'react-router'
import { images } from '../config/images'
import { siteConfig } from '../config/site'

/**
 * Per-page title, description, canonical and Open Graph tags. React 19 hoists these
 * into <head>. index.html holds the defaults that link-preview bots (which do not run JS) see.
 */
export function Seo({ title, description, image = images.showroomInterior.src, noindex }: { title?: string; description: string; image?: string; noindex?: boolean }) {
  const { pathname } = useLocation()
  const full = title ? `${title} | ${siteConfig.name}` : `${siteConfig.name} | Showroom, Workshop and Custom Builds`
  const url = siteConfig.siteUrl + pathname
  return (
    <>
      <title>{full}</title>
      <meta name="description" content={description} />
      {noindex ? <meta name="robots" content="noindex" /> : <link rel="canonical" href={url} />}
      <meta property="og:title" content={full} />
      <meta property="og:description" content={description} />
      <meta property="og:url" content={url} />
      <meta property="og:image" content={siteConfig.siteUrl + image} />
    </>
  )
}
