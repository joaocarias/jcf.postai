import { IconAlertTriangle, IconCheck, IconPlugConnectedX } from '@tabler/icons-react'
import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router'
import { disconnectProfile, type Profile } from '../../api/profiles.ts'
import { ErrorMessage } from '../../components/Messages.tsx'
import { buttonIconClass, secondaryButtonClass } from '../../components/styles.ts'
import InstagramConnect from './InstagramConnect.tsx'
import { useNetwork } from './networks.ts'
import PinterestConnect from './PinterestConnect.tsx'

type Props = {
  profile: Profile
  onChange: (isConnected: boolean) => void
}

/** Conecta o perfil à conta da rede, do jeito que cada uma exige. */
function ConnectionSection({ profile, onChange }: Props) {
  const network = useNetwork()
  const { hash } = useLocation()
  const section = useRef<HTMLElement>(null)
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  // O alerta da lista de perfis leva direto a esta seção.
  useEffect(() => {
    if (hash === '#conexao') section.current?.scrollIntoView({ behavior: 'instant' })
  }, [hash])

  async function handleDisconnect() {
    setError('')
    setPending(true)
    try {
      await disconnectProfile(network.id, profile.id)
      onChange(false)
    } catch {
      setError('Não foi possível desconectar. Tente de novo.')
    }
    setPending(false)
  }

  return (
    <section
      ref={section}
      id="conexao"
      className="mt-10 scroll-mt-16 border-t border-line pt-6 md:scroll-mt-0"
      aria-labelledby="connection-title"
    >
      <h2 id="connection-title" className="mb-4 text-lg font-bold">
        Conexão com o {network.name}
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
            onClick={handleDisconnect}
          >
            <IconPlugConnectedX className={buttonIconClass} aria-hidden="true" />
            Desconectar
          </button>
        </>
      ) : (
        <>
          <p className="mb-5 flex gap-2 font-semibold text-danger">
            <IconAlertTriangle className="mt-[0.15rem] size-5 flex-none" aria-hidden="true" />
            A conta não está conectada. Sem isso, não é possível enviar {network.posts} para ela.
          </p>
          {network.id === 'pinterest' ? (
            <PinterestConnect profile={profile} />
          ) : (
            <InstagramConnect profile={profile} onConnect={() => onChange(true)} />
          )}
        </>
      )}
      <ErrorMessage>{error}</ErrorMessage>
    </section>
  )
}

export default ConnectionSection
