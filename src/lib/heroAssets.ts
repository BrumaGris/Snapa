// Use the supplied WebP photos and SVG logo without bundling duplicate PNGs.
// Vite resolves URLs for both localhost and GitHub Pages.
const artwork = import.meta.glob<string>('../assets/hero/*.{webp,svg}', {
  eager: true,
  query: '?url',
  import: 'default',
})

function asset(name: string, extensions: string[]) {
  for (const extension of extensions) {
    const url = artwork[`../assets/hero/${name}.${extension}`]
    if (url) return url
  }
  return undefined
}

const photoFormats = ['webp']

export const heroAssets = {
  desktop: asset('hero-desktop', photoFormats),
  tablet: asset('hero-tablet', photoFormats),
  mobile: asset('hero-mobile', photoFormats),
  logo: asset('hero-logo', ['svg']),
}
