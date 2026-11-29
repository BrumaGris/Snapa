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
import { Hero } from './components/Hero'
import { HeroPreloader } from './components/HeroPreloader'
import { Intro } from './components/Intro'
import { Mask } from './components/Mask'
import { Slider } from './components/Slider'
import { Steps } from './components/Steps'
import { smoothScroll } from './lib/smoothScroll'
import './App.css'

function App() {
  const contentRef = useRef<HTMLElement>(null)
  const [loading, setLoading] = useState(true)
  const completeIntro = useCallback(() => {
    window.scrollTo(0, 0)
    setLoading(false)
  }, [])

  // Keep the reset in the same paint as revealing Hero; the early restoration
  // policy in index.html prevents the browser from returning to a pinned slide.
  useLayoutEffect(() => {
    window.scrollTo(0, 0)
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
      <main ref={contentRef} inert={loading} aria-busy={loading}>
        <div className="HeroIntro">
          <Hero introReady={!loading} />
          <Intro />
        </div>
        <Slider />
        <Mask />
        <BigPrint />
        <Choose />
        <Steps />
      </main>
      {loading && (
        <>
          <span className="sr-only" role="status">
            Loading Snapa
          </span>
          <HeroPreloader contentRef={contentRef} onComplete={completeIntro} />
        </>
      )}
    </>
  )
}

export default App
