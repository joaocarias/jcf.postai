import { IconArrowDown, IconArrowUp, IconPlus, IconX } from '@tabler/icons-react'
import { Link } from 'react-router'
import type { CampaignStory } from '../../api/campaigns.ts'
import { storyImageUrl, type Story } from '../../api/stories.ts'
import { formatDateTime } from './storeTime.ts'

type Props = {
  stories: Story[]
  /** Situação dos stories na campanha já salva. */
  saved: CampaignStory[]
  /** IDs escolhidos, na ordem de publicação. */
  value: string[]
  error?: string
  onChange: (value: string[]) => void
}

const iconButtonClass =
  'cursor-pointer rounded-lg p-2 hover:bg-fill disabled:cursor-default disabled:opacity-30'

/** Escolhe os stories da campanha e a ordem deles. */
function StoryPicker({ stories, saved, value, error, onChange }: Props) {
  const available = stories.filter((story) => !story.isArchived && !value.includes(story.id))

  function move(index: number, offset: number) {
    const next = [...value]
    next.splice(index + offset, 0, ...next.splice(index, 1))
    onChange(next)
  }

  return (
    <fieldset className="w-full min-w-0">
      <legend className="font-semibold">
        Serão publicados, nesta ordem{value.length > 0 && ` (${value.length})`}
      </legend>
      <p className="mt-1 text-sm text-muted">
        {value.length > 0
          ? 'Sai um story por vez, a cada intervalo. Depois do último, a lista recomeça.'
          : 'Nenhum story nesta campanha ainda.'}
      </p>
      {error && <p className="mt-1 text-sm font-semibold text-danger">{error}</p>}

      <ol className="mt-2">
        {value.map((id, index) => {
          const story = stories.find((item) => item.id === id)
          const state = saved.find((item) => item.id === id)
          const name = story?.name ?? 'Story'
          return (
            <li key={id} className="flex items-center gap-3 border-b border-line py-2">
              <span className="w-6 flex-none text-right text-muted">{index + 1}</span>
              <img
                className="h-16 w-9 flex-none rounded bg-black object-contain"
                src={storyImageUrl(id)}
                alt=""
              />
              <div className="min-w-0 grow">
                <p className="truncate font-semibold">{name}</p>
                <p className="text-sm text-muted">
                  {story?.isArchived
                    ? 'Arquivado: não é publicado'
                    : [
                        state?.isNext && 'Próximo da fila',
                        state?.lastPublishedAt &&
                          `Publicado em ${formatDateTime(state.lastPublishedAt)}`,
                      ]
                        .filter(Boolean)
                        .join('. ') || 'Ainda não publicado'}
                </p>
              </div>
              <div className="flex flex-none">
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
            {available.map((story) => (
              <li key={story.id} className="w-20 flex-none">
                <button
                  className="w-full cursor-pointer rounded-lg text-sm"
                  type="button"
                  aria-label={`Adicionar ${story.name}`}
                  onClick={() => onChange([...value, story.id])}
                >
                  <span className="relative block">
                    <img
                      className="aspect-9/16 w-full rounded-lg border border-line bg-black object-contain"
                      src={storyImageUrl(story.id)}
                      alt=""
                      loading="lazy"
                    />
                    <span className="absolute right-1 bottom-1 rounded-full bg-brand p-1 text-white">
                      <IconPlus className="size-4" aria-hidden="true" />
                    </span>
                  </span>
                  <span className="mt-1 block truncate">{story.name}</span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
      {stories.length === 0 && (
        <p className="mt-2">
          Você ainda não tem stories.{' '}
          <Link className="font-semibold underline underline-offset-4" to="/app/instagram/stories">
            Adicionar imagens
          </Link>
        </p>
      )}
    </fieldset>
  )
}

export default StoryPicker
