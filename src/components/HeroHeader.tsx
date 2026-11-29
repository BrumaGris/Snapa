import { heroAssets } from '../lib/heroAssets'

export function HeroHeader({ onOrder }: { onOrder: () => void }) {
  return (
    <header className="Hero-top">
      <div className="Hero-top-right">
        {/* Original SVG from Figma; retain a fallback if artwork is removed. */}
        <div className="Hero-logo" aria-label="Snapa">
          {heroAssets.logo ? (
            <img src={heroAssets.logo} width="41" height="31" alt="" />
          ) : (
            <span className="Hero-logo-fallback" aria-hidden="true">
              Snapa
            </span>
          )}
        </div>
        <button
          className="Button"
          type="button"
          onClick={onOrder}
          aria-haspopup="dialog"
        >
          <span className="Label">Order</span>
        </button>
      </div>
    </header>
  )
}
