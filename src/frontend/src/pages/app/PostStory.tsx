import { IconBrandInstagram, IconSend } from '@tabler/icons-react'
import { useEffect, useState, type ChangeEvent, type SubmitEvent } from 'react'
import { Link, useSearchParams } from 'react-router'
import { ApiError } from '../../api/client.ts'
import { listProfiles, publishStory, type InstagramProfile } from '../../api/instagramProfiles.ts'
import { Field, SelectField } from '../../components/Field.tsx'
import { ErrorMessage, SuccessMessage } from '../../components/Messages.tsx'
import { buttonClass, buttonIconClass, formClass, pageTitleClass } from '../../components/styles.ts'
import StoryPreview from './StoryPreview.tsx'

const maxBytes = 8 * 1024 * 1024

/** Envia um story avulso, sem campanha. */
function PostStory() {
  const [profiles, setProfiles] = useState<InstagramProfile[]>()
  const [searchParams] = useSearchParams()
  // A home abre esta página com o perfil já escolhido.
  const [selectedId, setSelectedId] = useState(searchParams.get('perfil') ?? '')
  const [image, setImage] = useState<{ file: File; url: string }>()
  const [imageError, setImageError] = useState<string>()
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [pending, setPending] = useState(false)
  const [sentCount, setSentCount] = useState(0)

  useEffect(() => {
    listProfiles()
      .then(setProfiles)
      .catch(() => setError('Não foi possível carregar os perfis. Recarregue a página.'))
  }, [])

  // Libera a prévia anterior ao trocar de imagem ou sair da página.
  useEffect(() => () => void (image && URL.revokeObjectURL(image.url)), [image])

  const connected = profiles?.filter((profile) => profile.isConnected) ?? []
  const profile =
    connected.length === 1 ? connected[0] : connected.find(({ id }) => id === selectedId)

  function handleImageChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    const problem = file && validate(file)
    setError('')
    setMessage('')
    setImageError(problem)
    setImage(file && !problem ? { file, url: URL.createObjectURL(file) } : undefined)
  }

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!image || !profile) return
    setImageError(undefined)
    setError('')
    setMessage('')
    setPending(true)
    try {
      await publishStory(profile.id, image.file)
      setMessage(`Story publicado em @${profile.username}.`)
      setImage(undefined)
      setSentCount((count) => count + 1)
    } catch (reason) {
      if (reason instanceof ApiError && reason.fields.image) setImageError(reason.fields.image)
      else if (reason instanceof ApiError && reason.detail) setError(reason.detail)
      else {
        setError(
          'Não foi possível confirmar o envio. Confira na conta se o story apareceu antes de tentar de novo.',
        )
      }
      // Um token vencido desconecta a conta, que deixa de ser uma opção.
      await listProfiles().then(setProfiles, () => {})
    }
    setPending(false)
  }

  return (
    <div className="max-w-4xl">
      <h1 className={`${pageTitleClass} mb-6`}>Post Story</h1>

      {message && <SuccessMessage>{message}</SuccessMessage>}
      {!profiles && !error && <p>Carregando perfis…</p>}

      {profiles && connected.length === 0 && (
        <>
          <p className="mb-6">
            {profiles.length === 0
              ? 'Cadastre um perfil do Instagram e adicione o token de acesso para enviar stories.'
              : 'Nenhum perfil está conectado. Adicione o token de acesso para enviar stories.'}
          </p>
          <Link className={buttonClass()} to="/app/instagram/perfil">
            <IconBrandInstagram className={buttonIconClass} aria-hidden="true" />
            Ver meus perfis
          </Link>
        </>
      )}

      {connected.length > 0 && (
        <div className="grid items-start gap-x-12 gap-y-8 lg:grid-cols-[1fr_18rem]">
          <form className={formClass} onSubmit={handleSubmit}>
            <SelectField
              label="Perfil"
              name="profile"
              value={profile?.id ?? ''}
              disabled={pending}
              onChange={(event) => setSelectedId(event.target.value)}
              required
            >
              {connected.length > 1 && <option value="">Escolha o perfil</option>}
              {connected.map(({ id, username }) => (
                <option key={id} value={id}>
                  @{username}
                </option>
              ))}
            </SelectField>
            <Field
              key={sentCount} // esvazia o campo depois de cada envio
              label="Imagem"
              name="image"
              type="file"
              accept="image/jpeg"
              hint="JPEG de até 8 MB. O formato ideal é vertical, 1080 × 1920."
              error={imageError}
              disabled={pending}
              onChange={handleImageChange}
              required
            />
            <p>O story é publicado na hora e some em 24 horas.</p>
            <button className={buttonClass()} type="submit" disabled={pending}>
              <IconSend className={buttonIconClass} aria-hidden="true" />
              {pending ? 'Publicando…' : 'Publicar story'}
            </button>
          </form>
          <StoryPreview username={profile?.username} imageUrl={image?.url} />
        </div>
      )}

      <ErrorMessage>{error}</ErrorMessage>
    </div>
  )
}

function validate(file: File) {
  if (file.type !== 'image/jpeg') return 'Envie uma imagem JPEG.'
  if (file.size > maxBytes) return 'A imagem precisa ter no máximo 8 MB.'
}

export default PostStory
