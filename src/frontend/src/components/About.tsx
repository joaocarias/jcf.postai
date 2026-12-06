import { titleClass } from './styles.ts'

const steps = [
  {
    title: 'Conte a ideia',
    text: 'Uma promoção, uma novidade, um aviso. Uma frase já basta.',
  },
  {
    title: 'Receba o post',
    text: 'A IA monta a arte e escreve a legenda a partir do que você contou.',
  },
  {
    title: 'Ajuste e publique',
    text: 'Mude o que quiser. Nada vai ao ar sem a sua aprovação.',
  },
]

function About() {
  return (
    <section className="bg-story-deep px-gutter py-section text-white md:scroll-mt-16" id="sobre">
      <div className="grid items-end gap-x-columns gap-y-6 md:grid-cols-2">
        <h2 className={`${titleClass} text-title`}>
          Para quem cuida do negócio e ainda precisa postar
        </h2>
        <p className="max-w-[34rem] text-lead">
          O Post AI ajuda pequenos negócios e profissionais autônomos a manter as redes sociais em
          dia. Você conhece o seu cliente e sabe o que quer dizer. A inteligência artificial cuida
          do texto e do visual.
        </p>
      </div>
      <ol className="mt-[clamp(3rem,6vw,5rem)] grid gap-x-[clamp(1.5rem,4vw,4rem)] gap-y-10 md:grid-cols-3">
        {steps.map(({ title, text }, index) => (
          <li key={title} className="flex gap-[1.1rem]">
            <span
              className="text-[5.5rem] leading-[0.8] font-black font-stretch-[62%]"
              aria-hidden="true"
            >
              {index + 1}
            </span>
            <div>
              <h3 className="text-[1.375rem] leading-[1.2] font-extrabold">{title}</h3>
              <p className="mt-[0.4rem]">{text}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  )
}

export default About
