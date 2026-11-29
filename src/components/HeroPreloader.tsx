import { useLayoutEffect, useRef, type RefObject } from 'react'
import './HeroPreloader.css'

// Art-directed starting tempo, not timings supplied by the Figma frames.
// Keep one complete replacement even on a warm cache so steps 01–05 are visible.
const tempo = {
  dark: 220,
  letter: 900,
  stagger: 100,
  hold: 260,
  dock: 1000,
  dissolve: 800,
  fontWait: 2500,
  maxWait: 15000,
} as const
const letterEase = 'cubic-bezier(0.22, 1, 0.36, 1)'
const letters = [...'Snapa']

function abortable<T>(promise: Promise<T>, signal: AbortSignal): Promise<T> {
  return new Promise((resolve, reject) => {
    const abort = () =>
      reject(new DOMException('Intro cancelled', 'AbortError'))
    if (signal.aborted) {
      void promise.catch(() => {})
      return abort()
    }
    signal.addEventListener('abort', abort, { once: true })
    promise.then(
      (value) => {
        signal.removeEventListener('abort', abort)
        resolve(value)
      },
      (error) => {
        signal.removeEventListener('abort', abort)
        reject(error)
      },
    )
  })
}

function pause(ms: number, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    const abort = () => {
      window.clearTimeout(timer)
      reject(new DOMException('Intro cancelled', 'AbortError'))
    }
    const timer = window.setTimeout(() => {
      signal.removeEventListener('abort', abort)
      resolve()
    }, ms)
    if (signal.aborted) abort()
    else signal.addEventListener('abort', abort, { once: true })
  })
}

function eventReady(
  target: EventTarget,
  events: string[],
  signal: AbortSignal,
) {
  return new Promise<void>((resolve) => {
    const done = () => {
      events.forEach((event) => target.removeEventListener(event, done))
      signal.removeEventListener('abort', done)
      resolve()
    }
    if (signal.aborted) return done()
    events.forEach((event) =>
      target.addEventListener(event, done, { once: true }),
    )
    signal.addEventListener('abort', done, { once: true })
  })
}

async function imageReady(image: HTMLImageElement | null, signal: AbortSignal) {
  if (!image) return
  if (!image.complete) await eventReady(image, ['load', 'error'], signal)
  if (!signal.aborted) await image.decode().catch(() => {})
}

type Props = {
  contentRef: RefObject<HTMLElement | null>
  onComplete: () => void
  returning?: boolean
  onBeforeFade?: () => void | Promise<void>
}

