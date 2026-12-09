import { useState } from 'react'
import { Link } from 'react-router'
import Poster, { type PosterColor, type PosterLine } from './Poster.tsx'
import { buttonClass, textLinkClass } from './styles.ts'

type Story = {
  time: string
  title: string
  caption: string
  color: PosterColor
  lines: PosterLine[]
}

/** Uma campanha de exemplo: das 8h às 20h, um story a cada 2 horas. */
const queue: Story[] = [
  {
    time: '10:00',
    title: 'Pão quentinho de sábado',
    caption: 'Às 10:00 este story vai ao ar. Você não precisa abrir o Instagram.',
    color: 'red',
    lines: [
      { text: 'PÃO', height: 120, gap: 52 },
      { text: 'QUENTINHO', height: 48, gap: 18 },
      { text: 'SÁBADO', height: 56, gap: 28 },
      { text: '7 HORAS', height: 40, gap: 16 },
    ],
  },
  {
    time: '12:00',
    title: 'Banho com 20% de desconto',
    caption: 'Duas horas depois sai o próximo da fila. O intervalo é o que você escolher.',
    color: 'black',
    lines: [
      { text: 'TERÇA', height: 72, gap: 24 },
      { text: 'É DIA DE', height: 36, gap: 32 },
      { text: 'BANHO', height: 112, gap: 18 },
      { text: '20% OFF', height: 64, gap: 18 },
    ],
  },
  {
    time: '14:00',
    title: 'Turma de violão para iniciantes',
    caption: 'Nenhum story se repete antes de todos os outros da campanha terem saído.',
    color: 'white',
    lines: [
      { text: 'VIOLÃO', height: 84, gap: 44 },
      { text: 'DO ZERO', height: 56, gap: 18 },
      { text: 'NOVA', height: 108, gap: 18 },
      { text: 'TURMA', height: 34, gap: 16 },
    ],
  },
]

/** Posição de cada story na pilha; o primeiro fica na frente. */
const sheetPositions = [
  'z-3 -rotate-[1.5deg]',
  'z-2 translate-x-[12%] translate-y-[2%] rotate-[5deg]',
  'z-1 -translate-x-[12%] translate-y-[1%] -rotate-[7deg]',
]

function Hero() {
  const [selected, setSelected] = useState(0)

  return (
    <section
      className="grid gap-x-columns gap-y-10 overflow-x-clip px-gutter pt-[clamp(1.5rem,4vw,3.5rem)] pb-section md:scroll-mt-16 md:grid-cols-2 md:grid-rows-[auto_1fr]"
      id="home"
    >
      <div>
        <h1 className="text-hero leading-[0.86] font-black text-balance font-stretch-[62%]">
          Seus stories saem sozinhos
        </h1>
        <p className="mt-6 max-w-lg text-lead">
          Cadastre as imagens, escolha o período e o intervalo. O Post AI publica um story por vez
          no seu Instagram, no horário certo, mesmo com você longe do celular.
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
        <legend className="mb-2 font-bold">A fila de stories de uma campanha</legend>
        {queue.map((story, index) => (
          <label
            key={story.title}
            className="flex cursor-pointer items-baseline gap-3 py-2 has-checked:font-bold"
          >
            <input
              className="size-[1.1rem] flex-none translate-y-[0.15rem] accent-brand"
              type="radio"
              name="story"
              checked={index === selected}
              onChange={() => setSelected(index)}
            />
            <span className="w-12 flex-none tabular-nums">{story.time}</span>
            {story.title}
          </label>
        ))}
      </fieldset>

      <div className="w-[min(62%,17rem)] justify-self-center max-md:mt-2 md:col-start-2 md:row-span-2 md:row-start-1 md:w-[min(68%,19rem)]">
        <div className="relative aspect-9/16">
          {queue.map((story, index) => {
            const position = (index - selected + queue.length) % queue.length
            return (
              <div
                key={story.title}
                className={`absolute inset-0 transition-[translate,rotate] duration-450 ease-sheet motion-reduce:transition-none ${sheetPositions[position]}`}
                aria-hidden={position !== 0}
              >
                <Poster lines={story.lines} color={story.color} story />
              </div>
            )
          })}
        </div>
        <p className="mt-10 min-h-[4.65em] font-medium" aria-live="polite">
          {queue[selected].caption}
        </p>
      </div>
    </section>
  )
}

export default Hero
