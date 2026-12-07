import { IconArchive, IconArchiveOff, IconCheck } from '@tabler/icons-react'
import { useEffect, useState, type ChangeEvent, type SubmitEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { ApiError, type FieldErrors } from '../../api/client.ts'
import {
  listStories,
  replaceStoryImage,
  storyImageUrl,
  updateStory,
  type Story,
} from '../../api/stories.ts'
import ConfirmDialog from '../../components/ConfirmDialog.tsx'
import { Field } from '../../components/Field.tsx'
import { ErrorMessage } from '../../components/Messages.tsx'
import {
  buttonClass,
  buttonIconClass,
  formClass,
  pageTitleClass,
  secondaryButtonClass,
} from '../../components/styles.ts'
import { storyImageHint, validateStoryImage } from './storyImage.ts'
import StoryPreview from './StoryPreview.tsx'

const listPath = '/app/instagram/stories'

/** Edita um story; a mudança vale para todas as campanhas que o usam. */
function StoryForm() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const [story, setStory] = useState<Story>()
  const [image, setImage] = useState<{ file: File; url: string }>()
  const [errors, setErrors] = useState<FieldErrors>({})
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const [confirmingArchive, setConfirmingArchive] = useState(false)

  useEffect(() => {
    listStories()
      .then((stories) => {
        const found = stories.find((item) => item.id === id)
        if (found) setStory(found)
        else setError('Este story não existe mais.')
      })
      .catch(() => setError('Não foi possível carregar o story.'))
  }, [id])

  // Libera a prévia anterior ao trocar de imagem ou sair da página.
  useEffect(() => () => void (image && URL.revokeObjectURL(image.url)), [image])

  function handleImageChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    const problem = file && validateStoryImage(file)
    setErrors({ ...errors, image: problem })
    setImage(file && !problem ? { file, url: URL.createObjectURL(file) } : undefined)
  }

  async function run(action: () => Promise<void>, message: string) {
    setErrors({})
    setError('')
    setPending(true)
    try {
      await action()
      navigate(listPath, { state: { message } })
    } catch (reason) {
      if (reason instanceof ApiError) setErrors(reason.fields)
      setError((reason instanceof ApiError && reason.detail) || 'Não foi possível salvar.')
      setPending(false)
    }
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!story || errors.image) return
    const name = String(new FormData(event.currentTarget).get('name'))
    void run(async () => {
      await updateStory(id, { name, isArchived: story.isArchived })
      if (image) await replaceStoryImage(id, image.file)
    }, 'Alterações salvas.')
  }

  function setArchived(isArchived: boolean) {
    if (!story) return
    setConfirmingArchive(false)
    void run(
      () => updateStory(id, { name: story.name, isArchived }),
      isArchived ? 'Story arquivado.' : 'Story desarquivado.',
    )
  }

  return (
    <div className="max-w-4xl">
      <h1 className={`${pageTitleClass} mb-6`}>Editar story</h1>
      {!story && !error && <p>Carregando story…</p>}

      {story && (
        <div className="grid items-start gap-x-12 gap-y-8 lg:grid-cols-[1fr_18rem]">
          <form className={formClass} onSubmit={handleSubmit}>
            <Field
              label="Nome"
              name="name"
              autoComplete="off"
              maxLength={100}
              defaultValue={story.name}
              error={errors.name}
              required
            />
            <Field
              label="Trocar imagem (opcional)"
              name="image"
              type="file"
              accept="image/jpeg"
              hint={storyImageHint}
              error={errors.image}
              onChange={handleImageChange}
            />
            {story.currentCampaigns.length > 0 && (
              <p>
                Usado em: <strong>{story.currentCampaigns.join(', ')}</strong>. A mudança vale para
                todas as campanhas com este story.
              </p>
            )}
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <button className={buttonClass()} type="submit" disabled={pending}>
                <IconCheck className={buttonIconClass} aria-hidden="true" />
                Salvar alterações
              </button>
              <button
                className={`${secondaryButtonClass} py-3`}
                type="button"
                disabled={pending}
                onClick={() =>
                  !story.isArchived && story.currentCampaigns.length > 0
                    ? setConfirmingArchive(true)
                    : setArchived(!story.isArchived)
                }
              >
                {story.isArchived ? (
                  <IconArchiveOff className={buttonIconClass} aria-hidden="true" />
                ) : (
                  <IconArchive className={buttonIconClass} aria-hidden="true" />
                )}
                {story.isArchived ? 'Desarquivar' : 'Arquivar'}
              </button>
              <Link className={`${secondaryButtonClass} py-3`} to={listPath}>
                Cancelar
              </Link>
            </div>
          </form>
          <StoryPreview imageUrl={image?.url ?? storyImageUrl(id)} />
        </div>
      )}

      <ErrorMessage>{error}</ErrorMessage>

      {confirmingArchive && story && (
        <ConfirmDialog
          title={`Arquivar ${story.name}?`}
          message={`Ele está em campanha vigente (${story.currentCampaigns.join(', ')}) e deixará de ser publicado.`}
          confirmLabel="Arquivar story"
          onConfirm={() => setArchived(true)}
          onCancel={() => setConfirmingArchive(false)}
        />
      )}
    </div>
  )
}

export default StoryForm
