import { useLayoutEffect, type RefObject } from 'react'

const clamp = (value: number) => Math.max(0, Math.min(1, value))
const title = 'Bigg prints'

// Overlap the paragraph with the middle items instead of waiting for all three.
const nextPhaseAt = 0.4
const titleDuration = 420
const titleStagger = 45
const middleDuration = 480
const middleStagger = middleDuration * nextPhaseAt
const lineDuration = 420
const lineStagger = 70
const startCoverage = 0.5

// Measure the actual native wraps so the reveal adapts to all three layouts
// and to font loading without adding duplicate accessible text.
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

export function useBigPrintScroll(stageRef: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    const stage = stageRef.current!
    const pin = stage.querySelector<HTMLElement>('.BigPrint-pin')!
    const previous =
      stage.previousElementSibling?.querySelector<HTMLElement>('.Mask-pin')
    const heading = stage.querySelector<HTMLElement>('.BiggPrints-title')!
    const headingSource = heading.querySelector<HTMLElement>(
      '.BiggPrints-title-source',
    )!
    const headingLayer = heading.querySelector<HTMLElement>(
      '.BiggPrints-title-layer',
    )!
    const paragraph = stage.querySelector<HTMLElement>('.BiggPrints-text')!
    const paragraphSource = paragraph.querySelector<HTMLElement>(
      '.BiggPrints-text-source',
    )!
    const paragraphLayer = paragraph.querySelector<HTMLElement>(
      '.BiggPrints-text-layer',
    )!
    const middle = [
      stage.querySelector<HTMLElement>('.BiggPrints-middle-title')!,
      stage.querySelector<HTMLElement>('.BiggPrints-middle-numbers')!,
      stage.querySelector<HTMLElement>('.BiggPrints-middle-sub')!,
    ]
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let animations: Animation[] = []
    let entered = false
    let revealEnd = 0
    let frame = 0
    let disposed = false

    function build() {
      // The longest-running animation retains the shared elapsed time even if
      // an earlier glyph has already finished when fonts or wraps change.
      const time = animations.at(-1)?.currentTime ?? 0
      animations.forEach((animation) => animation.cancel())
      animations = []
      if (motion.matches || typeof heading.animate !== 'function') {
        entered = false
        delete stage.dataset.animReady
        headingLayer.replaceChildren()
        paragraphLayer.replaceChildren()
        return
      }
      const rect = heading.getBoundingClientRect()
      const text = headingSource.firstChild!
      const range = document.createRange()
      const headingHeight = Number.parseFloat(
        getComputedStyle(heading).lineHeight,
      )
      const glyphs: HTMLSpanElement[] = []
      const placements: {
        mask: HTMLSpanElement
        glyph: HTMLSpanElement
        target: DOMRect
      }[] = []
      const titleFragment = document.createDocumentFragment()
      for (let index = 0; index < title.length; index++) {
        if (/\s/.test(title[index])) continue
        range.setStart(text, index)
        range.setEnd(text, index + 1)
        const glyphRect = range.getBoundingClientRect()
        const mask = document.createElement('span')
        mask.className = 'BiggPrints-glyph-mask'
        mask.style.left = `${glyphRect.left - rect.left}px`
        mask.style.top = `${glyphRect.top - rect.top}px`
        mask.style.width = `${glyphRect.width + headingHeight * 0.15}px`
        mask.style.height = `${headingHeight + headingHeight * 0.2}px`
        const glyph = document.createElement('span')
        glyph.className = 'BiggPrints-glyph'
        glyph.textContent = title[index]
        mask.append(glyph)
        titleFragment.append(mask)
        placements.push({ mask, glyph, target: glyphRect })
        glyphs.push(glyph)
      }

      const paragraphRect = paragraph.getBoundingClientRect()
      const lineHeight = Number.parseFloat(
        getComputedStyle(paragraph).lineHeight,
      )
      const rows: HTMLSpanElement[] = []
      const linesFragment = document.createDocumentFragment()
      linesOf(paragraphSource).forEach((line) => {
        const mask = document.createElement('span')
        mask.className = 'BiggPrints-line-mask'
        mask.style.top = `${line.top - paragraphRect.top}px`
        mask.style.height = `${lineHeight + lineHeight * 0.16}px`
        const ink = document.createElement('span')
        ink.className = 'BiggPrints-line-ink'
        ink.textContent = line.text
        mask.append(ink)
        linesFragment.append(mask)
        rows.push(ink)
      })
      headingLayer.replaceChildren(titleFragment)
      // A standalone glyph has different inline font metrics from its source
      // character. Align their measured ink boxes before hiding the native word;
      // this keeps the final letter positions flush with the Figma text box.
      placements.forEach(({ mask, glyph, target }) => {
        range.selectNodeContents(glyph)
        const actual = range.getBoundingClientRect()
        mask.style.left = `${Number.parseFloat(mask.style.left) + target.left - actual.left}px`
        mask.style.top = `${Number.parseFloat(mask.style.top) + target.top - actual.top}px`
      })
      paragraphLayer.replaceChildren(linesFragment)

      function add(
        node: HTMLElement,
        keyframes: Keyframe[],
        duration: number,
        delay: number,
      ) {
        const animation = node.animate(keyframes, {
          duration,
          delay,
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
          fill: 'both',
        })
        animation.pause()
        animation.currentTime = time
        if (entered) animation.play()
        animations.push(animation)
      }

      glyphs.forEach((glyph, index) =>
        add(
          glyph,
          [
            { transform: 'translate3d(0, 120%, 0)' },
            { transform: 'translate3d(0, 0, 0)' },
          ],
          titleDuration,
          index * titleStagger,
        ),
      )
      const middleStart =
        (titleDuration + Math.max(0, glyphs.length - 1) * titleStagger) *
        nextPhaseAt
      middle.forEach((item, index) =>
        add(
          item,
          [
            { opacity: 0, transform: 'translate3d(0, 1.5rem, 0)' },
            { opacity: 1, transform: 'translate3d(0, 0, 0)' },
          ],
          middleDuration,
          middleStart + index * middleStagger,
        ),
      )
      const linesStart = middleStart + middleStagger
      rows.forEach((row, index) =>
        add(
          row,
          [
            { transform: 'translate3d(0, 120%, 0)' },
            { transform: 'translate3d(0, 0, 0)' },
          ],
          lineDuration,
          linesStart + index * lineStagger,
        ),
      )
      revealEnd = Math.max(
        ...animations.map((animation) =>
          Number(animation.effect!.getComputedTiming().endTime),
        ),
      )
      // Hide native sources only once their visible counterparts are built.
      stage.dataset.animReady = 'true'
      update()
    }

    function update() {
      frame = 0
      const viewport = pin.clientHeight
      if (!viewport) return
      const top = stage.getBoundingClientRect().top
      const coverage = clamp((viewport - top) / viewport)
      previous?.style.setProperty(
        '--big-print-cover-opacity',
        String(coverage * 0.5),
      )
      if (motion.matches || !stage.dataset.animReady) return
      if (coverage >= startCoverage && !entered) {
        entered = true
        animations.forEach((animation) => animation.play())
      } else if (top >= viewport && entered) {
        // Keep the completed reveal until BigPrint is entirely below the screen.
        entered = false
        animations.forEach((animation) => {
          animation.pause()
          animation.currentTime = 0
        })
      }
      if (entered) {
        // Natural timed reveal on slow scroll; fast scroll can only advance it.
        // Finish within the first quarter-viewport of the pin, before Choose
        // starts covering BigPrint. Never rewind text while it remains visible.
        const scrollProgress = clamp(
          (viewport * (1 - startCoverage) - top) /
            (viewport * (1 - startCoverage + 0.25)),
        )
        const minimumTime = scrollProgress * revealEnd
        animations.forEach((animation) => {
          if (Number(animation.currentTime ?? 0) < minimumTime)
            animation.currentTime = minimumTime
        })
      }
    }

    function schedule() {
      if (!frame) frame = window.requestAnimationFrame(update)
    }
    const observer = new ResizeObserver(() => {
      build()
      schedule()
    })
    observer.observe(heading)
    observer.observe(paragraph)
    const onMotionChange = () => {
      build()
      schedule()
    }
    motion.addEventListener('change', onMotionChange)
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    build()
    update()
    void document.fonts.ready.then(() => {
      if (!disposed) build()
    })

    return () => {
      disposed = true
      window.cancelAnimationFrame(frame)
      observer.disconnect()
      motion.removeEventListener('change', onMotionChange)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      previous?.style.removeProperty('--big-print-cover-opacity')
      animations.forEach((animation) => animation.cancel())
      delete stage.dataset.animReady
      headingLayer.replaceChildren()
      paragraphLayer.replaceChildren()
    }
  }, [stageRef])
}
