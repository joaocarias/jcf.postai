import { IconPlus } from '@tabler/icons-react'
import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { Link, useLocation } from 'react-router'
import { ApiError } from '../../api/client.ts'
import { createStory, listStories, storyImageUrl, type Story } from '../../api/stories.ts'
import { ErrorMessage, SuccessMessage } from '../../components/Messages.tsx'
import { buttonClass, buttonIconClass, pageTitleClass } from '../../components/styles.ts'
import { prepareStoryImage, storyImageHint, storyImageTypes } from './storyImage.ts'

/** Stories que podem ser usados nas campanhas. */
function StoryList() {
  const message: string | undefined = useLocation().state?.message
  const fileInput = useRef<HTMLInputElement>(null)
  const [stories, setStories] = useState<Story[]>()
  const [showArchived, setShowArchived] = useState(false)
  const [progress, setProgress] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    listStories()
      .then(setStories)
      .catch(() => setError('Não foi possível carregar os stories. Recarregue a página.'))
  }, [])

  async function handleFiles(event: ChangeEvent<HTMLInputElement>) {
    const files = [...(event.target.files ?? [])]
    event.target.value = '' // permite escolher o mesmo arquivo de novo
    const problems: string[] = []
    setError('')
    for (const [index, file] of files.entries()) {
      setProgress(`Enviando ${index + 1} de ${files.length}…`)
      const problem = await upload(file)
      if (problem) problems.push(`${file.name}: ${problem}`)
    }
    setProgress('')
    setError(problems.join(' '))
    await listStories().then(setStories, () =>
      setError('Não foi possível atualizar a lista. Recarregue a página.'),
    )
  }

  const visible = stories?.filter((story) => story.isArchived === showArchived)
  const hasArchived = stories?.some((story) => story.isArchived)

  return (
    <div className="max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className={pageTitleClass}>Stories</h1>
        <button
          className={buttonClass()}
          type="button"
          disabled={progress !== ''}
          onClick={() => fileInput.current?.click()}
        >
          <IconPlus className={buttonIconClass} aria-hidden="true" />
          {progress || 'Adicionar imagens'}
        </button>
        <input
          ref={fileInput}
          type="file"
          accept={storyImageTypes}
          multiple
          hidden
          onChange={handleFiles}
        />
      </div>
      <p className="mt-2 mb-6 text-muted">
        Imagens para usar nas campanhas. {storyImageHint}
      </p>

      {message && <SuccessMessage>{message}</SuccessMessage>}
      <ErrorMessage>{error}</ErrorMessage>
      {!error && !stories && <p>Carregando stories…</p>}

      {hasArchived && (
        <label className="mb-5 flex w-fit cursor-pointer items-center gap-3">
          <input
            className="size-5 accent-brand"
            type="checkbox"
            checked={showArchived}
            onChange={(event) => setShowArchived(event.target.checked)}
          />
          Mostrar arquivados
        </label>
      )}

      {visible?.length === 0 && (
        <p>{showArchived ? 'Nenhum story arquivado.' : 'Nenhum story ainda. Adicione as imagens das suas campanhas.'}</p>
      )}
      <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {visible?.map((story) => (
          <li key={story.id}>
            <Link className="block rounded-xl" to={`/app/instagram/stories/${story.id}`}>
              <img
                className="aspect-9/16 w-full rounded-xl border border-line bg-black object-contain"
                src={storyImageUrl(story.id)}
                alt=""
                loading="lazy"
              />
              <span className="mt-2 block truncate font-semibold">{story.name}</span>
              <span className="block truncate text-sm text-muted">
                {story.currentCampaigns.length > 0
                  ? story.currentCampaigns.join(', ')
                  : 'Fora de campanhas vigentes'}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Retorna o problema do envio, se houver. O nome do arquivo vira o nome do story. */
async function upload(original: File) {
  const { file, problem } = await prepareStoryImage(original)
  if (!file) return problem
  try {
    await createStory(file.name.replace(/\.[^.]+$/, '').slice(0, 100) || 'Story', file)
  } catch (reason) {
    const problem = reason instanceof ApiError ? (reason.fields.image ?? reason.detail) : undefined
    return problem ?? 'Não foi possível enviar. Tente de novo.'
  }
}

export default StoryList
