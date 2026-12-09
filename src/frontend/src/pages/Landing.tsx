import { useEffect } from 'react'
import { useLocation } from 'react-router'
import About from '../components/About.tsx'
import Contact from '../components/Contact.tsx'
import Features from '../components/Features.tsx'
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
      <title>Post AI: seus stories no Instagram, no horário certo</title>
      <meta
        name="description"
        content="Cadastre os stories, monte a campanha e deixe o Post AI publicar no seu Instagram, no horário certo."
      />
      <Header />
      <main>
        <Hero />
        <About />
        <Features />
        <Contact />
      </main>
    </>
  )
}

export default Landing
