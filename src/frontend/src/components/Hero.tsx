import { useState } from 'react'
import { Link } from 'react-router'
import Poster, { type PosterColor, type PosterLine } from './Poster.tsx'
import { buttonClass, textLinkClass } from './styles.ts'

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

/** Posição de cada cartaz na pilha; o primeiro fica na frente. */
const sheetPositions = [
  'z-3 -rotate-[1.5deg]',
  'z-2 translate-x-[9%] translate-y-[2%] rotate-[5deg]',
  'z-1 -translate-x-[9%] translate-y-[1%] -rotate-[7deg]',
]

function Hero() {
  const [selected, setSelected] = useState(0)

  return (
    <section
      className="grid gap-x-columns gap-y-10 overflow-x-clip bg-wall px-gutter pt-[clamp(1.5rem,4vw,3.5rem)] pb-section md:scroll-mt-16 md:grid-cols-2 md:grid-rows-[auto_1fr]"
      id="home"
    >
      <div>
        <h1 className="text-hero leading-[0.86] font-black text-balance font-stretch-[62%]">
          Sua ideia vira post
        </h1>
        <p className="mt-6 max-w-lg text-lead">
          Escreva em uma frase o que você quer divulgar. O Post AI cria a arte e a legenda para as
          suas redes sociais.
        </p>
        <div className="mt-7 flex flex-wrap items-center gap-x-7 gap-y-4">
          <Link className={buttonClass()} to="/#sobre">
            Ver como funciona
          </Link>
          <Link className={textLinkClass} to="/#contato">
            Falar com a gente
          </Link>
        </div>
      </div>

      <fieldset className="max-w-lg min-w-0">
        <legend className="mb-2 font-bold">Escolha uma ideia de exemplo</legend>
        {examples.map((example, index) => (
          <label
            key={example.idea}
            className="flex cursor-pointer items-baseline gap-3 py-2 has-checked:font-bold"
          >
            <input
              className="size-[1.1rem] flex-none translate-y-[0.15rem] accent-ink"
              type="radio"
              name="idea"
              checked={index === selected}
              onChange={() => setSelected(index)}
            />
            {example.idea}
          </label>
        ))}
      </fieldset>

      <div className="w-[min(82%,22rem)] justify-self-center max-md:mt-2 md:col-start-2 md:row-span-2 md:row-start-1 md:w-[min(100%,25rem)]">
        <div className="relative aspect-3/4">
          {examples.map((example, index) => {
            const position = (index - selected + examples.length) % examples.length
            return (
              <div
                key={example.idea}
                className={`absolute inset-0 transition-[translate,rotate] duration-450 ease-sheet motion-reduce:transition-none ${sheetPositions[position]}`}
                aria-hidden={position !== 0}
              >
                <Poster lines={example.lines} color={example.color} />
              </div>
            )
          })}
        </div>
        <p className="mt-10 min-h-[4.65em] font-medium" aria-live="polite">
          {examples[selected].caption}
        </p>
      </div>
    </section>
  )
}

export default Hero
