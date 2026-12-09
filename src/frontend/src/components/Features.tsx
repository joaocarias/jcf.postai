import { titleClass } from './styles.ts'

const features = [
  {
    title: 'Período e horário',
    text: 'Defina os dias da campanha, a janela do dia e o intervalo em horas entre um story e o seguinte. Fora dessa janela, nada é publicado.',
  },
  {
    title: 'Ordem da lista ou aleatória',
    text: 'Publique na ordem que você montou ou deixe o sistema sortear. No sorteio, cada story sai uma vez por volta, e a volta só recomeça quando todos tiverem saído.',
  },
  {
    title: 'Imagem no tamanho certo',
    text: 'As imagens são enquadradas em 1080 × 1920. Quando a imagem é pequena demais para o story, o sistema avisa.',
  },
  {
    title: 'Mais de uma campanha na conta',
    text: 'A campanha mais recente assume o horário, e as outras esperam. Um story que acabou de sair em uma campanha não volta logo em seguida em outra.',
  },
  {
    title: 'Envio na hora',
    text: 'Precisa postar agora? Envie um story avulso, fora de qualquer campanha.',
  },
  {
    title: 'Histórico de envios',
    text: 'Veja o que foi publicado em cada dia, com o horário e o resultado de cada envio.',
  },
]

function Features() {
  return (
    <section
      className="grid gap-x-columns gap-y-10 px-gutter py-section md:scroll-mt-16 md:grid-cols-[1fr_2fr]"
      id="recursos"
    >
      <h2 className={`${titleClass} text-title`}>O que o Post AI faz</h2>
      <dl className="border-t border-line">
        {features.map(({ title, text }) => (
          <div
            key={title}
            className="grid gap-x-8 gap-y-1 border-b border-line py-5 md:grid-cols-[13rem_1fr]"
          >
            <dt className="text-[1.125rem] leading-[1.3] font-extrabold">{title}</dt>
            <dd className="max-w-[40rem]">{text}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

export default Features
