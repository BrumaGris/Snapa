import { useCallback, useLayoutEffect, useRef, type RefObject } from 'react'
import { smoothScroll } from './smoothScroll'

const transition = {
  duration: 520,
  easing: 'cubic-bezier(0.45, 0, 0.55, 1)',
} as const
const revealEasing = 'cubic-bezier(0.22, 1, 0.36, 1)'
const revealDuration = 700
const scrollDuration = 0.7
const scrollEasing = (t: number) => 1 - Math.pow(1 - t, 3)

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

export function useSliderScroll(
  sectionRef: RefObject<HTMLElement | null>,
  slideCount: number,
) {
  const clickRef = useRef<((index: number) => void) | null>(null)

  useLayoutEffect(() => {
    const section = sectionRef.current!
    const pin = section.querySelector<HTMLElement>('.Slider')!
    const intro =
      section.previousElementSibling?.querySelector<HTMLElement>('.Intro')
    const images = [
      ...section.querySelectorAll<HTMLImageElement>('.Slider-Img'),
    ]
    const items = [
      ...section.querySelectorAll<HTMLLIElement>('.Slider-list-item'),
    ]
    const buttons = items.map((item) =>
      item.querySelector<HTMLButtonElement>('.Slider-list-button')!,
    )
    const right = section.querySelector<HTMLElement>('.Slider-right')!
    const revealSteps = [
      right.querySelector<HTMLElement>('.Slider-title')!,
      ...buttons,
    ]
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let active = 0
    let frame = 0
    let generation = 0
    let animations: Animation[] = []
    let revealAnimations: Animation[] = []
    let entered = false
    let linesReady = false
    let pendingTop: number | null = null
    let scrollTimer = 0
    let clickGeneration = 0
    if (!motion.matches) {
      right.dataset.reveal = 'pending'
      right.inert = true
    }

    function settle() {
      generation++
      animations.forEach((animation) => animation.cancel())
      animations = []
      images.forEach((image, index) => {
        if (index === active) image.dataset.active = 'true'
        else delete image.dataset.active
        image.setAttribute('aria-hidden', String(index !== active))
      })
      items.forEach((item, index) => {
        if (index === active) {
          item.dataset.active = 'true'
          buttons[index].setAttribute('aria-current', 'step')
        } else {
          delete item.dataset.active
          buttons[index].removeAttribute('aria-current')
        }
      })
    }

    function goTo(next: number) {
      if (next === active) return
      settle()
      const previous = active
      const direction = next > previous ? 1 : -1
      active = next
      const outgoing = images[previous]
      const incoming = images[next]
      incoming.dataset.active = 'true'
      incoming.setAttribute('aria-hidden', 'false')
      delete items[previous].dataset.active
      items[next].dataset.active = 'true'
      buttons[previous].removeAttribute('aria-current')
      buttons[next].setAttribute('aria-current', 'step')
      if (motion.matches || typeof incoming.animate !== 'function') {
        settle()
        return
      }

      const options: KeyframeAnimationOptions = {
        duration: transition.duration,
        easing: transition.easing,
        fill: 'both',
      }
      const offset = direction > 0 ? '100%' : '-100%'
      const opposite = direction > 0 ? '-100%' : '100%'
      animations = [
        outgoing.animate(
          [
            { transform: 'translateY(0)' },
            { transform: `translateY(${opposite})` },
          ],
          options,
        ),
        incoming.animate(
          [
            { transform: `translateY(${offset})` },
            { transform: 'translateY(0)' },
          ],
          options,
        ),
        items[previous].animate([{ opacity: 1 }, { opacity: 0.4 }], options),
        items[next].animate([{ opacity: 0.4 }, { opacity: 1 }], options),
      ]
      const thisGeneration = generation
      animations[1].addEventListener(
        'finish',
        () => {
          if (generation === thisGeneration) settle()
        },
        { once: true },
      )
    }

    function clearReveal() {
      revealAnimations.forEach((animation) => animation.cancel())
      revealAnimations = []
      delete right.dataset.reveal
      right.inert = false
    }

    function resetReveal() {
      entered = false
      linesReady = false
      revealAnimations.forEach((animation) => {
        animation.pause()
        animation.currentTime = 0
      })
      right.dataset.reveal = 'pending'
      right.inert = true
    }

    function startReveal() {
      if (entered || motion.matches) return
      entered = true
      if (typeof right.animate !== 'function') {
        clearReveal()
        return
      }
      right.dataset.reveal = 'playing'
      right.inert = false
      if (revealAnimations.length) {
        revealAnimations.forEach((animation) => animation.play())
      } else {
        revealAnimations = revealSteps.map((element, index) =>
          element.animate(
            [
              { opacity: 0, transform: 'translateY(1.5rem)' },
              { opacity: 1, transform: 'translateY(0)' },
            ],
            {
              duration: revealDuration,
              delay: index * (revealDuration / 2),
              easing: revealEasing,
              fill: 'both',
            },
          ),
        )
      }
      const firstItem = revealAnimations[1]
      if (firstItem)
        firstItem.onfinish = () => {
          if (!entered) return
          linesReady = true
          schedule()
        }
      const lastText = revealAnimations.at(-1)
      if (lastText)
        lastText.onfinish = () => {
          if (!entered) return
          right.dataset.reveal = 'revealed'
          schedule()
        }
    }

    // Use the same rendered geometry for native scroll and click destinations.
    // Reserve one viewport for the pin and one for Mask's incoming overlay.
    function slideSpacing() {
      return (
        (section.clientHeight - 2 * pin.clientHeight) /
        Math.max(1, slideCount - 1)
      )
    }

    function update() {
      frame = 0
      const viewport = window.innerHeight
      if (!viewport) return
      const top = section.getBoundingClientRect().top
      const coverage = clamp((viewport - top) / viewport, 0, 1)
      intro?.style.setProperty('--slider-cover-opacity', String(coverage * 0.5))
      if (!motion.matches) {
        if (coverage >= 0.7) startReveal()
        else if (coverage < 0.3 && entered) resetReveal()
      }
      // Start as soon as the first item has arrived, without waiting for the
      // remaining items or the section to reach its sticky position.
      right.toggleAttribute(
        'data-lines-ready',
        motion.matches || typeof right.animate !== 'function' || linesReady,
      )
      // A click chooses its image directly; ignore the intermediate scroll
      // positions while the page travels to that slide's sticky marker.
      if (pendingTop !== null && Math.abs(window.scrollY - pendingTop) < 2) {
        pendingTop = null
        window.clearTimeout(scrollTimer)
      }
      if (pendingTop !== null) return
      // Select the nearest marker in either direction; shorter spacing means
      // fewer wheel/touch movements without speeding up the image animation.
      const progress = -top / slideSpacing()
      goTo(clamp(Math.floor(progress + 0.5), 0, slideCount - 1))
    }

    function schedule() {
      if (!frame) frame = window.requestAnimationFrame(update)
    }

    const cancelClick = () => {
      if (pendingTop === null) return
      pendingTop = null
      window.clearTimeout(scrollTimer)
      schedule()
    }
    const onNavigationKey = (event: KeyboardEvent) => {
      if (
        [
          'ArrowUp',
          'ArrowDown',
          'PageUp',
          'PageDown',
          'Home',
          'End',
          ' ',
        ].includes(event.key)
      )
        cancelClick()
    }
    const onScroll = () => {
      schedule()
      // Also release the click if scrollend is unavailable or the destination
      // is clamped at the end of the page.
      if (pendingTop !== null) {
        window.clearTimeout(scrollTimer)
        scrollTimer = window.setTimeout(cancelClick, 350)
      }
    }
    const onScrollEnd = () => {
      if (smoothScroll.current?.isScrolling === 'smooth') return
      cancelClick()
    }
    const onMotionChange = () => {
      if (motion.matches) {
        settle()
        entered = false
        clearReveal()
      } else {
        resetReveal()
      }
      schedule()
    }
    clickRef.current = (index) => {
      if (index < 0 || index >= slideCount) return
      const start = window.scrollY + section.getBoundingClientRect().top
      pendingTop = start + index * slideSpacing()
      window.clearTimeout(scrollTimer)
      const thisClick = ++clickGeneration
      goTo(index)
      if (smoothScroll.current) {
        smoothScroll.current.scrollTo(pendingTop, {
          duration: scrollDuration,
          easing: scrollEasing,
          onComplete: () => {
            if (thisClick === clickGeneration) cancelClick()
          },
        })
      } else {
        window.scrollTo({
          top: pendingTop,
          behavior: motion.matches ? 'auto' : 'smooth',
        })
      }
      schedule()
    }
    // Begin loading the remaining photos on approach, not on the first screen.
    const preload = new IntersectionObserver(
      (entries) => {
        if (!entries[0].isIntersecting) return
        images.forEach((image) => {
          image.loading = 'eager'
        })
        preload.disconnect()
      },
      { rootMargin: `${window.innerHeight}px 0px` },
    )
    preload.observe(section)
    motion.addEventListener('change', onMotionChange)
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('scrollend', onScrollEnd)
    window.addEventListener('resize', schedule)
    window.addEventListener('wheel', cancelClick, { passive: true })
    window.addEventListener('touchstart', cancelClick, { passive: true })
    window.addEventListener('keydown', onNavigationKey)
    update()

    return () => {
      clickRef.current = null
      window.cancelAnimationFrame(frame)
      window.clearTimeout(scrollTimer)
      preload.disconnect()
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('scrollend', onScrollEnd)
      window.removeEventListener('resize', schedule)
      window.removeEventListener('wheel', cancelClick)
      window.removeEventListener('touchstart', cancelClick)
      window.removeEventListener('keydown', onNavigationKey)
      motion.removeEventListener('change', onMotionChange)
      settle()
      clearReveal()
      right.removeAttribute('data-lines-ready')
      intro?.style.removeProperty('--slider-cover-opacity')
    }
  }, [sectionRef, slideCount])

  return useCallback((index: number) => clickRef.current?.(index), [])
}
