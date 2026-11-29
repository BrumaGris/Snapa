import { useRef } from 'react'
import { useHeroReveal } from '../lib/useHeroReveal'
import { HeroHeader } from './HeroHeader'
import { HeroMedia } from './HeroMedia'
import './Hero.css'

export function Hero({
  introReady,
  restored = false,
  onOrder,
}: {
  introReady: boolean
  restored?: boolean
  onOrder: () => void
}) {
  const heroRef = useRef<HTMLElement>(null)
  useHeroReveal(heroRef, introReady && !restored)

  return (
    <section
      className="Hero"
      aria-labelledby="hero-title"
      ref={heroRef}
      data-intro-phase={
        introReady ? (restored ? 'done' : 'revealing') : 'waiting'
      }
    >
      <HeroMedia />
      <HeroHeader onOrder={onOrder} />

      <p className="Hero-Snapa Snapa-wordmark">Snapa</p>

      <div className="Hero-bottom">
        <h1 className="Hero-title" id="hero-title" data-reveal-lines>
          <span className="Hero-text-source">
            <span className="Hero-title-row">A modern instant camera with</span>{' '}
            <br className="Hero-title-break" />
            <span className="Hero-title-row">
              clean design, a high-quality display,
            </span>{' '}
            <br className="Hero-title-break" />
            <span className="Hero-title-row">
              large-format prints, creative presets
            </span>
          </span>
        </h1>

        <div className="Hero-sub-wrap">
          <p className="Hero-sub-left" data-reveal-lines>
            <span className="Hero-text-source">
              Instant Large Prints
              <br />
              with Rich Details
            </span>
          </p>
          <p className="Hero-sub-right" data-reveal-lines>
            <span className="Hero-text-source">
              Ergonomic Design Made
              <br />
              for Comfortable Shooting
            </span>
          </p>
        </div>
      </div>
    </section>
  )
}
