import {
  IconAlertTriangle,
  IconCheck,
  IconPlugConnected,
  IconPlugConnectedX,
} from '@tabler/icons-react'
import { useEffect, useRef, useState, type SubmitEvent } from 'react'
import { useLocation } from 'react-router'
import { ApiError } from '../../api/client.ts'
import {
  connectProfile,
  disconnectProfile,
  type InstagramProfile,
} from '../../api/instagramProfiles.ts'
import { Field } from '../../components/Field.tsx'
import { ErrorMessage } from '../../components/Messages.tsx'
import { buttonClass, buttonIconClass, formClass, secondaryButtonClass } from '../../components/styles.ts'
import TokenGuide from './TokenGuide.tsx'

type Props = {
  profile: InstagramProfile
  onChange: (isConnected: boolean) => void
}

/** Conecta o perfil à conta do Instagram por um token gerado no painel da Meta. */
function ConnectionSection({ profile, onChange }: Props) {
  const { hash } = useLocation()
  const section = useRef<HTMLElement>(null)
  const [tokenError, setTokenError] = useState<string>()
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  // O alerta da lista de perfis leva direto a esta seção.
  useEffect(() => {
    if (hash === '#conexao') section.current?.scrollIntoView({ behavior: 'instant' })
  }, [hash])

  async function run(action: () => Promise<void>, isConnected: boolean, failure: string) {
    setTokenError(undefined)
    setError('')
    setPending(true)
    try {
      await action()
      onChange(isConnected)
    } catch (reason) {
      const fieldError = reason instanceof ApiError ? reason.fields.accessToken : undefined
      if (fieldError) setTokenError(fieldError)
      else setError(failure)
    }
    setPending(false)
  }

  function handleConnect(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const token = String(new FormData(event.currentTarget).get('accessToken'))
    void run(
      () => connectProfile(profile.id, token),
      true,
      'Não foi possível conectar. Tente de novo.',
    )
  }

  return (
    <section
      ref={section}
      id="conexao"
      className="mt-10 scroll-mt-16 border-t border-line pt-6 md:scroll-mt-0"
      aria-labelledby="connection-title"
    >
      <h2 id="connection-title" className="mb-4 text-lg font-bold">
        Conexão com o Instagram
      </h2>

      {profile.isConnected ? (
        <>
          <p className="mb-5 flex gap-2 font-semibold" role="status">
            <IconCheck className="mt-[0.15rem] size-5 flex-none" aria-hidden="true" />
            Conta @{profile.username} conectada.
          </p>
          <button
            className={secondaryButtonClass}
            type="button"
            disabled={pending}
            onClick={() =>
              run(
                () => disconnectProfile(profile.id),
                false,
                'Não foi possível desconectar. Tente de novo.',
              )
            }
          >
            <IconPlugConnectedX className={buttonIconClass} aria-hidden="true" />
            Desconectar
          </button>
        </>
      ) : (
        <form className={formClass} onSubmit={handleConnect}>
          <p className="flex gap-2 font-semibold text-danger">
            <IconAlertTriangle className="mt-[0.15rem] size-5 flex-none" aria-hidden="true" />
            Falta o token de acesso. Sem ele, não é possível enviar stories para esta conta.
          </p>
          <TokenGuide username={profile.username} />
          <Field
            label="Token de acesso"
            name="accessToken"
            type="password"
            autoComplete="off"
            maxLength={1000}
            hint="Não é a senha do Instagram. O token é guardado criptografado."
            error={tokenError}
            required
          />
          <button className={buttonClass()} type="submit" disabled={pending}>
            <IconPlugConnected className={buttonIconClass} aria-hidden="true" />
            {pending ? 'Conectando…' : 'Conectar conta'}
          </button>
        </form>
      )}
      <ErrorMessage>{error}</ErrorMessage>
    </section>
  )
}

export default ConnectionSection
