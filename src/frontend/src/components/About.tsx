import { titleClass } from './styles.ts'

const steps = [
  {
    title: 'Cadastre os stories',
    text: 'Conecte a conta do Instagram e envie as imagens. Cada uma é enquadrada no tamanho do story, 1080 × 1920.',
  },
  {
    title: 'Monte a campanha',
    text: 'Escolha os dias, o horário de início e de fim, o intervalo entre os stories e a ordem: a da lista ou aleatória.',
  },
  {
    title: 'Deixe publicar',
    text: 'Um story sai por vez, na hora marcada. Você acompanha cada envio na tela de Envios.',
  },
]

function About() {
  return (
    <section className="bg-story-deep px-gutter py-section text-white md:scroll-mt-16" id="sobre">
      <div className="grid items-end gap-x-columns gap-y-6 md:grid-cols-2">
        <h2 className={`${titleClass} text-title`}>
          Para quem posta stories todos os dias e não quer ficar de plantão
        </h2>
        <p className="max-w-[34rem] text-lead">
          O Post AI cuida da rotina dos stories do seu Instagram. Você monta a campanha uma vez, e
          ele publica no ritmo que você definiu, sem repetir um story antes de todos os outros terem
          saído.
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
