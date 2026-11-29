import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import Lenis from 'lenis'
import 'lenis/dist/lenis.css'
import { BigPrint } from './components/BigPrint'
import { Choose } from './components/Choose'
import { Footer } from './components/Footer'
import { Hero } from './components/Hero'
import { HeroPreloader } from './components/HeroPreloader'
import { Intro } from './components/Intro'
import { Mask } from './components/Mask'
import { Popup } from './components/Popup'
import { Slider } from './components/Slider'
import { Steps } from './components/Steps'
import { smoothScroll } from './lib/smoothScroll'
import {
  activeSection,
  readSection,
  sectionKey,
  sectionNode,
  type SectionName,
} from './lib/restoreSection'
import './App.css'

// Snapshot once, before preloader scroll locking or StrictMode remounts.
const savedSection = readSection()

function App() {
  const contentRef = useRef<HTMLElement>(null)
  const [loading, setLoading] = useState(true)
  const [popupOpen, setPopupOpen] = useState(false)
  const orderTriggerRef = useRef<HTMLElement | null>(null)
  const openOrder = useCallback(() => {
    orderTriggerRef.current = document.activeElement as HTMLElement | null
    setPopupOpen(true)
  }, [])
  const closeOrder = useCallback(() => setPopupOpen(false), [])
  const completeIntro = useCallback(() => setLoading(false), [])
  const prepareRestoredSection = useCallback(async () => {
    if (!savedSection || savedSection === 'hero') return
    const root = contentRef.current!
    const section = sectionNode(root, savedSection)
    if (!section) return
    section.dataset.restored = 'true'
    // Move the actual page while the opaque overlay is still on top. Never
    // replay the pinned stage's internal slides or reveal the Hero underneath.
    const top = window.scrollY + section.getBoundingClientRect().top
    window.scrollTo({ top, behavior: 'instant' })
    if (Math.abs(window.scrollY - top) > 2) {
      const html = document.documentElement
      const lock = html.style.overflow
      html.style.overflow = 'auto'
      window.scrollTo({ top, behavior: 'instant' })
      html.style.overflow = lock
    }
    const imageSelectors: Partial<Record<SectionName, string>> = {
      slider: '.Slider-Img:first-child',
      mask: '.Mask-slide:first-child .Mask-image',
      'big-print': '.BigPrint-pin img',
      choose: '.Choose-img:first-child',
      steps: '.steps-phone-img:last-child, .Steps-phone-frame',
      footer: '.Footer-bg img',
    }
    const imageSelector = imageSelectors[savedSection]
    if (!imageSelector) return
    const images = section.querySelectorAll<HTMLImageElement>(imageSelector)
    await Promise.all(
      [...images].map(async (image) => {
        image.loading = 'eager'
        await image.decode().catch(() => {})
      }),
    )
  }, [])

  useLayoutEffect(() => {
    if (loading) window.scrollTo(0, 0)
  }, [loading])

  useEffect(() => {
    if (loading) return
    const remember = () => {
      try {
        sessionStorage.setItem(sectionKey, activeSection(contentRef.current!))
      } catch {
        // Storage may be disabled; the page remains usable without it.
      }
    }
    window.addEventListener('scroll', remember, { passive: true })
    window.addEventListener('pagehide', remember)
    return () => {
      window.removeEventListener('scroll', remember)
      window.removeEventListener('pagehide', remember)
    }
  }, [loading])

  useEffect(() => {
    if (loading) return
    const lenis = new Lenis({
      autoRaf: true,
      lerp: 0.12,
      duration: 0.8,
      easing: (t) => 1 - Math.pow(1 - t, 3),
      anchors: true,
    })
    smoothScroll.current = lenis
    return () => {
      smoothScroll.current = null
      lenis.destroy()
    }
  }, [loading])

  return (
    <>
      <main
        ref={contentRef}
        inert={loading || popupOpen}
        aria-busy={loading}
        data-restoring={
          savedSection && savedSection !== 'hero' ? 'true' : undefined
        }
      >
        <div className="HeroIntro">
          <Hero
            introReady={!loading}
            restored={!!savedSection && savedSection !== 'hero'}
            onOrder={openOrder}
          />
          <Intro />
        </div>
        <Slider />
        <Mask />
        <BigPrint />
        <Choose />
        <Steps />
        <Footer onOrder={openOrder} />
      </main>
      {popupOpen && (
        <Popup onExited={closeOrder} returnFocus={orderTriggerRef} />
      )}
      {loading && (
        <>
          <span className="sr-only" role="status">
            Loading Snapa
          </span>
          <HeroPreloader
            contentRef={contentRef}
            onComplete={completeIntro}
            returning={!!savedSection && savedSection !== 'hero'}
            onBeforeFade={prepareRestoredSection}
          />
        </>
      )}
    </>
  )
}

export default App
