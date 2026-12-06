import { useState } from 'react'
import { Link } from 'react-router'
import Poster, { type PosterColor, type PosterLine } from './Poster.tsx'

type Example = {
  idea: string
  caption: string
  color: PosterColor
  lines: PosterLine[]
}

const examples: Example[] = [
  {
    idea: 'Sábado tem pão saindo do forno às 7h',
    caption: 'Sábado o forno liga cedo. Às 7h tem pão quentinho esperando por você.',
    color: 'pink',
    lines: [
      { text: 'PÃO', height: 120, gap: 52 },
      { text: 'QUENTINHO', height: 48, gap: 18 },
      { text: 'SÁBADO', height: 56, gap: 28 },
      { text: '7 HORAS', height: 40, gap: 16 },
    ],
  },
  {
    idea: 'Banho com 20% de desconto às terças',
    caption: 'Terça é dia de pet cheiroso: banho com 20% de desconto. Chame a gente e marque o horário.',
    color: 'green',
    lines: [
      { text: 'TERÇA', height: 72, gap: 24 },
      { text: 'É DIA DE', height: 36, gap: 32 },
      { text: 'BANHO', height: 112, gap: 18 },
      { text: '20% OFF', height: 64, gap: 18 },
    ],
  },
  {
    idea: 'Abri turma de violão para iniciantes',
    caption: 'Nunca tocou? Melhor ainda. A nova turma de violão começa do zero, no seu ritmo.',
    color: 'white',
    lines: [
      { text: 'VIOLÃO', height: 84, gap: 44 },
      { text: 'DO ZERO', height: 56, gap: 18 },
      { text: 'NOVA', height: 108, gap: 18 },
      { text: 'TURMA', height: 34, gap: 16 },
    ],
  },
]

function Hero() {
  const [selected, setSelected] = useState(0)

  return (
    <section className="hero" id="home">
      <div className="hero-text">
        <h1>Sua ideia vira post</h1>
        <p className="lead">
          Escreva em uma frase o que você quer divulgar. O Post AI cria a arte e a legenda para as
          suas redes sociais.
        </p>
        <div className="actions">
          <Link className="button" to="/#sobre">
            Ver como funciona
          </Link>
          <Link className="text-link" to="/#contato">
            Falar com a gente
          </Link>
        </div>
      </div>

      <div className="demo">
        <fieldset className="ideas">
          <legend>Escolha uma ideia de exemplo</legend>
          {examples.map((example, index) => (
            <label key={example.idea}>
              <input
                type="radio"
                name="idea"
                checked={index === selected}
                onChange={() => setSelected(index)}
              />
              {example.idea}
            </label>
          ))}
        </fieldset>

        <div className="result">
          <div className="wall">
            {examples.map((example, index) => {
              const position = (index - selected + examples.length) % examples.length
              return (
                <div
                  key={example.idea}
                  className={`sheet sheet-${position}`}
                  aria-hidden={position !== 0}
                >
                  <Poster lines={example.lines} color={example.color} />
                </div>
              )
            })}
          </div>
          <p className="caption" aria-live="polite">
            {examples[selected].caption}
          </p>
        </div>
      </div>
    </section>
  )
}

export default Hero
