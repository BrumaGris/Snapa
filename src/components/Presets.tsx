import type { ReactNode } from 'react'
import portrait from '../assets/choose/Choose-img-4-desktop.webp'
import './Presets.css'

export function Presets({ children }: { children?: ReactNode }) {
  return (
    <section className="Presets" aria-labelledby="Presets-heading">
      <div className="Presets-top">
        <p className="Presets-top-left">
          More space for detail, faces, and
          <br className="Presets-desktop-break" /> atmosphere in every
          photograph.
        </p>
        <p className="Presets-top-right">
          Natural tones and balanced contrast that stay vivid over time.
        </p>
      </div>

      <h2 className="Presets-title" id="Presets-heading">
        <span>Presets</span>
        <span>that shape your image</span>
      </h2>

      {children ?? (
        <figure className="Presets-card">
          <img
            className="Presets-photo"
            src={portrait}
            alt="Portrait among red flowers"
            width="1920"
            height="1080"
            loading="lazy"
          />
          <figcaption className="Presets-card-bottom">
            <span className="Presets-card-date">April 2026</span>
            <span className="Presets-card-city">Italy</span>
          </figcaption>
        </figure>
      )}

      <div className="Presets-bottom">
        <p className="Presets-bottom-left">
          Thick, tactile paper designed
          <br className="Presets-desktop-break" /> to feel as good as it looks.
        </p>
        <p className="Presets-bottom-right">
          A real photograph you can hold,
          <br className="Presets-desktop-break" /> keep, and share.
        </p>
      </div>
    </section>
  )
}
