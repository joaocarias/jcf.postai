import { IconPhotoUp, IconPlus } from '@tabler/icons-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { listProfiles, type InstagramProfile } from '../../api/instagramProfiles.ts'
import { useArea } from '../../components/area/context.ts'
import Avatar from '../../components/Avatar.tsx'
import { ErrorMessage } from '../../components/Messages.tsx'
import { buttonClass, buttonIconClass, pageTitleClass } from '../../components/styles.ts'

const trayItemClass = 'flex w-20 flex-col items-center gap-1.5 rounded-lg text-sm'

function AppHome() {
  const { currentUser } = useArea()
  const [profiles, setProfiles] = useState<InstagramProfile[]>()
  const [error, setError] = useState('')

  useEffect(() => {
    listProfiles()
      .then(setProfiles)
      .catch(() => setError('Não foi possível carregar os perfis. Recarregue a página.'))
  }, [])

  return (
    <div className="max-w-2xl">
      <h1 className={`${pageTitleClass} mb-6`}>Olá, {currentUser.name}</h1>
      <ErrorMessage>{error}</ErrorMessage>

      {profiles && (
        <>
          {/* O espaço interno evita que a rolagem corte o contorno de foco. */}
          <ul className="-mx-2 flex gap-4 overflow-x-auto p-2" aria-label="Perfis do Instagram">
            {profiles.map(({ id, username, isConnected }) => (
              <li key={id}>
                <Link
                  className={trayItemClass}
                  to={
                    isConnected
                      ? `/app/instagram/post-story?perfil=${id}`
                      : `/app/instagram/perfil/${id}#conexao`
                  }
                  aria-label={
                    isConnected
                      ? `Enviar story para @${username}`
                      : `Adicionar token de acesso de @${username}`
                  }
                >
                  <Avatar username={username} isConnected={isConnected} size="large" />
                  <span className="w-full truncate text-center">{username}</span>
                </Link>
              </li>
            ))}
            <li>
              <Link className={trayItemClass} to="/app/instagram/perfil/novo">
                <span className="grid size-20 place-items-center rounded-full border-2 border-dashed border-field">
                  <IconPlus className="size-8" stroke={1.5} aria-hidden="true" />
                </span>
                Novo perfil
              </Link>
            </li>
          </ul>

          <div className="mt-6 border-t border-line pt-6">
            {profiles.length === 0 ? (
              <p>Cadastre um perfil do Instagram para começar a enviar stories.</p>
            ) : (
              <>
                <p className="mb-5">
                  Escolha um perfil para enviar um story. O anel cinza indica que falta o token de
                  acesso.
                </p>
                <Link className={buttonClass()} to="/app/instagram/post-story">
                  <IconPhotoUp className={buttonIconClass} aria-hidden="true" />
                  Enviar story
                </Link>
              </>
            )}
          </div>
        </>
      )}
    </div>
  )
}

export default AppHome
