import {
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
  type RefObject,
} from 'react'
import logo from '../assets/hero/hero-logo.svg'
import { smoothScroll } from '../lib/smoothScroll'
import './Popup.css'

// Prefer user-supplied WebP exports; keep PNG for products not yet converted.
const files = import.meta.glob<string>(
  ['../assets/popup/*.{webp,png}', '!../assets/popup/Popup-background.png'],
  {
    eager: true,
    query: '?url',
    import: 'default',
  },
)
const image = (name: string) =>
  files[`../assets/popup/${name}.webp`] ?? files[`../assets/popup/${name}.png`]
const cameras = [
  { id: 'pearl', label: 'Pearl', price: 250, image: 'Popup-camera-pearl' },
  {
    id: 'black',
    label: 'Matte Black',
    price: 275,
    image: 'Popup-camera-matte-black',
  },
  {
    id: 'beige',
    label: 'Soft Beige',
    price: 275,
    image: 'Popup-camera-soft-beige',
  },
] as const
const accessories = [
  {
    id: 'paper',
    label: 'Extra Paper Pack',
    price: 25,
    image: 'Popup-extra-paper-pack',
  },
  {
    id: 'strap',
    label: 'Camera Strap',
    price: 50,
    image: 'Popup-camera-strap',
  },
  {
    id: 'case',
    label: 'Protective Case',
    price: 100,
    image: 'Popup-protective-case',
  },
] as const

// GSAP power3.inOut: 4t³ until the midpoint, then 1 - 4(1-t)³.
const power3InOut = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - 4 * (1 - t) ** 3

function ProductCard({
  item,
  kind,
  selected,
  onChange,
}: {
  item: (typeof cameras)[number] | (typeof accessories)[number]
  kind: 'radio' | 'checkbox'
  selected: boolean
  onChange: () => void
}) {
  const src = image(item.image)
  return (
    <label className="Popup-card" data-selected={selected || undefined}>
      <input
        className="Popup-card-input"
        type={kind}
        name={kind === 'radio' ? 'popup-camera' : `popup-${item.id}`}
        value={item.id}
        checked={selected}
        onChange={onChange}
        aria-label={`${item.label}, $${item.price}`}
      />
      <span className="Popup-card-title">
        {item.id === 'strap' ? (
          <>
            Camera <br className="Popup-card-mobile-break" />
            Strap
          </>
        ) : (
          item.label
        )}
      </span>
      {src && (
        <img className="Popup-card-img" src={src} alt="" loading="lazy" />
      )}
      <span className="Popup-card-price">${item.price}</span>
    </label>
  )
}

const fields = [
  { name: 'given-name', label: 'First Name', autoComplete: 'given-name' },
  { name: 'family-name', label: 'Last Name', autoComplete: 'family-name' },
  { name: 'tel', label: 'Phone', autoComplete: 'tel' },
  { name: 'country-name', label: 'Country', autoComplete: 'country-name' },
  { name: 'address-level2', label: 'City', autoComplete: 'address-level2' },
  { name: 'street-address', label: 'Address', autoComplete: 'street-address' },
] as const

