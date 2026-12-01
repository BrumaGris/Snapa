import { useRef } from 'react'
import fallbackImage from '../assets/slider/Slider-Img-4.webp'
import { useBigPrintScroll } from '../lib/useBigPrintScroll'
import './BigPrint.css'

// Each export is optional until the matching image is placed in assets/bigprint.
// Vite picks up new files automatically during local development and at build time.
const images = import.meta.glob<string>('../assets/bigprint/BigPrint-*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
})
const desktopImage =
  images['../assets/bigprint/BigPrint-desktop.webp'] ?? fallbackImage
const tabletImage =
  images['../assets/bigprint/BigPrint-tablet.webp'] ?? desktopImage
const mobileImage =
  images['../assets/bigprint/BigPrint-mobile.webp'] ?? tabletImage

export function BigPrint() {
  const stageRef = useRef<HTMLElement>(null)
  useBigPrintScroll(stageRef)

  return (
    <section
      className="BigPrint-stage"
      id="big-print"
      ref={stageRef}
      aria-labelledby="BigPrint-heading"
    >
      <div className="BigPrint-pin">
        <div className="BigPrint-layout">
          <div className="BigPrint-copy">
            <h2 className="BiggPrints-title" id="BigPrint-heading">
              <span className="BiggPrints-title-source">Bigg prints</span>
              <span className="BiggPrints-title-layer" aria-hidden="true" />
            </h2>

            <div className="BiggPrints-middle">
              <div className="BiggPrints-middle-top">
                <p className="BiggPrints-middle-title">Print size:</p>
                <p className="BiggPrints-middle-numbers" aria-label="3 by 4">
                  3<span aria-hidden="true">x</span>4
                </p>
              </div>
              <p className="BiggPrints-middle-sub">
                3 × 4 in Larger than most instant formats
              </p>
            </div>

            <p className="BiggPrints-text">
              <span className="BiggPrints-text-source">
                Snapa prints photos in a larger format than standard instant
                cameras. More space for faces, textures, and composition —
                without compressing the image.
              </span>
              <span className="BiggPrints-text-layer" aria-hidden="true" />
            </p>
          </div>

          <div className="BigPrint-right">
            <picture>
              <source media="(min-width: 62rem)" srcSet={desktopImage} />
              <source media="(min-width: 30.0625rem)" srcSet={tabletImage} />
              <img
                className="BigPrint-img"
                src={mobileImage}
                alt="Snapa camera and printed photographs on a rocky surface"
                width="915"
                height="1020"
                loading="lazy"
              />
            </picture>
          </div>
        </div>
      </div>
    </section>
  )
}
