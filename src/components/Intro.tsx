import { useLayoutEffect, useRef } from 'react'
import './Intro.css'

// Read the actual browser wraps from the native text; animated copies never
// influence layout or the accessible text.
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
      if (!rect.width || !rect.height) continue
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

type Block = {
  element: HTMLElement
  source: HTMLElement
  layer: HTMLSpanElement | null
  animations: Animation[]
  layout: string
}

export function Intro() {
  const sectionRef = useRef<HTMLElement>(null)
  const contentRef = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const section = sectionRef.current!
    const hero = section.previousElementSibling as HTMLElement
    if (!hero?.classList.contains('Hero')) return

    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const blocks: Block[] = [
      section.querySelector<HTMLElement>(
        '.Intro-description[data-intro-lines]',
      ),
      section.querySelector<HTMLElement>('.Intro-title[data-intro-lines]'),
    ]
      .filter((element): element is HTMLElement => element !== null)
      .map((element) => ({
        element,
        source: element.querySelector<HTMLElement>('.Intro-text-source')!,
        layer: null,
        animations: [],
        layout: '',
      }))
    let frame = 0
    let entered = false
    let disposed = false
    const duration = 1200
    const lineStagger = 100
    const startCoverage = 0.7
    const resetCoverage = 0.3
    const clamp = (value: number) => Math.max(0, Math.min(1, value))

    function clear(block: Block) {
      block.animations.forEach((animation) => animation.cancel())
      block.animations = []
      block.layer?.remove()
      block.layer = null
    }

    function build(block: Block, force = false) {
      const rect = block.element.getBoundingClientRect()
      const lineHeight = Number.parseFloat(
        getComputedStyle(block.element).lineHeight,
      )
      const layout = `${rect.width}/${rect.height}/${lineHeight}`
      if (!force && block.layout === layout && block.layer) return
      // Preserve the animation's clock across changes of width or loaded fonts.
      const time = block.animations[0]?.currentTime
      clear(block)
      block.layout = layout
      const lines = renderedLines(block.source)
      if (!lines.length) return
      const layer = document.createElement('span')
      layer.className = 'Intro-line-layer'
      layer.setAttribute('aria-hidden', 'true')
      lines.forEach((line, index) => {
        const mask = document.createElement('span')
        mask.className = 'Intro-line-mask'
        mask.style.top = `${index * lineHeight}px`
        mask.style.height = `${lineHeight}px`
        if (index === lines.length - 1) mask.dataset.lastLine = 'true'
        const ink = document.createElement('span')
        ink.className = 'Intro-line-ink'
        ink.textContent = line
        mask.append(ink)
        layer.append(mask)
        const animation = ink.animate(
          [
            { transform: 'translate3d(0, calc(100% + 0.25em), 0)' },
            { transform: 'translate3d(0, 0, 0)' },
          ],
          {
            duration,
            delay: index * lineStagger,
            easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
            fill: 'both',
          },
        )
        animation.pause()
        animation.currentTime = time ?? 0
        if (entered) animation.play()
        block.animations.push(animation)
      })
      block.element.append(layer)
      block.layer = layer
      block.element.dataset.linesReady = 'true'
    }

    function buildAll(force = false) {
      blocks.forEach((block) => build(block, force))
    }

    function update() {
      frame = 0
      const introTop = section.getBoundingClientRect().top
      const coverage = clamp(
        (window.innerHeight - introTop) / window.innerHeight,
      )
      // Keep Hero shading in sync with the section crossing the viewport.
      hero.style.setProperty('--hero-cover-opacity', String(coverage * 0.5))
      if (motion.matches) return
      if (coverage >= startCoverage && !entered) {
        entered = true
        blocks.forEach((block) =>
          block.animations.forEach((animation) => animation.play()),
        )
      } else if (coverage < resetCoverage && entered) {
        // Keep the reveal through the upward scroll; rewind only near the start.
        entered = false
        blocks.forEach((block) =>
          block.animations.forEach((animation) => {
            animation.pause()
            animation.currentTime = 0
          }),
        )
      }
    }
    function schedule() {
      if (!frame) frame = window.requestAnimationFrame(update)
    }
    const observer = new ResizeObserver(() => {
      if (!motion.matches) buildAll()
      schedule()
    })
    blocks.forEach((block) => observer.observe(block.element))
    const onMotionChange = () => {
      if (!motion.matches) buildAll(true)
      schedule()
    }
    motion.addEventListener('change', onMotionChange)
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    if (!motion.matches) buildAll()
    update()
    void document.fonts.ready.then(() => {
      if (!disposed && !motion.matches) buildAll(true)
    })

    return () => {
      disposed = true
      window.cancelAnimationFrame(frame)
      observer.disconnect()
      motion.removeEventListener('change', onMotionChange)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      blocks.forEach((block) => {
        clear(block)
        delete block.element.dataset.linesReady
      })
      hero.style.removeProperty('--hero-cover-opacity')
    }
  }, [])

  return (
    <section className="Intro" aria-labelledby="intro-title" ref={sectionRef}>
      <div className="Intro-content" ref={contentRef}>
        <h2 className="Intro-title" id="intro-title" data-intro-lines>
          <span className="Intro-text-source">
            Snapa is a new generation instant camera built for people who want
            better photos and real printed memories.
          </span>
        </h2>
        <p className="Intro-description" data-intro-lines>
          <span className="Intro-text-source">
            Instant photography reimagined with clean design, powerful features,
            and photographs worth keeping.
          </span>
        </p>
      </div>
    </section>
  )
}
