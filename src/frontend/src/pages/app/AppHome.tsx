import { IconPhotoUp, IconPlus } from '@tabler/icons-react'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router'
import { hasNetworkAccess } from '../../api/auth.ts'
import { listPosts, postImageUrl, type Post } from '../../api/posts.ts'
import { listProfiles, type Profile } from '../../api/profiles.ts'
import { useArea } from '../../components/area/context.ts'
import Avatar from '../../components/Avatar.tsx'
import { ErrorMessage } from '../../components/Messages.tsx'
import NetworkBadge from '../../components/NetworkBadge.tsx'
import { buttonIconClass, pageTitleClass, secondaryButtonClass } from '../../components/styles.ts'
import { networks, type Network } from './networks.ts'

const wallSize = 16

type WithNetwork<T> = T & { network: Network }

async function loadAll<T>(
  allowedNetworks: Network[],
  list: (network: Network['id']) => Promise<T[]>,
) {
  const lists = await Promise.all(allowedNetworks.map((network) => list(network.id)))
  return lists.flatMap((items, index) =>
    items.map((item): WithNetwork<T> => ({ ...item, network: allowedNetworks[index] })),
  )
}

/** Perfis em fila, como os stories do Instagram, e imagens em mural, como no Pinterest. */
function AppHome() {
  const { currentUser } = useArea()
  const allowedNetworks = useMemo(
    () => networks.filter((network) => hasNetworkAccess(currentUser, network.id)),
    [currentUser],
  )
  const [profiles, setProfiles] = useState<WithNetwork<Profile>[]>()
  const [posts, setPosts] = useState<WithNetwork<Post>[]>()
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all([loadAll(allowedNetworks, listProfiles), loadAll(allowedNetworks, listPosts)])
      .then(([allProfiles, allPosts]) => {
        setProfiles(allProfiles)
        setPosts(
          allPosts
            .filter((post) => !post.isArchived)
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
            .slice(0, wallSize),
        )
      })
      .catch(() => setError('Não foi possível carregar a página. Recarregue.'))
  }, [allowedNetworks])

  return (
    <div className="max-w-6xl">
      <h1 className={`${pageTitleClass} mb-6`}>Olá, {currentUser.name}</h1>
      <ErrorMessage>{error}</ErrorMessage>

      {profiles && (
        <>
          {/* O espaço interno evita que a rolagem corte o contorno de foco. */}
          {profiles.length > 0 && (
            <ul className="-mx-2 mb-4 flex gap-4 overflow-x-auto p-2" aria-label="Perfis">
              {profiles.map(({ id, username, isConnected, network }) => (
                <li key={id}>
                  <Link
                    className="flex w-20 flex-col items-center gap-1.5 rounded-lg text-sm"
                    to={
                      isConnected
                        ? `${network.sendPath}?perfil=${id}`
                        : `${network.path}/perfil/${id}#conexao`
                    }
                    aria-label={
                      isConnected
                        ? `Enviar ${network.post} para @${username}`
                        : `Conectar @${username} ao ${network.name}`
                    }
                  >
                    <span className="relative">
                      <Avatar
                        username={username}
                        network={network.id}
                        isConnected={isConnected}
                        size="large"
                      />
                      <span className="absolute right-0 bottom-0 rounded-full border-2 border-page">
                        <NetworkBadge
                          icon={network.icon}
                          className={network.badgeClass}
                          size="small"
                        />
                      </span>
                    </span>
                    <span className="w-full truncate text-center">{username}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}

          {profiles.some((profile) => !profile.isConnected) && (
            <p className="mb-4 text-muted">O anel cinza indica que falta conectar a conta.</p>
          )}

          <div className="flex flex-wrap gap-3">
            {allowedNetworks.map((network) => {
              const hasProfile = profiles.some((profile) => profile.network === network)
              const ActionIcon = hasProfile ? IconPhotoUp : IconPlus
              return (
                <Link
                  key={network.id}
                  className={secondaryButtonClass}
                  to={hasProfile ? network.sendPath : `${network.path}/perfil/novo`}
                >
                  <ActionIcon className={buttonIconClass} aria-hidden="true" />
                  {hasProfile ? `Enviar ${network.post}` : `Novo perfil do ${network.name}`}
                </Link>
              )
            })}
          </div>
        </>
      )}

      {posts && posts.length > 0 && (
        <section className="mt-10" aria-labelledby="wall-title">
          <h2 id="wall-title" className="mb-4 text-lg font-bold">
            Últimas imagens
          </h2>
          <ul className="columns-2 gap-4 sm:columns-3 xl:columns-4">
            {posts.map(({ id, name, network }) => (
              <li key={id} className="mb-4 break-inside-avoid">
                <Link
                  className="relative block rounded-2xl"
                  to={`${network.libraryPath}/${id}`}
                  aria-label={`Editar o ${network.post} ${name}`}
                >
                  <img
                    className="min-h-24 w-full rounded-2xl bg-fill"
                    src={postImageUrl(network.id, id)}
                    alt=""
                  />
                  <span className="absolute bottom-2 left-2">
                    <NetworkBadge icon={network.icon} className={network.badgeClass} />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}

export default AppHome