export function Popup({
  onExited,
  returnFocus,
}: {
  onExited: () => void
  returnFocus: RefObject<HTMLElement | null>
}) {
  const popupRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const frame = useRef(0)
  const position = useRef(1)
  const closing = useRef(false)
  const [camera, setCamera] = useState<(typeof cameras)[number]['id']>('pearl')
  const [extras, setExtras] = useState<string[]>([])
  const [notice, setNotice] = useState('')
  const total =
    cameras.find((item) => item.id === camera)!.price +
    accessories.reduce(
      (sum, item) => sum + (extras.includes(item.id) ? item.price : 0),
      0,
    )

  const travel = useCallback(
    (end: number, duration: number, done?: () => void) => {
      cancelAnimationFrame(frame.current)
      const startPosition = position.current
      const started = performance.now()
      const tick = (now: number) => {
        const t = Math.min(1, (now - started) / Math.max(1, duration))
        position.current =
          startPosition + (end - startPosition) * power3InOut(t)
        if (popupRef.current)
          popupRef.current.style.transform = `translate3d(${position.current * 100}%,0,0)`
        if (t < 1) frame.current = requestAnimationFrame(tick)
        else done?.()
      }
      frame.current = requestAnimationFrame(tick)
    },
    [],
  )

  const close = useCallback(() => {
    if (closing.current) return
    closing.current = true
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches)
      onExited()
    else travel(1, 800 * (1 - position.current), onExited)
  }, [onExited, travel])

  useLayoutEffect(() => {
    const trigger = returnFocus.current
    const bodyOverflow = document.body.style.overflow
    const htmlOverflow = document.documentElement.style.overflow
    document.body.style.overflow = 'hidden'
    document.documentElement.style.overflow = 'hidden'
    smoothScroll.current?.stop()
    closeRef.current?.focus({ preventScroll: true })
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      position.current = 0
      if (popupRef.current)
        popupRef.current.style.transform = 'translate3d(0,0,0)'
    } else travel(0, 1200)

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        close()
      }
      if (event.key !== 'Tab' || !popupRef.current) return
      const elements = [
        ...popupRef.current.querySelectorAll<HTMLElement>(
          'button:not(:disabled), input:not(:disabled)',
        ),
      ]
      const first = elements[0]
      const last = elements.at(-1)
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last?.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first?.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      cancelAnimationFrame(frame.current)
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = bodyOverflow
      document.documentElement.style.overflow = htmlOverflow
      smoothScroll.current?.start()
      queueMicrotask(() => trigger?.focus({ preventScroll: true }))
    }
  }, [close, travel, returnFocus])

  const toggleExtra = (id: string) =>
    setExtras((current) =>
      current.includes(id)
        ? current.filter((value) => value !== id)
        : [...current, id],
    )

  return (
    <div
      className="Popup"
      role="dialog"
      aria-modal="true"
      aria-labelledby="popup-title"
      ref={popupRef}
    >
      <header className="Popup-header">
        <img
          className="Popup-logo"
          src={logo}
          alt="Snapa"
          width="44"
          height="32"
        />
        <button
          className="Popup-close"
          type="button"
          aria-label="Close order form"
          onClick={close}
          ref={closeRef}
        >
          <svg
            className="Popup-close-icon"
            width="14"
            height="14"
            viewBox="0 0 14 14"
            aria-hidden="true"
          >
            <path
              d="M1 1 13 13M13 1 1 13"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
            />
          </svg>
        </button>
      </header>
      <div className="Popup-scroll" data-lenis-prevent>
        <div className="Popup-content">
          <div
            className="Popup-img"
            aria-hidden="true"
            style={
              image('Popup-background')
                ? { backgroundImage: `url(${image('Popup-background')})` }
                : undefined
            }
          />
          <form
            className="Popup-form"
            onSubmit={(event) => {
              event.preventDefault()
              setNotice('Order submission is not connected yet.')
            }}
          >
            <div className="Popup-form-top">
              <h2 className="Popup-form-title" id="popup-title">
                <span>Purchase your</span>
                <br />
                Snapa Instant Camera
              </h2>
              <fieldset className="Popup-cards-wrap">
                <legend className="Popup-form-card-list-title">
                  Choose Your Camera
                </legend>
                <div className="Popup-form-card-list">
                  {cameras.map((item) => (
                    <ProductCard
                      key={item.id}
                      item={item}
                      kind="radio"
                      selected={camera === item.id}
                      onChange={() => setCamera(item.id)}
                    />
                  ))}
                </div>
              </fieldset>
              <fieldset className="Popup-cards-wrap">
                <legend className="Popup-form-card-list-title">
                  Choose your Accessories
                </legend>
                <div className="Popup-form-card-list Popup-form-card-list-accessories">
                  {accessories.map((item) => (
                    <ProductCard
                      key={item.id}
                      item={item}
                      kind="checkbox"
                      selected={extras.includes(item.id)}
                      onChange={() => toggleExtra(item.id)}
                    />
                  ))}
                </div>
              </fieldset>
            </div>
            <div className="Popup-form-bottom">
              <div className="Popup-form-fields-wrap">
                <h3 className="Popup-form-fields-title">
                  Shipping Information
                </h3>
                <div className="Popup-form-fields">
                  {fields.map((field) => (
                    <label className="Input" key={field.name}>
                      <span className="sr-only">{field.label}</span>
                      <input
                        className="Input-control"
                        type={field.name === 'tel' ? 'tel' : 'text'}
                        name={field.name}
                        autoComplete={field.autoComplete}
                        placeholder={field.label}
                        required
                      />
                    </label>
                  ))}
                </div>
              </div>
              <div className="Popup-form-total">
                <output
                  className="Popup-form-price"
                  aria-label={`Total: $${total}`}
                >
                  ${total}
                </output>
                <button className="Button-form" type="submit">
                  Order
                </button>
              </div>
              {notice && (
                <p className="Popup-notice" role="status">
                  {notice}
                </p>
              )}
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
