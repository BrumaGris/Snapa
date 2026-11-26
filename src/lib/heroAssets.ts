// Optional until the original Figma artwork is available. Vite bundles these
// URLs with the correct base path for both localhost and GitHub Pages.
const artwork = import.meta.glob<string>(
  '../assets/hero/*.{avif,webp,png,jpg,jpeg,svg}',
  { eager: true, query: '?url', import: 'default' },
)

function asset(name: string, extensions: string[]) {
  for (const extension of extensions) {
    const url = artwork[`../assets/hero/${name}.${extension}`]
    if (url) return url
  }
  return undefined
}

const photoFormats = ['avif', 'webp', 'png', 'jpg', 'jpeg']

export const heroAssets = {
  desktop: asset('hero-desktop', photoFormats),
  tablet: asset('hero-tablet', photoFormats),
  mobile: asset('hero-mobile', photoFormats),
  logo: asset('hero-logo', ['svg']),
}
