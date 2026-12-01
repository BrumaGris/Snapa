import { useLayoutEffect, type RefObject } from 'react'

const clamp = (value: number) => Math.max(0, Math.min(1, value))
const startCoverage = 0.7
const ease = 'cubic-bezier(0.22, 1, 0.36, 1)'

// Keep each movement's duration; start the next phase at 70% of this one's
// timeline (including its stagger), overlapping the remaining 30%.
const nextPhaseAt = 0.7
const titleDuration = 420
const titleStagger = 45
const itemDuration = 480
const itemStagger = 90
const lineDuration = 560
const lineStagger = 120
const blockDuration = 480
const blockStagger = 120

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

export function useFooterScroll(stageRef: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    const stage = stageRef.current!
    const previous =
      stage.previousElementSibling?.querySelector<HTMLElement>('.Steps-pin')
    const heading = stage.querySelector<HTMLElement>('.Footer-title')!
    const headingLayer = stage.querySelector<HTMLElement>(
      '.Footer-title-layer',
    )!
    const textParagraph = stage.querySelector<HTMLElement>('.Footer-text')!
    const textSource = stage.querySelector<HTMLElement>('.Footer-text-source')!
    const textLayer = stage.querySelector<HTMLElement>('.Footer-text-layer')!
    const menuTitle = stage.querySelector<HTMLElement>('.Footer-menu-title')!
    const menuRule = stage.querySelector<HTMLElement>('.Footer-menu-rule')!
    const menuItems = [
      ...stage.querySelectorAll<HTMLElement>('.Footer-menu .Footer-link-ink'),
    ]
    const logoRule = stage.querySelector<HTMLElement>('.Footer-logo-rule')!
    const logoImage = stage.querySelector<HTMLElement>('.Footer-logo')!
    const textRule = stage.querySelector<HTMLElement>('.Footer-text-rule')!
    const social = stage.querySelector<HTMLElement>('.Footer-social-wrap')!
    const email = stage.querySelector<HTMLElement>('.Footer-email-wrap')!
    const location = stage.querySelector<HTMLElement>('.Footer-location')!
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const desktop = window.matchMedia('(min-width: 62rem)')
    let animations: Animation[] = []
    let entered = false
    let seenRestored = false
    let frame = 0
    let disposed = false

    function build() {
      // The longest-running animation retains the shared elapsed time even if
      // an earlier glyph has already finished when fonts or wraps change.
      const time = Number(animations.at(-1)?.currentTime ?? 0)
      animations.forEach((animation) => animation.cancel())
      animations = []
      headingLayer.replaceChildren()
      textLayer.replaceChildren()
      delete stage.dataset.animReady
      delete stage.dataset.titleDone
      if (motion.matches || typeof heading.animate !== 'function') {
        entered = false
        stage.dataset.titleDone = 'true'
        return
      }

      // Per-letter title masks over the visible breakpoint variant.
      const variant = [
        ...heading.querySelectorAll<HTMLElement>(
          '.Footer-title-mobile, .Footer-title-tablet, .Footer-title-desktop',
        ),
      ].find((node) => getComputedStyle(node).display !== 'none')!
      const rect = heading.getBoundingClientRect()
      const variantStyle = getComputedStyle(variant)
      const headingLineHeight = Number.parseFloat(variantStyle.lineHeight)
      headingLayer.style.fontSize = variantStyle.fontSize
      headingLayer.style.fontWeight = variantStyle.fontWeight
      headingLayer.style.fontFamily = variantStyle.fontFamily
      headingLayer.style.lineHeight = variantStyle.lineHeight
      headingLayer.style.letterSpacing = variantStyle.letterSpacing
      const range = document.createRange()
      const glyphs: HTMLSpanElement[] = []
      const placements: {
        mask: HTMLSpanElement
        glyph: HTMLSpanElement
        target: DOMRect
      }[] = []
      const titleFragment = document.createDocumentFragment()
      const walker = document.createTreeWalker(variant, NodeFilter.SHOW_TEXT)
      let node: Node | null
      while ((node = walker.nextNode())) {
        const value = node.textContent ?? ''
        for (let index = 0; index < value.length; index++) {
          if (/\s/.test(value[index])) continue
          range.setStart(node, index)
          range.setEnd(node, index + 1)
          const target = range.getBoundingClientRect()
          if (!target.width) continue
          const mask = document.createElement('span')
          mask.className = 'Footer-glyph-mask'
          mask.style.left = `${target.left - rect.left}px`
          mask.style.top = `${target.top - rect.top}px`
          mask.style.width = `${target.width + headingLineHeight * 0.15}px`
          mask.style.height = `${headingLineHeight * 1.2}px`
          const glyph = document.createElement('span')
          glyph.className = 'Footer-glyph'
          glyph.textContent = value[index]
          mask.append(glyph)
          titleFragment.append(mask)
          placements.push({ mask, glyph, target })
          glyphs.push(glyph)
        }
      }
      headingLayer.append(titleFragment)
      placements.forEach(({ mask, glyph, target }) => {
        range.selectNodeContents(glyph)
        const actual = range.getBoundingClientRect()
        mask.style.left = `${Number.parseFloat(mask.style.left) + target.left - actual.left}px`
        mask.style.top = `${Number.parseFloat(mask.style.top) + target.top - actual.top}px`
      })

      const paragraphRect = textParagraph.getBoundingClientRect()
      const lineHeight = Number.parseFloat(
        getComputedStyle(textParagraph).lineHeight,
      )
      const rows: HTMLSpanElement[] = []
      const linesFragment = document.createDocumentFragment()
      linesOf(textSource).forEach((line) => {
        const mask = document.createElement('span')
        mask.className = 'Footer-text-line-mask'
        mask.style.top = `${line.top - paragraphRect.top}px`
        mask.style.height = `${lineHeight * 1.16}px`
        const ink = document.createElement('span')
        ink.className = 'Footer-text-line-ink'
        ink.textContent = line.text
        mask.append(ink)
        linesFragment.append(mask)
        rows.push(ink)
      })
      textLayer.append(linesFragment)

      function cue(
        node: HTMLElement,
        keyframes: Keyframe[],
        duration: number,
        delay: number,
      ) {
        const animation = node.animate(keyframes, {
          duration,
          delay,
          easing: ease,
          fill: 'both',
        })
        animation.pause()
        animation.currentTime = time
        if (entered) animation.play()
        animations.push(animation)
        return animation
      }

      const rise = [
        { transform: 'translate3d(0, 120%, 0)' },
        { transform: 'translate3d(0, 0, 0)' },
      ]
      const fadeUp = [
        { opacity: 0, transform: 'translate3d(0, 1.5rem, 0)' },
        { opacity: 1, transform: 'translate3d(0, 0, 0)' },
      ]
      const growRule = [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }]

      glyphs.forEach((glyph, index) =>
        cue(glyph, rise, titleDuration, index * titleStagger),
      )
      animations.at(-1)?.addEventListener('finish', () => {
        // Restore the native title so the clickable button (and its hover
        // state) is the only interactive layer once the letters settle.
        stage.dataset.titleDone = 'true'
      })

      let cursor =
        (titleDuration + Math.max(0, glyphs.length - 1) * titleStagger) *
        nextPhaseAt

      function menuBlock() {
        cue(menuRule, growRule, itemDuration, cursor)
        cue(menuTitle, fadeUp, itemDuration, cursor)
        menuItems.forEach((item, index) => {
          const animation = cue(
            item,
            rise,
            itemDuration,
            cursor + index * itemStagger,
          )
          const link = item.closest('.Footer-link-big')
          // Preserve completed links across font/resize rebuilds; avoid an
          // intermediate hidden frame and don't rely on a second finish event.
          link?.toggleAttribute(
            'data-revealed',
            entered && time >= cursor + index * itemStagger + itemDuration,
          )
          animation.addEventListener('finish', () => {
            link?.setAttribute('data-revealed', '')
          })
        })
        cursor +=
          (itemDuration + Math.max(0, menuItems.length - 1) * itemStagger) *
          nextPhaseAt
      }

      function logoBlock() {
        cue(logoRule, growRule, blockDuration, cursor)
        cue(logoImage, fadeUp, blockDuration, cursor)
        cursor += blockDuration * nextPhaseAt
      }

      function textBlock() {
        cue(textRule, growRule, lineDuration, cursor)
        rows.forEach((row, index) =>
          cue(row, rise, lineDuration, cursor + index * lineStagger),
        )
        cursor +=
          (lineDuration + Math.max(0, rows.length - 1) * lineStagger) *
          nextPhaseAt
      }

      // Tablet and mobile show the logo before the menu.
      if (desktop.matches) {
        menuBlock()
        logoBlock()
      } else {
        logoBlock()
        menuBlock()
      }
      textBlock()
      ;[social, email, location].forEach((block, index) => {
        cue(block, fadeUp, blockDuration, cursor + index * blockStagger)
      })

      stage.dataset.animReady = 'true'
      update()
    }

    function update() {
      frame = 0
      const viewport = window.innerHeight
      if (!viewport) return
      const top = stage.getBoundingClientRect().top
      const coverage = clamp((viewport - top) / viewport)
      previous?.style.setProperty(
        '--footer-cover-opacity',
        String(coverage * 0.5),
      )
      stage.style.setProperty(
        '--footer-bg-scale',
        String(motion.matches ? 1 : 1.1 - 0.1 * coverage),
      )
      // A restored footer is shown fully revealed on load. Once it has been
      // visited and left, drop the static override so the desktop menu can
      // animate normally the next time it enters the viewport.
      if (stage.dataset.restored) {
        if (coverage >= startCoverage) seenRestored = true
        if (!seenRestored || coverage > 0.1) return
        delete stage.dataset.restored
        delete stage.dataset.titleDone
        stage
          .querySelectorAll('.Footer-link-big')
          .forEach((item) => item.removeAttribute('data-revealed'))
        animations.forEach((animation) => {
          animation.pause()
          animation.currentTime = 0
        })
        entered = false
      }
      if (motion.matches || !stage.dataset.animReady) return
      if (coverage >= startCoverage && !entered) {
        entered = true
        animations.forEach((animation) => animation.play())
      } else if (coverage <= 0.1 && entered) {
        // Reset as the footer disappears on the way back to Steps, rather
        // than waiting for the next pinned step to advance.
        entered = false
        delete stage.dataset.titleDone
        stage
          .querySelectorAll('.Footer-link-big')
          .forEach((item) => item.removeAttribute('data-revealed'))
        animations.forEach((animation) => {
          animation.pause()
          animation.currentTime = 0
        })
      }
    }

    function schedule() {
      if (!frame) frame = requestAnimationFrame(update)
    }
    const observer = new ResizeObserver(() => {
      build()
      schedule()
    })
    observer.observe(heading)
    observer.observe(textParagraph)
    const onMotionChange = () => {
      build()
      schedule()
    }
    const onBreakpoint = () => {
      build()
      schedule()
    }
    motion.addEventListener('change', onMotionChange)
    desktop.addEventListener('change', onBreakpoint)
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    build()
    update()
    void document.fonts.ready.then(() => {
      if (!disposed) build()
    })

    return () => {
      disposed = true
      cancelAnimationFrame(frame)
      observer.disconnect()
      motion.removeEventListener('change', onMotionChange)
      desktop.removeEventListener('change', onBreakpoint)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      previous?.style.removeProperty('--footer-cover-opacity')
      stage.style.removeProperty('--footer-bg-scale')
      animations.forEach((animation) => animation.cancel())
      delete stage.dataset.animReady
      delete stage.dataset.titleDone
      headingLayer.replaceChildren()
      textLayer.replaceChildren()
    }
  }, [stageRef])
}
