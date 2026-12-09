import { IconArrowDown, IconArrowUp, IconPlus, IconX } from '@tabler/icons-react'
import { Link } from 'react-router'
import type { CampaignPost } from '../../api/campaigns.ts'
import { postImageUrl, type Post } from '../../api/posts.ts'
import { useNetwork } from './networks.ts'
import { formatDateTime } from './storeTime.ts'

type Props = {
  posts: Post[]
  /** Situação de cada um na campanha já salva. */
  saved: CampaignPost[]
  /** A lista recomeça depois do último. */
  repeats: boolean
  /** Sorteia o próximo entre os que ainda não saíram na volta. */
  random: boolean
  /** IDs escolhidos, na ordem de publicação. */
  value: string[]
  error?: string
  onChange: (value: string[]) => void
}

const iconButtonClass =
  'cursor-pointer rounded-lg p-2 hover:bg-fill disabled:cursor-default disabled:opacity-30'

/** Escolhe os stories ou pins da campanha e a ordem deles. */
function PostPicker({ posts, saved, repeats, random, value, error, onChange }: Props) {
  const network = useNetwork()
  const available = posts.filter((post) => !post.isArchived && !value.includes(post.id))

  function move(index: number, offset: number) {
    const next = [...value]
    next.splice(index + offset, 0, ...next.splice(index, 1))
    onChange(next)
  }

  return (
    <fieldset className="w-full min-w-0">
      <legend className="font-semibold">
        {random
          ? `${network.posts[0].toUpperCase()}${network.posts.slice(1)} da campanha`
          : 'Serão publicados, nesta ordem'}
        {value.length > 0 && ` (${value.length})`}
      </legend>
      <p className="mt-1 text-sm text-muted">
        {value.length > 0
          ? random
            ? `A cada intervalo, sai um ${network.post} sorteado entre os que ainda não saíram. ${repeats ? 'Quando todos saírem, começa um novo sorteio, e nenhum se repete antes disso' : 'Quando todos saírem, a campanha termina'}.`
            : `Sai um ${network.post} por vez, a cada intervalo. Depois do último, ${repeats ? 'a lista recomeça' : 'a campanha termina'}.`
          : `Nenhum ${network.post} nesta campanha ainda.`}
      </p>
      {error && <p className="mt-1 text-sm font-semibold text-danger">{error}</p>}

      <ol className="mt-2">
        {value.map((id, index) => {
          const post = posts.find((item) => item.id === id)
          const state = saved.find((item) => item.id === id)
          const name = post?.name ?? 'Sem nome'
          return (
            <li key={id} className="flex items-center gap-3 border-b border-line py-2">
              {!random && <span className="w-6 flex-none text-right text-muted">{index + 1}</span>}
              <img
                className="h-16 w-9 flex-none rounded bg-black object-contain"
                src={postImageUrl(network.id, id)}
                alt=""
              />
              <div className="min-w-0 grow">
                <p className="truncate font-semibold">{name}</p>
                <p className="text-sm text-muted">
                  {post?.isArchived
                    ? 'Arquivado: não é publicado'
                    : [
                        network.id === 'pinterest' && post?.link === '' && 'Sem link',
                        state?.isNext &&
                          (random ? 'Sorteado para o próximo envio' : 'Próximo da fila'),
                        random && repeats && state?.isDone && 'Já saiu nesta volta',
                        state?.isHeldBack &&
                          'Saiu há pouco em outra campanha: fica para o fim da volta',
                        !repeats &&
                          state?.isDone &&
                          !state.lastPublishedAt &&
                          'Enviado sem confirmação: confira em Envios',
                        state?.lastPublishedAt &&
                          `Publicado em ${formatDateTime(state.lastPublishedAt)}`,
                      ]
                        .filter(Boolean)
                        .join('. ') || 'Ainda não publicado'}
                </p>
              </div>
              <div className="flex flex-none">
                {/* No sorteio a posição não conta: só dá para tirar da campanha. */}
                {!random && (
                  <>
                    <button
                      className={iconButtonClass}
                      type="button"
                      aria-label={`Subir ${name}`}
                      disabled={index === 0}
                      onClick={() => move(index, -1)}
                    >
                      <IconArrowUp className="size-5" aria-hidden="true" />
                    </button>
                    <button
                      className={iconButtonClass}
                      type="button"
                      aria-label={`Descer ${name}`}
                      disabled={index === value.length - 1}
                      onClick={() => move(index, 1)}
                    >
                      <IconArrowDown className="size-5" aria-hidden="true" />
                    </button>
                  </>
                )}
                <button
                  className={iconButtonClass}
                  type="button"
                  aria-label={`Tirar ${name} da campanha`}
                  onClick={() => onChange(value.filter((item) => item !== id))}
                >
                  <IconX className="size-5" aria-hidden="true" />
                </button>
              </div>
            </li>
          )
        })}
      </ol>

      {available.length > 0 && (
        <>
          <h2 className="mt-8 font-semibold">Fora desta campanha ({available.length})</h2>
          <p className="mt-1 mb-3 text-sm text-muted">
            Não serão publicados. Clique em um para adicionar ao fim da lista acima.
          </p>
          <ul className="flex gap-3 overflow-x-auto p-1">
            {available.map((post) => (
              <li key={post.id} className="w-20 flex-none">
                <button
                  className="w-full cursor-pointer rounded-lg text-sm"
                  type="button"
                  aria-label={`Adicionar ${post.name}`}
                  onClick={() => onChange([...value, post.id])}
                >
                  <span className="relative block">
                    <img
                      className={`${network.id === 'pinterest' ? 'aspect-2/3 object-cover' : 'aspect-9/16 bg-black object-contain'} w-full rounded-lg border border-line`}
                      src={postImageUrl(network.id, post.id)}
                      alt=""
                      loading="lazy"
                    />
                    <span className="absolute right-1 bottom-1 rounded-full bg-brand p-1 text-white">
                      <IconPlus className="size-4" aria-hidden="true" />
                    </span>
                  </span>
                  <span className="mt-1 block truncate">{post.name}</span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
      {posts.length === 0 && (
        <p className="mt-2">
          Você ainda não tem posts.{' '}
          <Link className="font-semibold underline underline-offset-4" to={network.libraryPath}>
            Adicionar imagens
          </Link>
        </p>
      )}
    </fieldset>
  )
}

export default PostPicker
