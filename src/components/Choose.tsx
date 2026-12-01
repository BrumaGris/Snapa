import { useEffect, useRef, useState } from 'react'
import circleBig from '../assets/choose/Choose-circle-big-full.svg'
import circleMiddle from '../assets/choose/Choose-circle-middle-full.svg'
import circleSmall from '../assets/choose/Choose-circle-small-full.svg'
import imageOne from '../assets/choose/Choose-img-1-desktop.webp'
import imageTwo from '../assets/choose/Choose-img-2-desktop.webp'
import imageThree from '../assets/choose/Choose-img-3-desktop.webp'
import imageFour from '../assets/choose/Choose-img-4-desktop.webp'
import { smoothScroll } from '../lib/smoothScroll'
import { Presets } from './Presets'
import './Choose.css'

const choices = [
  { title: 'Powder Light', image: imageOne },
  { title: 'Honey Haze', image: imageTwo },
  { title: 'Midnight Bloom', image: imageThree },
  { title: 'Moon Dust', image: imageFour },
] as const

const lastSlide = choices.length - 1
const clamp = (value: number) => Math.max(0, Math.min(1, value))

// The storyboard is five equally spaced frames across two viewports of scroll.
// Keep the photo, paper and caption in one element for the entire sequence.
function betweenFrames(values: readonly number[], progress: number) {
  const segment = Math.min(
    values.length - 2,
    Math.floor(progress * (values.length - 1)),
  )
  const fraction = progress * (values.length - 1) - segment
  return values[segment] + (values[segment + 1] - values[segment]) * fraction
}

// The outgoing image is clipped by a ray around the right midpoint on desktop
// and around the bottom midpoint on tablet/phone. The next image sits below it.
function photoMask(
  progress: number,
  width: number,
  height: number,
  desktop: boolean,
) {
  if (progress <= 0) return 'none'
  if (progress >= 1) return 'inset(0 100% 0 0)'

  if (!desktop) {
    // Sweep from the bottom-left corner, over the top edge, to bottom-right.
    // Keep the region to the right of the ray so the new photo opens at bottom-left.
    const angle = Math.PI * (1 + progress)
    const dx = Math.cos(angle)
    const dy = Math.sin(angle)
    const distance = Math.min(
      dx < 0 ? -width / (2 * dx) : Infinity,
      dx > 0 ? width / (2 * dx) : Infinity,
      -height / dy,
    )
    const x = ((width / 2 + dx * distance) / width) * 100
    const y = ((height + dy * distance) / height) * 100
    if (x <= 0.001) return `polygon(0 0, 100% 0, 100% 100%, 50% 100%, 0 ${y}%)`
    if (x >= 99.999) return `polygon(100% ${y}%, 100% 100%, 50% 100%)`
    return `polygon(${x}% 0, 100% 0, 100% 100%, 50% 100%)`
  }

  const angle = (Math.PI / 2) * (1 + 2 * progress)
  const dx = Math.cos(angle)
  const dy = Math.sin(angle)
  const distance = Math.min(
    dx < 0 ? -width / dx : Infinity,
    dy > 0 ? height / (2 * dy) : Infinity,
    dy < 0 ? -height / (2 * dy) : Infinity,
  )
  const x = ((width + dx * distance) / width) * 100
  const y = ((height / 2 + dy * distance) / height) * 100
  if (y <= 0.001) return `polygon(${x}% 0, 100% 0, 100% 50%)`
  const edge = dy > 0 && y >= 99.999 ? ', 0 100%' : ''
  return `polygon(0 0, 100% 0, 100% 50%, ${x}% ${y}%${edge})`
}

