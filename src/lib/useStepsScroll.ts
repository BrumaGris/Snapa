import { useCallback, useLayoutEffect, useRef, type RefObject } from 'react'
import { smoothScroll } from './smoothScroll'

const clamp = (value: number) => Math.max(0, Math.min(1, value))
const revealAtCoverage = 0.7
const stepDuration = 650
const stepEasing = 'cubic-bezier(0.22, 1, 0.36, 1)'
const scrollDuration = 0.55
// Allow the next gesture as soon as the visual transition has finished.
const scrollLockMs = Math.max(stepDuration, scrollDuration * 1000)
const scrollEasing = (t: number) => 1 - Math.pow(1 - t, 3)

// Read actual wrapped rows after font loading instead of hardcoding breaks for
// the three widths. The visible paragraph remains the accessible source.
function linesOf(source: HTMLElement) {
  const text = source.firstChild!
  const range = document.createRange()
  const rows: { top: number; text: string }[] = []
  const value = text.textContent ?? ''
  for (let index = 0; index < value.length; index++) {
    range.setStart(text, index)
    range.setEnd(text, index + 1)
    const rect = range.getBoundingClientRect()
    if (!rect.width || !rect.height) continue
    let row = rows.at(-1)
    if (!row || Math.abs(row.top - rect.top) > 1) {
      row = { top: rect.top, text: '' }
      rows.push(row)
    }
    row.text += /\s/.test(value[index]) ? ' ' : value[index]
  }
  return rows
    .map((row) => ({ ...row, text: row.text.trim() }))
    .filter((row) => row.text)
}

