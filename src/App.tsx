import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import { Hero } from './components/Hero'
import { HeroPreloader } from './components/HeroPreloader'
import { Intro } from './components/Intro'
import './App.css'

function App() {
  const contentRef = useRef<HTMLElement>(null)
  const [loading, setLoading] = useState(true)
  const completeIntro = useCallback(() => setLoading(false), [])

  // A restored scroll position can put Intro over Hero as soon as the
  // preloader releases scrolling. Begin the landing sequence at the top.
  useLayoutEffect(() => {
    if (!loading) window.scrollTo(0, 0)
  }, [loading])

  return (
    <>
      <main ref={contentRef} inert={loading} aria-busy={loading}>
        <div className="HeroIntro">
          <Hero introReady={!loading} />
          <Intro />
        </div>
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
