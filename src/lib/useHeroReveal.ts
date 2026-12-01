import { useLayoutEffect, type RefObject } from 'react'

// Frames 05–08 specify order and direction; these durations are adjustable.
const tempo = { logo: 500, button: 500, lines: 900, overlap: 0.5 }
const buttonStart = tempo.logo * tempo.overlap
const linesStart = buttonStart + tempo.button * tempo.overlap
const subStart = 0
const subDuration = 500
const revealDuration = linesStart + tempo.lines
const lineFrames = [
  { transform: 'translate3d(0, calc(100% + 0.25em), 0)' },
  { transform: 'translate3d(0, 0, 0)' },
]
const lineTiming: KeyframeAnimationOptions = {
  duration: tempo.lines,
  easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
  fill: 'both',
}

type TextBlock = {
  element: HTMLElement
  source: HTMLElement
  layer: HTMLSpanElement | null
  animations: Animation[]
  layout: string
}

// Read actual browser line breaks without changing the source's flow. Each
// moving node below will contain ONE line, never a shifted copy of the block.
function renderedLines(source: HTMLElement) {
  const walker = document.createTreeWalker(source, NodeFilter.SHOW_TEXT)
  const range = document.createRange()
  const rows: { top: number; text: string }[] = []
  let node: Node | null
  while ((node = walker.nextNode())) {
    const value = node.textContent ?? ''
    for (let index = 0; index < value.length; index++) {
      range.setStart(node, index)
      range.setEnd(node, index + 1)
      const rect = range.getBoundingClientRect()
      if (rect.width === 0 || rect.height === 0) continue
      let row = rows.at(-1)
      if (!row || Math.abs(row.top - rect.top) > 1) {
        row = { top: rect.top, text: '' }
        rows.push(row)
      }
      row.text += /\s/.test(value[index]) ? ' ' : value[index]
    }
  }
  return rows.map((row) => row.text.trim()).filter(Boolean)
}

export function useHeroReveal(
  ref: RefObject<HTMLElement | null>,
  ready: boolean,
) {
  useLayoutEffect(() => {
    if (!ready) return
    const hero = ref.current!
    const logo = hero.querySelector<HTMLElement>('.Hero-logo')!
    const button = hero.querySelector<HTMLButtonElement>('.Button')!
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const animations = new Set<Animation>()
    const texts: TextBlock[] = [
      ...hero.querySelectorAll<HTMLElement>('[data-reveal-lines]'),
    ].map((element) => ({
      element,
      source: element.querySelector<HTMLElement>('.Hero-text-source')!,
      layer: null,
      animations: [],
      layout: '',
    }))
    let disposed = false
    let ended = false
    let clock: Animation | null = null
    const previousInert = button.inert
    button.inert = true

    function clearBlock(block: TextBlock) {
      block.animations.forEach((animation) => {
        animation.cancel()
        animations.delete(animation)
      })
      block.animations = []
      block.layer?.remove()
      block.layer = null
    }

    function finish() {
      if (ended || disposed) return
      ended = true
      // Restore the native accessible text in the same paint as removing its
      // visual copies. Native flow and responsive line breaks never changed.
      hero.dataset.introPhase = 'done'
      animations.forEach((animation) => animation.cancel())
      animations.clear()
      texts.forEach(clearBlock)
      button.inert = previousInert
    }

    function animateLines(block: TextBlock) {
      const startTime = clock?.startTime
      if (typeof startTime !== 'number') return
      const isSub = block.element.matches('.Hero-sub-left, .Hero-sub-right')
      for (const ink of block.layer!.querySelectorAll<HTMLElement>(
        '.Hero-line-ink',
      )) {
        const animation = ink.animate(lineFrames, {
          ...lineTiming,
          duration: isSub ? subDuration : tempo.lines,
        })
        // Keep a shared clock on resize, but let the small captions arrive
        // earlier and faster than the main heading.
        animation.startTime = startTime + (isSub ? subStart : linesStart)
        animations.add(animation)
        block.animations.push(animation)
      }
    }

    function buildLines(block: TextBlock) {
      const rect = block.element.getBoundingClientRect()
      const lineHeight = Number.parseFloat(
        getComputedStyle(block.element).lineHeight,
      )
      const layout = `${rect.width}/${rect.height}/${lineHeight}`
      if (block.layout === layout && block.layer) return
      block.layout = layout
      clearBlock(block)
      const lines = renderedLines(block.source)
      const layer = document.createElement('span')
      layer.className = 'Hero-line-layer'
      layer.setAttribute('aria-hidden', 'true')
      for (let index = 0; index < lines.length; index++) {
        const mask = document.createElement('span')
        mask.className = 'Hero-line-mask'
        mask.style.top = `${index * lineHeight}px`
        mask.style.height = `${lineHeight}px`
        if (index === lines.length - 1) mask.dataset.lastLine = 'true'
        const ink = document.createElement('span')
        ink.className = 'Hero-line-ink'
        ink.textContent = lines[index]
        mask.append(ink)
        layer.append(mask)
      }
      block.element.append(layer)
      block.layer = layer
      animateLines(block)
    }

    const observer = new ResizeObserver(() => {
      if (!disposed && !ended) {
        try {
          texts.forEach(buildLines)
        } catch {
          finish()
        }
      }
    })
    texts.forEach(({ element }) => observer.observe(element))
    const reduceMotion = () => {
      if (motion.matches) finish()
    }
    motion.addEventListener('change', reduceMotion)

    function fade(element: HTMLElement, duration: number, startTime: number) {
      const animation = element.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration,
        easing: 'ease-in-out',
        fill: 'both',
      })
      animation.startTime = startTime
      animations.add(animation)
      return animation
    }

    async function run() {
      if (motion.matches || typeof hero.animate !== 'function') return finish()
      texts.forEach(buildLines)
      // Shared clock: logo and captions at 0ms, button at 250ms,
      // and the main heading at 500ms.
      const timeline = new Animation(
        new KeyframeEffect(null, [], { duration: revealDuration }),
        document.timeline,
      )
      clock = timeline
      animations.add(timeline)
      timeline.play()
      await timeline.ready
      if (disposed || ended) return
      const startTime = timeline.startTime
      if (typeof startTime !== 'number') return finish()

      fade(logo, tempo.logo, startTime)
      const buttonAnimation = fade(
        button,
        tempo.button,
        startTime + buttonStart,
      )
      buttonAnimation.addEventListener(
        'finish',
        () => {
          if (!disposed && !ended) button.inert = previousInert
        },
        { once: true },
      )
      texts.forEach(animateLines)
      await timeline.finished
      finish()
    }
    void run().catch(() => {
      if (!disposed && !ended) finish()
    })

    return () => {
      disposed = true
      observer.disconnect()
      motion.removeEventListener('change', reduceMotion)
      animations.forEach((animation) => animation.cancel())
      texts.forEach(clearBlock)
      button.inert = previousInert
    }
  }, [ref, ready])
}
