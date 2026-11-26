import { useCallback, useRef, useState } from 'react'
import { Hero } from './components/Hero'
import { HeroPreloader } from './components/HeroPreloader'

function App() {
  const contentRef = useRef<HTMLElement>(null)
  const [loading, setLoading] = useState(true)
  const completeIntro = useCallback(() => setLoading(false), [])

  return (
    <>
      <main ref={contentRef} inert={loading} aria-busy={loading}>
        <Hero introReady={!loading} />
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
