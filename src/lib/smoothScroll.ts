import type Lenis from 'lenis'

// The slider uses the same scroll driver as the rest of the page for clicks.
export const smoothScroll: { current: Lenis | null } = { current: null }
