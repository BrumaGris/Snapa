import { heroAssets } from '../lib/heroAssets'

export function HeroMedia() {
  const fallback = heroAssets.desktop ?? heroAssets.tablet ?? heroAssets.mobile

  // Do not request missing files or use a screenshot with baked-in UI as a photo.
  if (!fallback) return null

  return (
    <picture className="Hero-media">
      {heroAssets.mobile && (
        <source media="(max-width: 30rem)" srcSet={heroAssets.mobile} />
      )}
      {heroAssets.tablet && (
        <source media="(max-width: 61.9375rem)" srcSet={heroAssets.tablet} />
      )}
      <img
        className="Hero-image"
        src={fallback}
        alt="Snapa instant camera on rocks, illuminated by warm light"
        width="1920"
        height="1080"
        fetchPriority="high"
        onDragStart={(event) => {
          if (window.matchMedia('(min-width: 62rem)').matches) {
            event.preventDefault()
          }
        }}
      />
    </picture>
  )
}
