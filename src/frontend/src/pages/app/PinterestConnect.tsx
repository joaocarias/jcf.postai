import { IconBrandPinterest, IconExternalLink } from '@tabler/icons-react'
import { useEffect, useState } from 'react'
import { ApiError } from '../../api/client.ts'
import { getPinterestApp, startAuthorization, type PinterestApp } from '../../api/pinterest.ts'
import type { Profile } from '../../api/profiles.ts'
import { ErrorMessage } from '../../components/Messages.tsx'
import { buttonClass, buttonIconClass, iconLinkClass } from '../../components/styles.ts'

/** Leva a pessoa ao Pinterest para autorizar o Post AI; a volta é em PinterestCallback. */
function PinterestConnect({ profile }: { profile: Profile }) {
  const [app, setApp] = useState<PinterestApp>()
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  useEffect(() => {
    getPinterestApp()
      .then(setApp)
      .catch(() => setError('Não foi possível carregar a conexão. Recarregue a página.'))
  }, [])

  async function handleConnect() {
    setError('')
    setPending(true)
    try {
      window.location.assign(await startAuthorization(profile.id))
    } catch (reason) {
      setError(
        (reason instanceof ApiError && reason.detail) || 'Não foi possível conectar. Tente de novo.',
      )
      setPending(false)
    }
  }

  return (
    <>
      {app && !app.isConfigured && <AppGuide redirectUri={app.redirectUri} />}
      {app?.isConfigured && (
        <>
          <p className="mb-5">
            Entre no Pinterest com a conta <strong>@{profile.username}</strong> e autorize o Post AI.
            A sua senha não passa por aqui.
          </p>
          <button className={buttonClass()} type="button" disabled={pending} onClick={handleConnect}>
            <IconBrandPinterest className={buttonIconClass} aria-hidden="true" />
            {pending ? 'Abrindo o Pinterest…' : 'Conectar com o Pinterest'}
          </button>
        </>
      )}
      <ErrorMessage>{error}</ErrorMessage>
    </>
  )
}

/** Passo a passo, feito uma única vez por quem cuida do servidor. Os nomes seguem o site do Pinterest, em inglês. */
function AppGuide({ redirectUri }: { redirectUri: string }) {
  return (
    <div className="w-full rounded-xl border border-line p-5">
      <h3 className="mb-1 font-bold">Antes de conectar, cadastre o app do Pinterest</h3>
      <p className="mb-3">Isso é feito uma única vez e vale para todos os perfis.</p>
      <ol className="list-decimal space-y-3 pl-5 marker:font-bold">
        <li>Use uma conta comercial do Pinterest. A conversão é gratuita, nas configurações da conta.</li>
        <li>
          Abra a página de apps do Pinterest e clique em <strong>Connect app</strong>. O nome do app
          não pode conter “Pinterest”.
          <div className="mt-1">
            <a
              className={iconLinkClass}
              href="https://developers.pinterest.com/apps/"
              target="_blank"
              rel="noreferrer"
            >
              Abrir os apps do Pinterest
              <IconExternalLink className={buttonIconClass} aria-hidden="true" />
              <span className="sr-only">(abre em outra aba)</span>
            </a>
          </div>
        </li>
        <li>
          Espere o e-mail que aprova o acesso <strong>Trial</strong>. Com ele, só você vê os pins
          criados pelo app. Para aparecerem a todos, peça depois o acesso <strong>Standard</strong>.
        </li>
        <li>
          No app, em <strong>Redirect URIs</strong>, adicione exatamente este endereço:
          <code className="mt-1 block rounded-lg bg-fill px-3 py-2 wrap-anywhere select-all">
            {redirectUri}
          </code>
        </li>
        <li>
          Copie o <strong>App ID</strong> e o <strong>App secret</strong> para{' '}
          <code className="wrap-anywhere">PINTEREST_APP_ID</code> e{' '}
          <code className="wrap-anywhere">PINTEREST_APP_SECRET</code>, no arquivo <code>.env</code> do
          servidor, e reinicie o Post AI.
        </li>
      </ol>
      <p className="mt-4 font-semibold">
        Não compartilhe o App secret: ele identifica o Post AI no Pinterest.
      </p>
    </div>
  )
}

export default PinterestConnect
