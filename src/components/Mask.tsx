import { useLayoutEffect, useRef } from 'react'
import maskImage1 from '../assets/mask/Mask-Img-1.webp'
import maskImage2 from '../assets/mask/Mask-Img-2.webp'
import maskImage3 from '../assets/mask/Mask-Img-3.webp'
import './Mask.css'

// The images are named by subject, not by the order of the Figma layers.
const maskSlides = [
  {
    title: 'Physical Shutter\nButton',
    description:
      'A mechanical shutter button with tactile feedback makes every shot feel deliberate.',
    image: maskImage1,
    alt: 'Snapa camera with a physical shutter button',
  },
  {
    title: 'Flat Base\n+ Stability',
    description:
      'A flat base allows the camera to stand securely on tables, shelves, or other flat surfaces.',
    image: maskImage3,
    alt: 'Snapa camera standing on a flat surface',
  },
  {
    title: 'Thumb Rest\nBuilt In',
    description:
      'A discreet rear thumb rest improves stability and control during one-handed shooting.',
    image: maskImage2,
    alt: 'Rear view of the Snapa camera with a thumb rest',
  },
] as const

export function Mask() {
  const stageRef = useRef<HTMLElement>(null)

  useLayoutEffect(() => {
    const stage = stageRef.current!
    const previous =
      stage.previousElementSibling?.querySelector<HTMLElement>('.Slider')
    const layers = [...stage.querySelectorAll<HTMLElement>('.Mask-rotator')]
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0

    function update() {
      frame = 0
      const viewport =
        stage.querySelector<HTMLElement>('.Mask-pin')!.clientHeight
      if (!viewport) return
      const top = stage.getBoundingClientRect().top
      const coverage = Math.min(1, Math.max(0, (viewport - top) / viewport))
      previous?.style.setProperty(
        '--mask-cover-opacity',
        String(coverage * 0.5),
      )
      // Once Mask has fully covered Slider, hold its first slide for half a
      // screen. The next two screens each turn one covering slide by 90°.
      const progress = -top / viewport - 0.5
      layers.forEach((layer, index) => {
        const fraction = Math.min(1, Math.max(0, progress - index))
        const angle = motion.matches ? (fraction >= 1 ? 90 : 0) : fraction * 90
        layer.style.setProperty('--mask-angle', `${angle}deg`)
      })
    }

    function schedule() {
      if (!frame) frame = window.requestAnimationFrame(update)
    }

    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    motion.addEventListener('change', schedule)
    update()
    return () => {
      window.cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      motion.removeEventListener('change', schedule)
      previous?.style.removeProperty('--mask-cover-opacity')
    }
  }, [])

  return (
    <section
      className="Mask-stage"
      id="mask"
      ref={stageRef}
      aria-label="Camera details"
    >
      <div className="Mask-pin">
        {maskSlides.map((slide, index) => (
          <div
            className={`Mask-slide${index < maskSlides.length - 1 ? ' Mask-rotator' : ''}`}
            key={slide.title}
          >
            <div className="Mask-content">
              <img
                className="Mask-image"
                src={slide.image}
                alt={slide.alt}
                width="1920"
                height="1080"
                loading="lazy"
              />
              <div className="Mask-overlay">
                <h2 className="Mask-title">{slide.title}</h2>
                <p className="Mask-sub">{slide.description}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
