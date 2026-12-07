import { IconAlertTriangle, IconPencil, IconPlus } from '@tabler/icons-react'
import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { listProfiles, type Profile } from '../../api/profiles.ts'
import Avatar from '../../components/Avatar.tsx'
import { ErrorMessage, SuccessMessage } from '../../components/Messages.tsx'
import {
  buttonClass,
  buttonIconClass,
  pageTitleClass,
  secondaryButtonClass,
} from '../../components/styles.ts'
import { useNetwork } from './networks.ts'

function ProfileList() {
  const network = useNetwork()
  const message: string | undefined = useLocation().state?.message
  const [profiles, setProfiles] = useState<Profile[]>()
  const [error, setError] = useState('')

  useEffect(() => {
    listProfiles(network.id)
      .then(setProfiles)
      .catch(() => setError('Não foi possível carregar os perfis. Recarregue a página.'))
  }, [network.id])

  return (
    <div className="max-w-2xl">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <h1 className={pageTitleClass}>Perfis do {network.name}</h1>
        <Link className={buttonClass()} to={`${network.path}/perfil/novo`}>
          <IconPlus className={buttonIconClass} aria-hidden="true" />
          Novo perfil
        </Link>
      </div>

      {message && <SuccessMessage>{message}</SuccessMessage>}
      <ErrorMessage>{error}</ErrorMessage>
      {!error && !profiles && <p>Carregando perfis…</p>}
      {profiles?.length === 0 && (
        <p>Nenhum perfil cadastrado. Use “Novo perfil” para adicionar o primeiro.</p>
      )}

      {profiles && profiles.length > 0 && (
        <ul>
          {profiles.map((profile) => (
            <li
              key={profile.id}
              className="flex items-start gap-4 border-b border-line py-4 last:border-0"
            >
              <Avatar
                username={profile.username}
                network={network.id}
                isConnected={profile.isConnected}
              />
              <div className="min-w-0 grow wrap-anywhere">
                <p className="font-semibold">{profile.username}</p>
                <p className="text-muted">{profile.name}</p>
                {!profile.isConnected && (
                  <Link
                    className="mt-1 inline-flex items-center gap-1.5 font-semibold text-danger hover:underline"
                    to={`${network.path}/perfil/${profile.id}#conexao`}
                    aria-label={`Conectar a conta @${profile.username}`}
                  >
                    <IconAlertTriangle className={buttonIconClass} aria-hidden="true" />
                    Conectar a conta
                  </Link>
                )}
                {profile.description && (
                  <p className="mt-1 line-clamp-2">{profile.description}</p>
                )}
              </div>
              <Link
                className={`${secondaryButtonClass} flex-none`}
                to={`${network.path}/perfil/${profile.id}`}
                aria-label={`Editar @${profile.username}`}
              >
                <IconPencil className={buttonIconClass} aria-hidden="true" />
                <span className="max-sm:hidden">Editar</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export default ProfileList
