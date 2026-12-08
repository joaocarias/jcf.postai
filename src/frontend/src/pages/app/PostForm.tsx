import { IconArchive, IconArchiveOff, IconCheck } from '@tabler/icons-react'
import { useEffect, useState, type SubmitEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { ApiError, type FieldErrors } from '../../api/client.ts'
import { listPosts, postImageUrl, replacePostImage, updatePost, type Post } from '../../api/posts.ts'
import ConfirmDialog from '../../components/ConfirmDialog.tsx'
import { Field } from '../../components/Field.tsx'
import { ErrorMessage, WarningMessage } from '../../components/Messages.tsx'
import {
  buttonClass,
  buttonIconClass,
  formClass,
  pageTitleClass,
  secondaryButtonClass,
} from '../../components/styles.ts'
import { useNetwork } from './networks.ts'
import PinDetailFields from './PinDetailFields.tsx'
import PinPreview from './PinPreview.tsx'
import { imageTypes } from './postImage.ts'
import StoryPreview from './StoryPreview.tsx'
import { usePostImage } from './usePostImage.ts'

/** Edita um story ou pin; a mudança vale para todas as campanhas que o usam. */
function PostForm() {
  const network = useNetwork()
  const isPin = network.id === 'pinterest'
  const listPath = network.libraryPath
  const { id = '' } = useParams()
  const navigate = useNavigate()
  // O que já foi salvo, usado para arquivar sem levar junto o que está sendo digitado.
  const [saved, setSaved] = useState<Post>()
  const [post, setPost] = useState<Post>()
  const { image, imageError, isPreparing, chooseImage, setImageError } = usePostImage()
  const [errors, setErrors] = useState<FieldErrors>({})
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const [confirmingArchive, setConfirmingArchive] = useState(false)

  useEffect(() => {
    listPosts(network.id)
      .then((posts) => {
        const found = posts.find((item) => item.id === id)
        setSaved(found)
        setPost(found)
        if (!found) setError(`Este ${network.post} não existe mais.`)
      })
      .catch(() => setError(`Não foi possível carregar o ${network.post}.`))
  }, [network, id])

  async function run(action: () => Promise<void>, message: string) {
    setErrors({})
    setError('')
    setPending(true)
    try {
      await action()
      navigate(listPath, { state: { message } })
    } catch (reason) {
      if (reason instanceof ApiError) {
        setErrors(reason.fields)
        setImageError(reason.fields.image)
      }
      setError((reason instanceof ApiError && reason.detail) || 'Não foi possível salvar.')
      setPending(false)
    }
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!post || imageError) return
    void run(async () => {
      await updatePost(network.id, id, post)
      if (image) await replacePostImage(network.id, id, image.file)
    }, 'Alterações salvas.')
  }

  function setArchived(isArchived: boolean) {
    if (!saved) return
    setConfirmingArchive(false)
    void run(
      () => updatePost(network.id, id, { ...saved, isArchived }),
      `${isPin ? 'Pin' : 'Story'} ${isArchived ? 'arquivado' : 'desarquivado'}.`,
    )
  }

  const imageUrl = image?.url ?? postImageUrl(network.id, id)

  return (
    <div className="max-w-4xl">
      <h1 className={`${pageTitleClass} mb-6`}>Editar {network.post}</h1>
      {!post && !error && <p>Carregando {network.post}…</p>}

      {post && (
        <div className="grid items-start gap-x-12 gap-y-8 lg:grid-cols-[1fr_18rem]">
          <form className={formClass} onSubmit={handleSubmit}>
            <Field
              label={isPin ? 'Título' : 'Nome'}
              name="name"
              autoComplete="off"
              maxLength={100}
              value={post.name}
              error={errors.name}
              onChange={(event) => setPost({ ...post, name: event.target.value })}
              required
            />
            {isPin && (
              <PinDetailFields
                value={post}
                errors={errors}
                onChange={(details) => setPost({ ...post, ...details })}
              />
            )}
            <Field
              label="Trocar imagem (opcional)"
              name="image"
              type="file"
              accept={imageTypes}
              hint={network.imageHint}
              error={imageError}
              disabled={pending || isPreparing}
              onChange={chooseImage}
            />
            <WarningMessage>{image?.warning}</WarningMessage>
            {post.currentCampaigns.length > 0 && (
              <p>
                Usado em: <strong>{post.currentCampaigns.join(', ')}</strong>. A mudança vale para
                todas as campanhas com este {network.post}.
              </p>
            )}
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <button className={buttonClass()} type="submit" disabled={pending || isPreparing}>
                <IconCheck className={buttonIconClass} aria-hidden="true" />
                Salvar alterações
              </button>
              <button
                className={`${secondaryButtonClass} py-3`}
                type="button"
                disabled={pending}
                onClick={() =>
                  !post.isArchived && post.currentCampaigns.length > 0
                    ? setConfirmingArchive(true)
                    : setArchived(!post.isArchived)
                }
              >
                {post.isArchived ? (
                  <IconArchiveOff className={buttonIconClass} aria-hidden="true" />
                ) : (
                  <IconArchive className={buttonIconClass} aria-hidden="true" />
                )}
                {post.isArchived ? 'Desarquivar' : 'Arquivar'}
              </button>
              <Link className={`${secondaryButtonClass} py-3`} to={listPath}>
                Cancelar
              </Link>
            </div>
          </form>
          {isPin ? (
            <PinPreview
              title={post.name}
              description={post.description}
              link={post.link}
              imageUrl={imageUrl}
            />
          ) : (
            <StoryPreview imageUrl={imageUrl} />
          )}
        </div>
      )}

      <ErrorMessage>{error}</ErrorMessage>

      {confirmingArchive && saved && (
        <ConfirmDialog
          title={`Arquivar ${saved.name}?`}
          message={`Ele está em campanha vigente (${saved.currentCampaigns.join(', ')}) e deixará de ser publicado.`}
          confirmLabel={`Arquivar ${network.post}`}
          onConfirm={() => setArchived(true)}
          onCancel={() => setConfirmingArchive(false)}
        />
      )}
    </div>
  )
}

export default PostForm