export function HeroPreloader({
  contentRef,
  onComplete,
  returning = false,
  onBeforeFade,
}: Props) {
  const overlayRef = useRef<HTMLDivElement>(null)
  const wordRef = useRef<HTMLParagraphElement>(null)

  useLayoutEffect(() => {
    const overlay = overlayRef.current!
    const word = wordRef.current!
    const content = contentRef.current!
    const target = content.querySelector<HTMLElement>('.Hero-Snapa')!
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const controller = new AbortController()
    const { signal } = controller
    const animations = new Set<Animation>()
    const letterAnimations = new Map<HTMLElement, Animation>()
    let docking: Animation | null = null
    let disposed = false
    let finished = false
    let stage: 'loading' | 'docking' | 'fading' = 'loading'
    let startX = 0
    let startY = 0
    let targetRect = target.getBoundingClientRect()
    let maskHeight = targetRect.height
    let travel = 0
    let pExit = 0

    const finish = () => {
      if (disposed || finished) return
      finished = true
      controller.abort()
      onComplete()
    }
    const watchdog = window.setTimeout(finish, tempo.maxWait)
    const reduceMotion = () => {
      if (motion.matches) finish()
    }
    motion.addEventListener('change', reduceMotion)

    const html = document.documentElement
    const previousOverflow = html.style.overflow
    const previousGutter = html.style.scrollbarGutter
    // Reserve only an existing scrollbar: do not create a new gutter on a
    // viewport-height Hero, otherwise the header would shift after the fade.
    if (window.innerWidth > html.clientWidth)
      html.style.scrollbarGutter = 'stable'
    html.style.overflow = 'hidden'

    const glyphs = [...word.querySelectorAll<HTMLElement>('.Preloader-letter')]
    const rows = glyphs.map((glyph) => [
      ...glyph.querySelectorAll<HTMLElement>('.Preloader-line'),
    ])
    overlay.dataset.phase = 'dark'
    rows.flat().forEach((line) => {
      line.style.transform = 'translate3d(0, var(--preloader-travel, 150%), 0)'
    })
    const dockingFrames = () => [
      { transform: `translate3d(${startX}px, ${startY}px, 0)` },
      {
        transform: `translate3d(${targetRect.left}px, ${targetRect.top}px, 0)`,
      },
    ]
    const position = () => {
      if (stage === 'loading') {
        const centerY = (window.innerHeight - maskHeight) / 2
        word.style.transform = `translate3d(${targetRect.left}px, ${centerY}px, 0)`
      } else if (docking) {
        // Retarget only on resize, not on every frame. Keep the finished effect
        // until the dissolve ends, avoiding a last-frame compositor handoff.
        const effect = docking.effect as KeyframeEffect
        effect.setKeyframes(dockingFrames())
      }
    }
    const measure = () => {
      targetRect = target.getBoundingClientRect()
      const style = getComputedStyle(target)
      const size = Number.parseFloat(style.fontSize)
      const canvas = document.createElement('canvas').getContext('2d')
      if (canvas)
        canvas.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`
      const descent =
        canvas?.measureText('Snapa').actualBoundingBoxDescent ?? size * 0.1
      const bleed = Number.parseFloat(getComputedStyle(html).fontSize) * 0.75
      maskHeight = targetRect.height + descent
      // Restore the approved independent glyphs and their original 1em travel.
      // Only the outgoing p travels farther, clearing its tail and top bleed.
      travel = size
      pExit = size + descent + bleed + 2
      word.style.setProperty('--preloader-travel', `${travel}px`)
      word.style.width = `${targetRect.width}px`
      const text = target.firstChild!
      const range = document.createRange()
      glyphs.forEach((glyph, index) => {
        range.setStart(text, index)
        range.setEnd(text, index + 1)
        const rect = range.getBoundingClientRect()
        glyph.style.left = `${rect.left - targetRect.left}px`
        glyph.style.width = `${rect.width + size * 0.1}px`
        glyph.style.height = `${maskHeight}px`
      })
      position()
    }
    const observer = new ResizeObserver(measure)
    observer.observe(target)
    observer.observe(content)
    window.addEventListener('resize', measure)

    async function play(
      element: HTMLElement,
      from: string,
      to: string,
      delay = 0,
    ) {
      signal.throwIfAborted()
      const previous = letterAnimations.get(element)
      const animation = element.animate(
        [
          { transform: `translate3d(0, ${from}, 0)` },
          { transform: `translate3d(0, ${to}, 0)` },
        ],
        { duration: tempo.letter, delay, easing: letterEase, fill: 'both' },
      )
      // Replace the old effect only after the new one exists. In particular,
      // don't cancel the 0% endpoint as a letter settles against the mask.
      if (previous) {
        previous.cancel()
        animations.delete(previous)
      }
      letterAnimations.set(element, animation)
      animations.add(animation)
      await abortable(animation.finished, signal)
    }

    async function dock() {
      signal.throwIfAborted()
      stage = 'docking'
      startX = targetRect.left
      startY = (window.innerHeight - maskHeight) / 2
      overlay.dataset.phase = 'docking'
      // Restore the approved handoff from the settled glyphs to the intact
      // word, sharing the native Hero's typography.
      // Let the browser interpolate the transform on its animation timeline;
      // no JS frame-by-frame fractional positioning at the tablet endpoint.
      docking = word.animate(dockingFrames(), {
        duration: tempo.dock,
        easing: 'cubic-bezier(0.65, 0, 0.35, 1)',
        fill: 'both',
      })
      animations.add(docking)
      await abortable(docking.finished, signal)
    }

    async function run() {
      if (motion.matches || typeof word.animate !== 'function') return finish()
      const font = document.fonts.load('500 16px "General Sans"', 'Snapa')
      let loaded = false
      const page =
        document.readyState === 'complete'
          ? Promise.resolve()
          : eventReady(window, ['load'], signal)
      // No invented progress percentage. An error is also a settled resource;
      // the watchdog prevents a broken request from trapping the page forever.
      void Promise.allSettled([
        font,
        document.fonts.ready,
        page,
        imageReady(
          content.querySelector<HTMLImageElement>('.Hero-image'),
          signal,
        ),
      ]).then(() => {
        loaded = true
      })

      await abortable(
        Promise.race([font.catch(() => {}), pause(tempo.fontWait, signal)]),
        signal,
      )
      measure()
      await pause(tempo.dark, signal)
      overlay.dataset.phase = 'entering'
      await Promise.all(
        rows.map(([first], index) =>
          play(first, `${travel}px`, '0px', index * tempo.stagger),
        ),
      )
      await pause(tempo.hold, signal)

      let active = 0
      do {
        overlay.dataset.phase = 'rolling'
        const next = 1 - active
        await Promise.all(
          rows.flatMap((pair, index) => [
            play(
              pair[active],
              '0px',
              `${-(index === 3 ? pExit : travel)}px`,
              index * tempo.stagger,
            ),
            play(pair[next], `${travel}px`, '0px', index * tempo.stagger),
          ]),
        )
        active = next
        await pause(tempo.hold, signal)
      } while (!loaded)

      await abortable(
        imageReady(
          content.querySelector<HTMLImageElement>('.Hero-image'),
          signal,
        ),
        signal,
      )
      measure()
      await dock()
      signal.throwIfAborted()
      stage = 'fading'
      overlay.dataset.phase = 'fading'
      // The overlay is still fully opaque. Position and settle the requested
      // section before the first transparent frame, not after unmounting it.
      await abortable(Promise.resolve(onBeforeFade?.()), signal)
      await pause(50, signal)
      const fade = overlay.animate([{ opacity: 1 }, { opacity: 0 }], {
        duration: returning ? 300 : tempo.dissolve,
        easing: 'ease-in-out',
        fill: 'forwards',
      })
      animations.add(fade)
      await abortable(fade.finished, signal)
      finish()
    }
    void run().catch(() => {
      // Cancelled StrictMode runs do not complete the replacement run.
      if (!signal.aborted) finish()
    })

    return () => {
      disposed = true
      controller.abort()
      window.clearTimeout(watchdog)
      animations.forEach((animation) => animation.cancel())
      observer.disconnect()
      window.removeEventListener('resize', measure)
      motion.removeEventListener('change', reduceMotion)
      html.style.overflow = previousOverflow
      html.style.scrollbarGutter = previousGutter
    }
  }, [contentRef, onComplete, returning, onBeforeFade])

  return (
    <div className="Preloader" ref={overlayRef} aria-hidden="true">
      <p className="Snapa-wordmark Preloader-word" ref={wordRef}>
        <span className="Preloader-resting">Snapa</span>
        {letters.map((letter, index) => (
          <span className="Preloader-letter" key={index}>
            {[0, 1].map((copy) => (
              <span className="Preloader-line" key={copy}>
                <span className="Snapa-wordmark Preloader-character">
                  {letter}
                </span>
              </span>
            ))}
          </span>
        ))}
      </p>
    </div>
  )
}
