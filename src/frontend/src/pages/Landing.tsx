import { useEffect } from 'react'
import { useLocation } from 'react-router'
import About from '../components/About.tsx'
import Contact from '../components/Contact.tsx'
import Header from '../components/Header.tsx'
import Hero from '../components/Hero.tsx'

function Landing() {
  const location = useLocation()

  // O roteador não rola até a âncora; location muda a cada clique, mesmo repetido.
  useEffect(() => {
    if (location.hash) {
      // O navegador interrompe a rolagem suave durante o carregamento da página.
      const isFirstLoad = location.key === 'default'
      document
        .getElementById(location.hash.slice(1))
        ?.scrollIntoView({ behavior: isFirstLoad ? 'instant' : 'auto' })
    }
  }, [location])

  return (
    <>
      <title>Post AI: sua ideia vira post</title>
      <Header />
      <main>
        <Hero />
        <About />
        <Contact />
      </main>
    </>
  )
}

export default Landing
