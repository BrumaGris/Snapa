import { useRef } from 'react'
import sliderImage1 from '../assets/slider/Slider-Img-1.webp'
import sliderImage2 from '../assets/slider/Slider-Img-2.webp'
import sliderImage3 from '../assets/slider/Slider-Img-3.webp'
import sliderImage4 from '../assets/slider/Slider-Img-4.webp'
import { useSliderScroll } from '../lib/useSliderScroll'
import './Slider.css'

const slides = [
  {
    title: '4-Lens Optical System',
    image: sliderImage1,
    alt: 'Close-up of the Snapa camera’s optical zoom lens',
  },
  {
    title: 'Sonar Autofocus',
    image: sliderImage2,
    alt: 'Close-up of the camera lens and autofocus controls',
  },
  {
    title: 'Powerful Integrated Flash',
    image: sliderImage3,
    alt: 'Close-up of the Snapa camera’s flash and viewfinder',
  },
  {
    title: 'Large-Format Instant Printing',
    image: sliderImage4,
    alt: 'Back of the Snapa camera printing an instant photograph',
  },
] as const

export function Slider() {
  const sectionRef = useRef<HTMLElement>(null)
  const scrollToSlide = useSliderScroll(sectionRef, slides.length)

  return (
    <section
      className="Slider-stage"
      id="slider"
      aria-labelledby="slider-heading"
      ref={sectionRef}
    >
      <div className="Slider">
        <div className="Slider-Img-wrap">
          {slides.map((slide, index) => (
            <img
              className="Slider-Img"
              src={slide.image}
              alt={slide.alt}
              width="915"
              height="1020"
              loading="lazy"
              data-active={index === 0 ? 'true' : undefined}
              aria-hidden={index === 0 ? undefined : true}
              key={slide.title}
            />
          ))}
        </div>

        <div className="Slider-right">
          <h2 className="Slider-title" id="slider-heading">
            Charactertistics
          </h2>
          <ol className="Slider-list">
            {slides.map((slide, index) => (
              <li
                className="Slider-list-item"
                data-active={index === 0 ? 'true' : undefined}
                key={slide.title}
              >
                <button
                  className="Slider-list-button"
                  type="button"
                  onClick={() => scrollToSlide(index)}
                  aria-label={`Show ${slide.title}`}
                  aria-current={index === 0 ? 'step' : undefined}
                >
                  <span className="Slider-list-number">
                    {String(index + 1).padStart(2, '0')}.
                  </span>
                  <span className="Slider-list-title">{slide.title}</span>
                </button>
                <span className="Slider-list-line" aria-hidden="true" />
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  )
}
