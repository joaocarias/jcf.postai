import { IconExternalLink } from '@tabler/icons-react'
import { buttonIconClass, iconLinkClass } from '../../components/styles.ts'

/** Passo a passo para gerar o token no painel da Meta. Os nomes seguem o painel em português. */
function TokenGuide({ username }: { username: string }) {
  return (
    <div className="w-full rounded-xl border border-line p-5">
      <h3 className="mb-3 font-bold">Como conseguir o token de acesso</h3>
      <ol className="list-decimal space-y-3 pl-5 marker:font-bold">
        <li>
          No aplicativo do Instagram, abra as configurações de <strong>@{username}</strong> e mude
          para uma conta profissional: Empresa ou Criador de conteúdo.
        </li>
        <li>
          Entre no painel da Meta para desenvolvedores e crie um app com o caso de uso{' '}
          <strong>Gerenciar mensagens e conteúdo no Instagram</strong>.
          <div className="mt-1">
            <a
              className={iconLinkClass}
              href="https://developers.facebook.com/apps/"
              target="_blank"
              rel="noreferrer"
            >
              Abrir o painel da Meta
              <IconExternalLink className={buttonIconClass} aria-hidden="true" />
              <span className="sr-only">(abre em outra aba)</span>
            </a>
          </div>
        </li>
        <li>
          No app, abra <strong>Casos de uso</strong> e clique em <strong>Personalizar</strong>.
        </li>
        <li>
          No menu ao lado, abra <strong>Configuração da API com login unificado</strong>. Se aparecer
          o aviso de portfólio empresarial, clique em <strong>+ Portfólio empresarial</strong> e
          escolha ou crie o seu.
        </li>
        <li>
          Crie uma configuração com as permissões <code>instagram_basic</code> e{' '}
          <code className="wrap-anywhere">instagram_content_publish</code>. Nela também aparece a
          validade do token.
        </li>
        <li>
          Na parte de gerar tokens de acesso, abra a janela de adicionar pessoas e marque{' '}
          <strong>Testador do Instagram</strong>, no fim da lista. No campo de busca, digite{' '}
          <strong>{username}</strong>, sem o @, clique na conta que aparecer e depois em{' '}
          <strong>Adicionar</strong>.
          <p className="mt-1">
            Se aparecer “Invalid id”, apague o nome e escolha a conta na lista de sugestões. Confira
            também se ela é profissional e pública.
          </p>
        </li>
        <li>
          Entre em instagram.com com @{username} e aceite o convite em Configurações &gt; Permissões
          do site &gt; Apps e sites &gt; Convites de testador.
        </li>
        <li>
          De volta ao painel, clique em <strong>Gerar token</strong> e autorize a conta. O token
          aparece uma única vez.
        </li>
        <li>Copie o token, cole no campo abaixo e clique em “Conectar conta”.</li>
      </ol>
      <p className="mt-4">
        O token de acesso não é a “chave de acesso” da Conta Meta, que serve só para entrar na conta
        sem senha.
      </p>
      <p className="mt-4 font-semibold">
        Não compartilhe o token: quem tem acesso a ele pode publicar na sua conta.
      </p>
    </div>
  )
}

export default TokenGuide
