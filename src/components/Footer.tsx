import { useRef, type MouseEvent } from 'react'
import logo from '../assets/hero/hero-logo.svg'
import { useFooterScroll } from '../lib/useFooterScroll'
import './Footer.css'

// Optional until the three rendered backgrounds are placed in assets/footer.
// Vite picks up new files automatically during local development and at build.
const images = import.meta.glob<string>('../assets/footer/Footer-bg-*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
})
const desktopImage = images['../assets/footer/Footer-bg-desktop.webp']
const tabletImage =
  images['../assets/footer/Footer-bg-tablet.webp'] ?? desktopImage
const mobileImage =
  images['../assets/footer/Footer-bg-mobile.webp'] ?? tabletImage

const menu = [
  { label: 'Camera', href: '#slider' },
  { label: 'Prints', href: '#big-print' },
  { label: 'Presets', href: '#choose' },
  { label: 'Mobile App', href: '#steps' },
  { label: 'Order', href: '' },
] as const

export function Footer({ onOrder }: { onOrder: () => void }) {
  const stageRef = useRef<HTMLElement>(null)
  useFooterScroll(stageRef)

  const onPopup = (event: MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault()
    onOrder()
  }

  return (
    <footer className="Footer" aria-label="Footer" ref={stageRef}>
      {mobileImage && (
        <picture className="Footer-bg">
          <source
            media="(min-width: 62rem)"
            srcSet={desktopImage ?? tabletImage ?? mobileImage}
          />
          <source
            media="(min-width: 30.0625rem)"
            srcSet={tabletImage ?? mobileImage}
          />
          <img src={mobileImage} alt="" width="1920" height="1080" />
        </picture>
      )}
      <div className="Footer-overlay" aria-hidden="true" />

      <h2 className="Footer-title">
        <button
          className="Footer-title-button"
          type="button"
          onClick={onOrder}
          aria-haspopup="dialog"
        >
          <span className="Footer-title-mobile">
            Make <br />
            Moments Physical
          </span>
          <span className="Footer-title-tablet">
            Make <br />
            Moments Physical
          </span>
          <span className="Footer-title-desktop">Make Moments Physical</span>
        </button>
        <span className="Footer-title-layer" aria-hidden="true" />
      </h2>

      <div className="Footer-content">
        <nav className="Footer-menu" aria-label="Footer menu">
          <p className="Footer-menu-title">Menu</p>
          <span className="Footer-menu-rule" aria-hidden="true" />
          <ul className="Footer-menu-nav">
            {menu.map((item) => (
              <li className="Footer-link-big" key={item.label}>
                <span className="Footer-link-mask" aria-hidden="true">
                  <span className="Footer-link-ink">{item.label}</span>
                </span>
                <a
                  href={item.href || '#order'}
                  onClick={item.label === 'Order' ? onPopup : undefined}
                  aria-haspopup={item.label === 'Order' ? 'dialog' : undefined}
                >
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="Footer-logo-wrap">
          <span className="Footer-logo-rule" aria-hidden="true" />
          <img
            className="Footer-logo"
            src={logo}
            alt="Snapa"
            width="41"
            height="31"
          />
        </div>

        <div className="Footer-text-wrap">
          <span className="Footer-text-rule" aria-hidden="true" />
          <p className="Footer-text">
            <span className="Footer-text-source">
              More space, more detail, and more meaning in every photograph you
              print.
            </span>
            <span className="Footer-text-layer" aria-hidden="true" />
          </p>
        </div>

        <div className="Footer-social-wrap">
          <p className="Footer-social-title">Social media</p>
          <ul className="Footer-social-links">
            <li className="Footer-link-small">
              <a href="https://instagram.com">Instagram</a>
            </li>
            <li className="Footer-link-small">
              <a href="https://linkedin.com">LinkedIn</a>
            </li>
          </ul>
        </div>

        <div className="Footer-email-wrap">
          <p className="Footer-email-title">Contact</p>
          <a className="Footer-link-small" href="mailto:hello@snapa.io">
            hello@snapa.io
          </a>
        </div>

        <div className="Footer-location">
          <p className="Footer-location-title">Location x Time</p>
          <div className="Footer-location-list">
            <p className="Footer-time">09:49:47 AM</p>
            <p className="Footer-address">807 S Los Angeles St</p>
          </div>
        </div>
      </div>
    </footer>
  )
}
