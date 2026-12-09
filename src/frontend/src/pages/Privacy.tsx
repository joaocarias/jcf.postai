import Header from '../components/Header.tsx'
import { textLinkClass, titleClass } from '../components/styles.ts'

const contact = 'joaocariasdefranca@gmail.com'

const headingClass = 'mt-12 text-[1.375rem] leading-[1.2] font-extrabold'
const listClass = 'mt-3 space-y-2 pl-6'
const bulletsClass = `${listClass} list-disc`
const stepsClass = `${listClass} list-decimal`

/** Política de privacidade pública, exigida pelo Instagram e por outras plataformas. */
function Privacy() {
  return (
    <>
      <title>Política de privacidade | Post AI</title>
      <meta
        name="description"
        content="Como o Post AI trata os dados da conta do Instagram conectada, das imagens e do histórico de envios."
      />
      <Header />
      <main className="px-gutter py-section">
        <article className="max-w-[44rem]">
          <h1 className={`${titleClass} text-title`}>Política de privacidade</h1>
          <p className="mt-4 text-muted">Atualizada em 9 de dezembro de 2026.</p>
          <p className="mt-6 text-lead">
            O Post AI publica stories no Instagram de forma automática, em horários que a própria
            pessoa define. Esta política explica quais dados o sistema usa, para quê, onde ficam e
            como você pode apagá-los.
          </p>

          <h2 className={headingClass}>Quem usa o Post AI</h2>
          <p className="mt-3">
            O acesso é restrito: as contas de uso são criadas pelo administrador, e não há cadastro
            aberto ao público. Quem só visita esta página não precisa informar nada, e o site não
            usa anúncios nem ferramentas de medição de audiência.
          </p>

          <h2 className={headingClass}>Dados que o sistema usa</h2>
          <p className="mt-3">
            O Post AI só acessa uma conta do Instagram depois que o titular a conecta e autoriza o
            acesso. O sistema não recebe nem guarda a senha do Instagram. Com a autorização, ele
            usa:
          </p>
          <ul className={bulletsClass}>
            <li>
              o identificador e o nome de usuário da conta, para confirmar qual foi conectada;
            </li>
            <li>
              a chave de acesso fornecida pelo Instagram, para publicar em nome da conta, e a que
              serve para renová-la;
            </li>
            <li>
              o limite de publicações da conta, para não ultrapassar o que o Instagram permite;
            </li>
            <li>as imagens dos stories que o titular envia ao sistema;</li>
            <li>
              as campanhas criadas: nome, período, horários, intervalo e a lista de stories de cada
              uma;
            </li>
            <li>o histórico de envios: data, horário, resultado e o story publicado em cada um.</li>
          </ul>
          <p className="mt-3">
            Para quem tem uma conta de uso, o sistema guarda também o nome, o e-mail e a senha, esta
            última de forma criptografada, que não pode ser lida de volta. O sistema não coleta
            dados de seguidores, de quem vê os stories, mensagens, comentários nem de outras contas.
          </p>

          <h2 className={headingClass}>Para que os dados são usados</h2>
          <p className="mt-3">
            Somente para publicar stories na conta autorizada, nos horários da campanha, e para
            mostrar ao titular o que foi publicado. Não vendemos esses dados, não os usamos para
            publicidade e não os compartilhamos com terceiros para esse fim.
          </p>

          <h2 className={headingClass}>Onde ficam e com quem são compartilhados</h2>
          <ul className={bulletsClass}>
            <li>
              Os dados da conta, as campanhas e o histórico ficam no banco de dados do sistema, em
              um servidor da Amazon Web Services nos Estados Unidos. As chaves de acesso do
              Instagram são guardadas com criptografia.
            </li>
            <li>
              As imagens ficam em um armazenamento privado da Cloudflare, que pode processá-las fora
              do Brasil. Elas não ficam acessíveis ao público: o Instagram as baixa por um link
              temporário, gerado no momento da publicação, que vale por 15 minutos.
            </li>
            <li>
              Todo dia o sistema guarda uma cópia de segurança do banco nesse mesmo armazenamento
              privado. Cada cópia é apagada depois de 30 dias, e com isso um dado excluído do sistema sai
              também das cópias nesse prazo.
            </li>
            <li>
              A imagem de cada story é enviada ao Instagram no momento da publicação e passa a
              seguir as regras de lá.
            </li>
          </ul>
          <p className="mt-3">Fora isso, só compartilhamos dados quando a lei exigir.</p>

          <h2 className={headingClass}>Cookies</h2>
          <p className="mt-3">
            O sistema usa um único cookie, o de sessão, que mantém você conectado depois do login e
            é necessário para o funcionamento. Ele não serve para rastrear a navegação. Também
            guarda no navegador a sua preferência de tema, claro ou escuro.
          </p>

          <h2 className={headingClass}>Por quanto tempo ficam guardados</h2>
          <p className="mt-3">
            Os dados ficam guardados enquanto a conta estiver em uso ou até o titular pedir a
            exclusão. Ao desconectar a conta do Instagram no sistema, as chaves de acesso são
            apagadas do banco de dados. Excluir um story, uma campanha ou uma conta do sistema
            remove esses registros.
          </p>

          <h2 className={headingClass}>Como apagar os seus dados</h2>
          <ol className={stepsClass}>
            <li>
              No sistema, em <strong>Perfil</strong>, desconecte a conta do Instagram. As chaves de
              acesso são apagadas na hora.
            </li>
            <li>
              Nas configurações da sua conta do Instagram, em <strong>Apps e sites</strong>, retire
              a autorização do Post AI quando quiser.
            </li>
            <li>
              Para apagar tudo o que o sistema guarda sobre você, inclusive o histórico, escreva
              para o contato abaixo. Respondemos e apagamos em até 30 dias.
            </li>
          </ol>
          <p className="mt-3">
            Stories já publicados continuam no Instagram até expirarem ou serem excluídos por lá.
          </p>

          <h2 className={headingClass}>Seus direitos</h2>
          <p className="mt-3">
            Pela Lei Geral de Proteção de Dados (LGPD), você pode perguntar se temos dados seus e
            pedir acesso, correção ou exclusão. Escreva para o contato abaixo.
          </p>

          <h2 className={headingClass}>Pinterest</h2>
          <p className="mt-3">
            O sistema também tem uma integração com o Pinterest, para publicar pins na conta do
            titular. Ela segue as mesmas regras desta política: o acesso depende da autorização do
            titular, as chaves são guardadas com criptografia e são apagadas ao desconectar a conta.
          </p>

          <h2 className={headingClass}>Contato</h2>
          <p className="mt-3">
            O responsável pelos dados é o Post AI.{' '}
            <a className={textLinkClass} href={`mailto:${contact}`}>
              {contact}
            </a>
          </p>

          <h2 className={headingClass}>Mudanças nesta política</h2>
          <p className="mt-3">
            Se a forma de usar os dados mudar, atualizaremos esta página e a data no início dela.
          </p>
        </article>
      </main>
    </>
  )
}

export default Privacy
