import { IconCheck } from '@tabler/icons-react'
import { useEffect, useState, type ChangeEvent, type SubmitEvent } from 'react'
import { Link } from 'react-router'
import { listCampaigns, type Campaign } from '../../api/campaigns.ts'
import { ApiError, type FieldErrors } from '../../api/client.ts'
import { createPin } from '../../api/pinterest.ts'
import { Field, SelectField } from '../../components/Field.tsx'
import { ErrorMessage, SuccessMessage } from '../../components/Messages.tsx'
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
import { usePostImage } from './usePostImage.ts'

const emptyDetails = { description: '', link: '', altText: '' }

/** Cadastra um pin completo para publicar depois; não exige conta conectada. */
function NewPin() {
  const network = useNetwork()
  const { image, imageError, isPreparing, chooseImage, setImageError, clearImage } = usePostImage()
  const [title, setTitle] = useState('')
  const [details, setDetails] = useState(emptyDetails)
  const [campaigns, setCampaigns] = useState<Campaign[]>([])
  const [campaign, setCampaign] = useState('')
  const [errors, setErrors] = useState<FieldErrors>({})
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [pending, setPending] = useState(false)
  const [savedCount, setSavedCount] = useState(0)

  useEffect(() => {
    listCampaigns(network.id)
      .then((all) => setCampaigns(all.filter(({ status }) => status !== 'Ended')))
      .catch(() => setError('Não foi possível carregar as campanhas. Recarregue a página.'))
  }, [network.id])

  function handleImageChange(event: ChangeEvent<HTMLInputElement>) {
    setMessage('')
    void chooseImage(event)
  }

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!image) return
    setImageError(undefined)
    setErrors({})
    setError('')
    setMessage('')
    setPending(true)
    try {
      await createPin(image.file, { ...details, title, campaign })
      setMessage(
        campaign
          ? `Pin "${title}" guardado no fim da campanha ${campaign}.`
          : `Pin "${title}" guardado. Para publicar, inclua-o em uma campanha.`,
      )
      // A campanha continua escolhida para o próximo pin.
      clearImage()
      setTitle('')
      setDetails(emptyDetails)
      setSavedCount((count) => count + 1)
      window.scrollTo({ top: 0 })
    } catch (reason) {
      if (reason instanceof ApiError && reason.status === 400) {
        setImageError(reason.fields.image)
        setErrors(reason.fields)
        setError('Corrija os campos indicados.')
      } else {
        setError(
          (reason instanceof ApiError && reason.detail) ||
            'Não foi possível guardar o pin. Tente de novo.',
        )
      }
    }
    setPending(false)
  }

  return (
    <div className="max-w-4xl">
      <h1 className={pageTitleClass}>Novo pin</h1>
      <p className="mt-2 mb-6 text-muted">
        O pin fica guardado em Pins e só é publicado por uma campanha.
      </p>

      {message && <SuccessMessage>{message}</SuccessMessage>}

      <div className="grid items-start gap-x-12 gap-y-8 lg:grid-cols-[1fr_18rem]">
        <form className={formClass} onSubmit={handleSubmit}>
          <Field
            key={savedCount} // esvazia o campo depois de cada pin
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
            linkRequired
            onChange={setDetails}
          />
          {campaigns.length > 0 && (
            <SelectField
              label="Campanha (opcional)"
              name="campaign"
              hint="O pin entra no fim da lista e sai no horário da campanha, se ela estiver habilitada."
              value={campaign}
              error={errors.campaign}
              disabled={pending}
              onChange={(event) => setCampaign(event.target.value)}
            >
              <option value="">Nenhuma, só guardar</option>
              {campaigns.map(({ id, name }) => (
                <option key={id} value={name}>
                  {name}
                </option>
              ))}
            </SelectField>
          )}
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <button className={buttonClass()} type="submit" disabled={pending || isPreparing}>
              <IconCheck className={buttonIconClass} aria-hidden="true" />
              {pending ? 'Guardando…' : 'Guardar pin'}
            </button>
            <Link className={`${secondaryButtonClass} py-3`} to={network.libraryPath}>
              Ver pins
            </Link>
          </div>
        </form>
        <PinPreview {...details} title={title} imageUrl={image?.url} />
      </div>

      <ErrorMessage>{error}</ErrorMessage>
    </div>
  )
}

export default NewPin
