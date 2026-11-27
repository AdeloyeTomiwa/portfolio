/** Responsive image sources: smaller files for small screens, modern formats (WebP/AVIF). */

export interface ImageSources {
  src: string
  srcSet?: string
}

const PLACEHOLDER = '/me.jpg'

/**
 * - The bundled placeholder photo -> pre-made WebP variants (public/me-320.webp, me-640.webp).
 * - Cloudinary images -> resized on the fly (w_*, c_limit) with f_auto,q_auto, so browsers
 *   get AVIF/WebP at the width they need.
 * - Anything else (local dev uploads) is used as-is.
 */
export function responsiveImage(url: string, widths: number[]): ImageSources {
  if (url === PLACEHOLDER) {
    return { src: '/me-640.webp', srcSet: '/me-320.webp 320w, /me-640.webp 640w' }
  }
  if (url.includes('/image/upload/')) {
    const at = (w: number) =>
      url.replace(
        /\/image\/upload\/(?:f_auto,q_auto\/)?/,
        `/image/upload/f_auto,q_auto,c_limit,w_${w}/`,
      )
    const sorted = [...widths].sort((a, b) => a - b)
    return {
      src: at(sorted[sorted.length - 1] ?? 800),
      srcSet: sorted.map((w) => `${at(w)} ${w}w`).join(', '),
    }
  }
  return { src: url }
}