export function Choose() {
  const sectionRef = useRef<HTMLElement>(null)
  const pinRef = useRef<HTMLDivElement>(null)
  const imagesRef = useRef<(HTMLImageElement | null)[]>([])
  const [currentSlide, setCurrentSlide] = useState(0)

  useEffect(() => {
    const section = sectionRef.current
    const pin = pinRef.current
    if (!section || !pin) return
    const previous =
      section.previousElementSibling?.querySelector<HTMLElement>(
        '.BigPrint-pin',
      )

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const desktop = window.matchMedia('(min-width: 62rem)')
    const shell = pin.querySelector<HTMLElement>('.Choose-photo-shell')!
    const caption = shell.querySelector<HTMLElement>('.Choose-photo-caption')!
    let target = { width: 0, height: 0, top: 0, padding: 0, footer: 0 }
    const measureTarget = () => {
      for (const property of [
        'width',
        'height',
        'top',
        'transform',
        '--choose-frame-pad',
        '--choose-footer-space',
      ]) {
        shell.style.removeProperty(property)
      }
      const style = getComputedStyle(shell)
      target = {
        width: shell.offsetWidth,
        height: shell.offsetHeight,
        top: Number.parseFloat(style.top),
        padding: Number.parseFloat(style.paddingLeft),
        footer: caption.offsetHeight,
      }
    }
    measureTarget()
    let frame = 0
    let announced = 0

    const update = () => {
      frame = 0
      const rect = section.getBoundingClientRect()
      const coverage = Math.max(
        0,
        Math.min(1, (pin.clientHeight - rect.top) / pin.clientHeight),
      )
      previous?.style.setProperty(
        '--choose-cover-opacity',
        String(coverage * 0.5),
      )
      const travel = pin.clientHeight ? -rect.top / pin.clientHeight : 0
      const progress = Math.max(0, Math.min(lastSlide, travel))
      const transition = reducedMotion.matches
        ? Number(travel >= lastSlide + 2)
        : clamp((travel - lastSlide) / 2)
      const step = reducedMotion.matches ? Math.round(progress) : progress
      const outgoing = Math.min(lastSlide, Math.floor(step))
      const fraction = step - outgoing
      const width = pin.clientWidth
      const height = pin.clientHeight

      pin.style.setProperty('--choose-progress', String(step))
      // 01–02: the image remains full bleed while Choose exits left and
      // its ornaments exit right. 03: a 3° print reveals the backdrop.
      // 04: the footer and heading become visible. 05: the print settles.
      const exit = clamp(transition * 2)
      pin.style.setProperty('--choose-exit', String(exit))
      pin.style.setProperty(
        '--choose-shadow',
        String(clamp((transition - 0.5) * 2)),
      )
      pin.style.setProperty(
        '--choose-caption-opacity',
        String(clamp((transition - 0.5) * 4)),
      )
      pin.style.setProperty(
        '--choose-corner-opacity',
        String(clamp((transition - 0.9) * 10)),
      )
      section.toggleAttribute('data-transitioning', transition > 0)
      // Never enlarge the image's box: object-fit: cover must only decrease
      // its scale. Vertical screens move directly toward the card aspect ratio
      // rather than squeezing the photo into an intermediate narrow strip.
      const shrink = clamp((transition - 0.25) / 0.75)
      const printWidth = desktop.matches
        ? betweenFrames(
            [
              width,
              width,
              width * 0.9,
              Math.max(width * 0.625, target.width * 1.1),
              target.width,
            ],
            transition,
          )
        : width + (target.width - width) * shrink
      const printHeight = desktop.matches
        ? betweenFrames(
            [
              height,
              height,
              Math.max(target.height, height * 0.92),
              Math.max(target.height, height * 0.83),
              target.height,
            ],
            transition,
          )
        : height + (target.height - height) * shrink
      const printReveal = betweenFrames([0, 0, 1, 1, 1], transition)
      shell.style.width = `${printWidth}px`
      shell.style.height = `${printHeight}px`
      shell.style.top = `${betweenFrames([height / 2, height / 2, height / 2, height / 2, target.top], transition)}px`
      shell.style.setProperty(
        '--choose-frame-pad',
        `${target.padding * printReveal}px`,
      )
      shell.style.setProperty(
        '--choose-footer-space',
        `${(target.padding + target.footer) * printReveal}px`,
      )
      shell.style.transform = `translate(-50%, -50%) rotate(${betweenFrames([0, 0, -3, -5, -5], transition)}deg)`
      imagesRef.current.forEach((image, index) => {
        if (!image) return
        const visible =
          index === outgoing || (index === outgoing + 1 && fraction > 0)
        image.style.visibility = visible ? 'visible' : 'hidden'
        image.style.zIndex = index === outgoing ? '1' : '0'
        image.style.clipPath =
          index === outgoing && fraction > 0
            ? photoMask(fraction, width, height, desktop.matches)
            : 'none'
      })

      const nearest = Math.round(step)
      if (nearest !== announced) {
        announced = nearest
        setCurrentSlide(nearest)
      }
    }

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    const resize = () => {
      measureTarget()
      schedule()
    }
    update()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', resize)
    reducedMotion.addEventListener('change', schedule)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', resize)
      reducedMotion.removeEventListener('change', schedule)
      previous?.style.removeProperty('--choose-cover-opacity')
    }
  }, [])

  const goTo = (index: number) => {
    const section = sectionRef.current
    const pin = pinRef.current
    if (!section || !pin) return
    const target = Math.max(0, Math.min(lastSlide, index))
    const top = section.getBoundingClientRect().top + window.scrollY
    const position = top + pin.offsetHeight * target
    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches
    if (smoothScroll.current)
      smoothScroll.current.scrollTo(position, { immediate: reducedMotion })
    else
      window.scrollTo({
        top: position,
        behavior: reducedMotion ? 'instant' : 'smooth',
      })
  }

  return (
    <section
      className="Choose"
      id="choose"
      aria-labelledby="Choose-heading"
      ref={sectionRef}
    >
      <div className="Choose-pin" ref={pinRef}>
        <div className="Choose-transition-scene">
          <Presets>
            <figure
              className="Presets-card Choose-photo-shell"
              aria-label="Portrait among red flowers"
            >
              <div className="Choose-img-wrap" aria-hidden="true">
                {choices.map(({ title, image }, index) => (
                  <img
                    className="Choose-img"
                    src={image}
                    alt=""
                    width="1920"
                    height="1080"
                    loading="lazy"
                    ref={(element) => {
                      imagesRef.current[index] = element
                    }}
                    key={title}
                  />
                ))}
              </div>
              <figcaption className="Presets-card-bottom Choose-photo-caption">
                <span className="Presets-card-date">April 2026</span>
                <span className="Presets-card-city">Italy</span>
              </figcaption>
            </figure>
          </Presets>
        </div>

        <div className="Choose-title-wrap">
          <h2 className="Choose-title" id="Choose-heading">
            Choose
          </h2>
        </div>

        <div className="Choose-decoration">
          <div className="Choose-circle-position" aria-hidden="true">
            <div className="Choose-circle-wrap">
              <img
                className="Choose-circle Choose-circle-big"
                src={circleBig}
                alt=""
              />
              <img
                className="Choose-circle Choose-circle-middle"
                src={circleMiddle}
                alt=""
              />
              <img
                className="Choose-circle Choose-circle-small"
                src={circleSmall}
                alt=""
              />
            </div>
          </div>
          <div className="Choose-overlay" aria-hidden="true" />

          <div className="Choose-controls">
            <span className="Choose-control-number-wrap" aria-hidden="true">
              <span className="Choose-number-track">
                {choices.map((choice, index) => (
                  <span className="Choose-control-number" key={choice.title}>
                    {String(index + 1).padStart(2, '0')}
                  </span>
                ))}
              </span>
            </span>
            <button
              className="Choose-next"
              type="button"
              aria-label="Next image"
              disabled={currentSlide === lastSlide}
              onClick={() => goTo(currentSlide + 1)}
            >
              <span
                className="Choose-polygon Choose-polygon-1"
                aria-hidden="true"
              />
            </button>
            <span className="Choose-line Choose-line-1" aria-hidden="true" />
            <span className="Choose-line Choose-line-2" aria-hidden="true" />
            <button
              className="Choose-previous"
              type="button"
              aria-label="Previous image"
              disabled={currentSlide === 0}
              onClick={() => goTo(currentSlide - 1)}
            >
              <span
                className="Choose-polygon Choose-polygon-2"
                aria-hidden="true"
              />
            </button>
            <span className="Choose-line Choose-line-3" aria-hidden="true" />
          </div>

          <div className="Choose-slider-title-wrap" aria-hidden="true">
            <div className="Choose-title-rotator">
              <div className="Choose-title-track">
                {choices.map(({ title }) => (
                  <p className="Choose-slider-title" key={title}>
                    {title}
                  </p>
                ))}
              </div>
            </div>
          </div>
        </div>
        <span className="sr-only" role="status" aria-live="polite">
          {choices[currentSlide].title}, image {currentSlide + 1} of{' '}
          {choices.length}
        </span>
      </div>
    </section>
  )
}
