import { IconAlertTriangle, IconPencil, IconPlus } from '@tabler/icons-react'
import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { listProfiles, type InstagramProfile } from '../../api/instagramProfiles.ts'
import { ErrorMessage, SuccessMessage } from '../../components/Messages.tsx'
import { buttonClass, buttonIconClass, iconLinkClass, titleClass } from '../../components/styles.ts'

function ProfileList() {
  const message: string | undefined = useLocation().state?.message
  const [profiles, setProfiles] = useState<InstagramProfile[]>()
  const [error, setError] = useState('')

  useEffect(() => {
    listProfiles()
      .then(setProfiles)
      .catch(() => setError('Não foi possível carregar os perfis. Recarregue a página.'))
  }, [])

  return (
    <>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <h1 className={`${titleClass} text-title`}>Perfis do Instagram</h1>
        <Link className={buttonClass()} to="/app/instagram/perfil/novo">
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
        <ul className="border-t-2 border-black">
          {profiles.map((profile) => (
            <li
              key={profile.id}
              className="flex items-start justify-between gap-6 border-b border-black/20 py-4"
            >
              <div className="min-w-0 wrap-anywhere">
                <p className="font-semibold">@{profile.username}</p>
                <p>{profile.name}</p>
                {!profile.isConnected && (
                  <Link
                    className={`${iconLinkClass} mt-1 text-brand`}
                    to={`/app/instagram/perfil/${profile.id}#conexao`}
                    aria-label={`Adicionar token de acesso de @${profile.username}`}
                  >
                    <IconAlertTriangle className={buttonIconClass} aria-hidden="true" />
                    Adicionar token de acesso
                  </Link>
                )}
                {profile.description && (
                  <p className="mt-1 line-clamp-2 max-w-2xl text-black/70">{profile.description}</p>
                )}
              </div>
              <Link
                className={`${iconLinkClass} flex-none`}
                to={`/app/instagram/perfil/${profile.id}`}
                aria-label={`Editar @${profile.username}`}
              >
                <IconPencil className={buttonIconClass} aria-hidden="true" />
                Editar
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

export default ProfileList