export function useStepsScroll(stageRef: RefObject<HTMLElement | null>) {
  const clickRef = useRef<((step: number) => void) | null>(null)

  useLayoutEffect(() => {
    const stage = stageRef.current!
    const pin = stage.querySelector<HTMLElement>('.Steps-pin')!
    const previous =
      stage.previousElementSibling?.querySelector<HTMLElement>('.Choose-pin')
    const heading = stage.querySelector<HTMLElement>('.Steps-title')!
    const headingLayer = stage.querySelector<HTMLElement>('.Steps-title-layer')!
    const paragraph = stage.querySelector<HTMLElement>('.Steps-sub')!
    const paragraphSource =
      stage.querySelector<HTMLElement>('.Steps-sub-source')!
    const paragraphLayer = stage.querySelector<HTMLElement>('.Steps-sub-layer')!
    const screens = [
      ...stage.querySelectorAll<HTMLImageElement>('.steps-phone-img'),
    ]
    const panels = [...stage.querySelectorAll<HTMLElement>('.Steps-panel')]
    const items = [...stage.querySelectorAll<HTMLElement>('.Steps-list-item')]
    const phone = stage.querySelector<HTMLElement>('.Steps-phone')!
    const status = stage.querySelector<HTMLElement>('.Steps-status')!
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let animations: Animation[] = []
    let entered = false
    let frame = 0
    let disposed = false
    let active = -1
    let screenAnimations: Animation[] = []
    let generation = 0
    let pendingTop: number | null = null
    let lockUntil = 0

    function build() {
      const time = animations.at(-1)?.currentTime ?? 0
      animations.forEach((animation) => animation.cancel())
      animations = []
      headingLayer.replaceChildren()
      paragraphLayer.replaceChildren()
      delete stage.dataset.animReady
      if (motion.matches || typeof heading.animate !== 'function') {
        entered = false
        return
      }

      const variant = [
        ...heading.querySelectorAll<HTMLElement>('.Steps-title-variant'),
      ].find((node) => getComputedStyle(node).display !== 'none')!
      const rect = heading.getBoundingClientRect()
      const lineHeight = Number.parseFloat(getComputedStyle(heading).lineHeight)
      const range = document.createRange()
      const masks: {
        mask: HTMLSpanElement
        glyph: HTMLSpanElement
        target: DOMRect
      }[] = []
      const fragment = document.createDocumentFragment()
      const walker = document.createTreeWalker(variant, NodeFilter.SHOW_TEXT)
      let text: Node | null
      while ((text = walker.nextNode())) {
        const value = text.textContent ?? ''
        for (let index = 0; index < value.length; index++) {
          if (/\s/.test(value[index])) continue
          range.setStart(text, index)
          range.setEnd(text, index + 1)
          const target = range.getBoundingClientRect()
          if (!target.width) continue
          const mask = document.createElement('span')
          mask.className = 'Steps-glyph-mask'
          mask.style.left = `${target.left - rect.left}px`
          mask.style.top = `${target.top - rect.top}px`
          mask.style.width = `${target.width + lineHeight * 0.15}px`
          mask.style.height = `${lineHeight * 1.2}px`
          const glyph = document.createElement('span')
          glyph.className = 'Steps-glyph'
          glyph.textContent = value[index]
          mask.append(glyph)
          fragment.append(mask)
          masks.push({ mask, glyph, target })
        }
      }
      headingLayer.append(fragment)
      masks.forEach(({ mask, glyph, target }) => {
        range.selectNodeContents(glyph)
        const actual = range.getBoundingClientRect()
        mask.style.left = `${Number.parseFloat(mask.style.left) + target.left - actual.left}px`
        mask.style.top = `${Number.parseFloat(mask.style.top) + target.top - actual.top}px`
      })

      const paragraphRect = paragraph.getBoundingClientRect()
      const paragraphHeight = Number.parseFloat(
        getComputedStyle(paragraph).lineHeight,
      )
      const rows: HTMLSpanElement[] = []
      const linesFragment = document.createDocumentFragment()
      linesOf(paragraphSource).forEach((line) => {
        const mask = document.createElement('span')
        mask.className = 'Steps-line-mask'
        mask.style.top = `${line.top - paragraphRect.top}px`
        mask.style.height = `${paragraphHeight * 1.16}px`
        const ink = document.createElement('span')
        ink.className = 'Steps-line-ink'
        ink.textContent = line.text
        mask.append(ink)
        linesFragment.append(mask)
        rows.push(ink)
      })
      paragraphLayer.append(linesFragment)

      function add(node: HTMLElement, duration: number, delay: number) {
        const animation = node.animate(
          [
            { transform: 'translate3d(0, 120%, 0)' },
            { transform: 'translate3d(0, 0, 0)' },
          ],
          {
            duration,
            delay,
            easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
            fill: 'both',
          },
        )
        animation.pause()
        animation.currentTime = time
        if (entered) animation.play()
        animations.push(animation)
      }
      masks.forEach(({ glyph }, index) => add(glyph, 420, index * 45))
      const linesStart = 420 + Math.max(0, masks.length - 1) * 45
      rows.forEach((row, index) => add(row, 560, linesStart + index * 120))
      stage.dataset.animReady = 'true'
      update()
    }

    function setStep(next: number) {
      if (next === active) return
      generation++
      // Preserve the visible frame when a click interrupts a running transition.
      screens.forEach((screen) => {
        screen.style.opacity = getComputedStyle(screen).opacity
      })
      screenAnimations.forEach((animation) => animation.cancel())
      screenAnimations = []
      active = next
      stage.dataset.step = String(next)
      panels.forEach((panel, index) => {
        panel.setAttribute('aria-hidden', String(index !== next - 1))
      })
      items.forEach((item, index) => {
        if (index === next - 1) item.dataset.active = 'true'
        else delete item.dataset.active
        const button =
          item.querySelector<HTMLButtonElement>('.Steps-list-button')!
        if (index === next - 1) button.setAttribute('aria-current', 'step')
        else button.removeAttribute('aria-current')
        item
          .querySelector('.Steps-list-title')
          ?.setAttribute('aria-hidden', String(index !== next - 1))
      })
      const label = next
        ? panels[next - 1].querySelector('h3')!.getAttribute('aria-label')
        : 'home screen'
      phone.setAttribute('aria-label', `Snapa mobile app: ${label}`)
      status.textContent = next ? `Step ${next} of 4: ${label}` : ''

      const targets = screens.map((_, index) => (index <= 4 - next ? 1 : 0))
      if (
        motion.matches ||
        generation === 1 ||
        typeof screens[0].animate !== 'function'
      ) {
        screens.forEach((screen, index) => {
          screen.style.opacity = String(targets[index])
        })
        return
      }
      screens.forEach((screen, index) => {
        const from = Number.parseFloat(screen.style.opacity)
        if (from === targets[index]) return
        screenAnimations.push(
          screen.animate([{ opacity: from }, { opacity: targets[index] }], {
            duration: stepDuration,
            easing: stepEasing,
            fill: 'both',
          }),
        )
      })
      const thisGeneration = generation
      screenAnimations.at(-1)?.addEventListener(
        'finish',
        () => {
          if (generation !== thisGeneration) return
          screens.forEach((screen, index) => {
            screen.style.opacity = String(targets[index])
          })
          screenAnimations.forEach((animation) => animation.cancel())
          screenAnimations = []
        },
        { once: true },
      )
    }

    // Derive all input modes from the rendered stage height. The final viewport
    // belongs to Footer's entrance, not to another step-sized interval.
    function stepSpacing() {
      return (stage.clientHeight - 2 * pin.clientHeight) / panels.length
    }

    function markerOffset(marker: number) {
      if (marker <= panels.length) return marker * stepSpacing()
      return stage.clientHeight - pin.clientHeight
    }

    function update() {
      frame = 0
      const viewport = pin.clientHeight
      if (!viewport) return
      const top = stage.getBoundingClientRect().top
      const coverage = clamp((viewport - top) / viewport)
      previous?.style.setProperty(
        '--steps-cover-opacity',
        String(coverage * 0.5),
      )
      if (stage.dataset.animReady) {
        if (coverage >= revealAtCoverage && !entered) {
          entered = true
          animations.forEach((animation) => animation.play())
        } else if (top >= viewport && entered) {
          entered = false
          animations.forEach((animation) => {
            animation.pause()
            animation.currentTime = 0
          })
        }
      }
      if (pendingTop !== null) {
        if (Math.abs(window.scrollY - pendingTop) < 2) pendingTop = null
        else return
      }
      // Native touch/keyboard scrolling also selects whole slides, not fractions.
      setStep(
        Math.min(
          panels.length,
          Math.max(0, Math.floor(-top / stepSpacing() + 0.5)),
        ),
      )
    }

    function scrollToMarker(marker: number) {
      const start = window.scrollY + stage.getBoundingClientRect().top
      pendingTop = start + markerOffset(marker)
      if (smoothScroll.current) {
        smoothScroll.current.scrollTo(pendingTop, {
          immediate: motion.matches,
          duration: scrollDuration,
          easing: scrollEasing,
          onComplete: () => {
            pendingTop = null
            schedule()
          },
        })
      } else {
        window.scrollTo({
          top: pendingTop,
          behavior: motion.matches ? 'instant' : 'smooth',
        })
      }
    }

    function onWheel(event: WheelEvent) {
      // On tablet/phone, let native scrolling leave and re-enter the footer.
      // Capturing wheel events here can swallow reverse swipes at the end.
      if (
        window.matchMedia('(max-width: 61.9375rem), (pointer: coarse)').matches
      )
        return
      if (Math.abs(event.deltaY) < 6 || event.ctrlKey) return
      const viewport = pin.clientHeight
      const top = stage.getBoundingClientRect().top
      const last = panels.length + 1
      if (top > viewport * 0.1 || top < -markerOffset(last)) return
      const progress = -top
      const finalStep = markerOffset(panels.length)
      const marker =
        top > 0
          ? -1
          : progress <= finalStep
            ? Math.round(progress / stepSpacing())
            : panels.length + Math.round((progress - finalStep) / viewport)
      const next = marker + Math.sign(event.deltaY)
      if (next < 0 || next > last) return
      event.preventDefault()
      event.stopImmediatePropagation()
      if (pendingTop !== null || performance.now() < lockUntil) return
      lockUntil = performance.now() + scrollLockMs
      if (next <= 4) setStep(next)
      scrollToMarker(next)
    }

    function schedule() {
      if (!frame) frame = requestAnimationFrame(update)
    }
    const observer = new ResizeObserver(() => {
      build()
      schedule()
    })
    observer.observe(heading)
    observer.observe(paragraph)
    const onMotionChange = () => {
      if (motion.matches) {
        generation++
        screenAnimations.forEach((animation) => animation.cancel())
        screenAnimations = []
        screens.forEach((screen, index) => {
          screen.style.opacity = String(
            index <= 4 - Math.max(0, active) ? 1 : 0,
          )
        })
      }
      build()
      schedule()
    }
    clickRef.current = (step) => {
      if (step < 1 || step > 4) return
      setStep(step)
      lockUntil = performance.now() + scrollLockMs
      scrollToMarker(step)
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
      ) {
        pendingTop = null
        lockUntil = 0
      }
    }
    motion.addEventListener('change', onMotionChange)
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('scrollend', schedule)
    window.addEventListener('wheel', onWheel, { passive: false, capture: true })
    window.addEventListener('keydown', onNavigationKey)
    window.addEventListener('resize', schedule)
    build()
    update()
    void document.fonts.ready.then(() => {
      if (!disposed) build()
    })
    return () => {
      disposed = true
      clickRef.current = null
      cancelAnimationFrame(frame)
      observer.disconnect()
      motion.removeEventListener('change', onMotionChange)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('scrollend', schedule)
      window.removeEventListener('wheel', onWheel, true)
      window.removeEventListener('keydown', onNavigationKey)
      window.removeEventListener('resize', schedule)
      previous?.style.removeProperty('--steps-cover-opacity')
      animations.forEach((animation) => animation.cancel())
      screenAnimations.forEach((animation) => animation.cancel())
      delete stage.dataset.animReady
      headingLayer.replaceChildren()
      paragraphLayer.replaceChildren()
    }
  }, [stageRef])

  return useCallback((step: number) => clickRef.current?.(step), [])
}
