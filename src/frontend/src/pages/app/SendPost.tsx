import { IconSend } from '@tabler/icons-react'
import { useEffect, useState, type ChangeEvent, type SubmitEvent } from 'react'
import { Link, useSearchParams } from 'react-router'
import { ApiError, type FieldErrors } from '../../api/client.ts'
import type { Board } from '../../api/pinterest.ts'
import { listProfiles, publishPost, type Profile } from '../../api/profiles.ts'
import { Field, SelectField } from '../../components/Field.tsx'
import { ErrorMessage, SuccessMessage, WarningMessage } from '../../components/Messages.tsx'
import {
  buttonClass,
  buttonIconClass,
  formClass,
  pageTitleClass,
  textLinkClass,
} from '../../components/styles.ts'
import BoardSelect from './BoardSelect.tsx'
import { useNetwork } from './networks.ts'
import PinDetailFields from './PinDetailFields.tsx'
import PinPreview from './PinPreview.tsx'
import { imageTypes } from './postImage.ts'
import StoryPreview from './StoryPreview.tsx'
import { usePostImage } from './usePostImage.ts'

const emptyPinDetails = { description: '', link: '', altText: '' }

/** Envia um story ou um pin avulso, sem campanha. */
function SendPost() {
  const network = useNetwork()
  const isPin = network.id === 'pinterest'
  const [profiles, setProfiles] = useState<Profile[]>()
  const [searchParams] = useSearchParams()
  // A home abre esta página com o perfil já escolhido.
  const [selectedId, setSelectedId] = useState(searchParams.get('perfil') ?? '')
  const { image, imageError, isPreparing, chooseImage, setImageError, clearImage } = usePostImage()
  const [title, setTitle] = useState('')
  const [details, setDetails] = useState(emptyPinDetails)
  const [board, setBoard] = useState<Board>()
  const [errors, setErrors] = useState<FieldErrors>({})
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [pending, setPending] = useState(false)
  const [sentCount, setSentCount] = useState(0)

  useEffect(() => {
    listProfiles(network.id)
      .then(setProfiles)
      .catch(() => setError('Não foi possível carregar os perfis. Recarregue a página.'))
  }, [network.id])

  const connected = profiles?.filter((profile) => profile.isConnected) ?? []
  const profile =
    connected.length === 1 ? connected[0] : connected.find(({ id }) => id === selectedId)

  function handleImageChange(event: ChangeEvent<HTMLInputElement>) {
    setError('')
    setMessage('')
    void chooseImage(event)
  }

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!image || !profile) return
    setImageError(undefined)
    setErrors({})
    setError('')
    setMessage('')
    setPending(true)
    try {
      await publishPost(
        network.id,
        profile.id,
        image.file,
        isPin ? { ...details, title, boardId: board?.id ?? '' } : undefined,
      )
      setMessage(
        isPin
          ? `Pin publicado na pasta ${board?.name} de @${profile.username}.`
          : `Story publicado em @${profile.username}.`,
      )
      clearImage()
      setTitle('')
      setDetails(emptyPinDetails)
      setSentCount((count) => count + 1)
    } catch (reason) {
      if (reason instanceof ApiError && reason.status === 400) {
        setImageError(reason.fields.image)
        setErrors(reason.fields)
        setError('Corrija os campos indicados.')
      } else if (reason instanceof ApiError && reason.detail) setError(reason.detail)
      else {
        setError(
          `Não foi possível confirmar o envio. Confira na conta se o ${network.post} apareceu antes de tentar de novo.`,
        )
      }
      // Um token vencido desconecta a conta, que deixa de ser uma opção.
      await listProfiles(network.id).then(setProfiles, () => {})
    }
    setPending(false)
  }

  return (
    <div className="max-w-4xl">
      <h1 className={`${pageTitleClass} mb-6`}>{network.sendTitle}</h1>

      {message && <SuccessMessage>{message}</SuccessMessage>}
      {!profiles && !error && <p>Carregando perfis…</p>}

      {profiles && connected.length === 0 && (
        <>
          <p className="mb-6">
            {profiles.length === 0
              ? `Cadastre um perfil do ${network.name} e conecte a conta para enviar ${network.posts}.`
              : `Nenhum perfil está conectado. Conecte uma conta para enviar ${network.posts}.`}
          </p>
          <Link className={buttonClass()} to={`${network.path}/perfil`}>
            <network.icon className={buttonIconClass} aria-hidden="true" />
            Ver meus perfis
          </Link>
          {isPin && (
            <p className="mt-6">
              Enquanto isso, você pode{' '}
              <Link className={textLinkClass} to={`${network.libraryPath}/novo`}>
                cadastrar um pin
              </Link>{' '}
              para publicar depois.
            </p>
          )}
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
              onChange={(event) => {
                setSelectedId(event.target.value)
                setBoard(undefined)
              }}
              required
            >
              {connected.length > 1 && <option value="">Escolha o perfil</option>}
              {connected.map(({ id, username }) => (
                <option key={id} value={id}>
                  @{username}
                </option>
              ))}
            </SelectField>
            {isPin && profile && (
              <BoardSelect
                key={profile.id}
                profileId={profile.id}
                value={board}
                error={errors.boardId}
                disabled={pending}
                onChange={setBoard}
                required
              />
            )}
            <Field
              key={sentCount} // esvazia o campo depois de cada envio
              label="Imagem"
              name="image"
              type="file"
              accept={imageTypes}
              hint={network.imageHint}
              error={imageError}
              disabled={pending || isPreparing}
              onChange={handleImageChange}
              required
            />
            <WarningMessage>{image?.warning}</WarningMessage>
            {isPin && (
              <>
                <Field
                  label="Título"
                  name="title"
                  autoComplete="off"
                  maxLength={100}
                  value={title}
                  error={errors.title}
                  disabled={pending}
                  onChange={(event) => setTitle(event.target.value)}
                  required
                />
                <PinDetailFields
                  value={details}
                  errors={errors}
                  disabled={pending}
                  onChange={setDetails}
                />
              </>
            )}
            <p>
              {isPin
                ? 'O pin é publicado na hora e fica na conta até alguém excluí-lo no Pinterest.'
                : 'O story é publicado na hora e some em 24 horas.'}
            </p>
            <button className={buttonClass()} type="submit" disabled={pending || isPreparing}>
              <IconSend className={buttonIconClass} aria-hidden="true" />
              {pending ? 'Publicando…' : `Publicar ${network.post}`}
            </button>
          </form>
          {isPin ? (
            <PinPreview
              {...details}
              title={title}
              imageUrl={image?.url}
              username={profile?.username}
              boardName={board?.name}
            />
          ) : (
            <StoryPreview username={profile?.username} imageUrl={image?.url} />
          )}
        </div>
      )}

      <ErrorMessage>{error}</ErrorMessage>
    </div>
  )
}

export default SendPost
