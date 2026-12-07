import { IconCheck, IconCopy } from '@tabler/icons-react'
import { useEffect, useState, type SubmitEvent } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import {
  createCampaign,
  deleteCampaign,
  getCampaign,
  updateCampaign,
  type Campaign,
  type CampaignInput,
} from '../../api/campaigns.ts'
import { ApiError, type FieldErrors } from '../../api/client.ts'
import { listProfiles, type InstagramProfile } from '../../api/instagramProfiles.ts'
import { listStories, type Story } from '../../api/stories.ts'
import ConfirmDialog from '../../components/ConfirmDialog.tsx'
import DeleteAction from '../../components/DeleteAction.tsx'
import { Field, SelectField } from '../../components/Field.tsx'
import { ErrorMessage } from '../../components/Messages.tsx'
import {
  buttonClass,
  buttonIconClass,
  formClass,
  pageTitleClass,
  secondaryButtonClass,
} from '../../components/styles.ts'
import { storeToday } from './storeTime.ts'
import StoryPicker from './StoryPicker.tsx'

const listPath = '/app/instagram/campanhas'
const intervals = Array.from({ length: 10 }, (_, index) => index + 1)

type Data = { profiles: InstagramProfile[]; stories: Story[]; campaign?: Campaign }

/** Cria uma campanha, do zero ou copiando a de ?copiar=id, ou edita a da rota. */
function CampaignForm() {
  const { id } = useParams()
  const copiedId = useSearchParams()[0].get('copiar')
  const sourceId = id ?? copiedId
  const navigate = useNavigate()
  const [data, setData] = useState<Data>()
  const [storyIds, setStoryIds] = useState<string[]>([])
  const [errors, setErrors] = useState<FieldErrors>({})
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const [replacement, setReplacement] = useState<{ message: string; input: CampaignInput }>()

  useEffect(() => {
    Promise.all([listProfiles(), listStories(), sourceId ? getCampaign(sourceId) : undefined])
      .then(([profiles, stories, campaign]) => {
        setData({ profiles, stories, campaign })
        setStoryIds(campaign?.stories.map((story) => story.id) ?? [])
      })
      .catch((reason) =>
        setError(
          reason instanceof ApiError && reason.status === 404
            ? 'Esta campanha não existe mais.'
            : 'Não foi possível carregar a campanha. Recarregue a página.',
        ),
      )
  }, [sourceId])

  async function save(input: CampaignInput, confirmReplace: boolean) {
    setReplacement(undefined)
    setErrors({})
    setError('')
    setPending(true)
    try {
      if (id) await updateCampaign(id, input, confirmReplace)
      else await createCampaign(input, confirmReplace)
      navigate(listPath, { state: { message: id ? 'Alterações salvas.' : 'Campanha criada.' } })
    } catch (reason) {
      if (reason instanceof ApiError && reason.status === 409 && reason.detail) {
        setReplacement({ message: reason.detail, input })
      } else if (reason instanceof ApiError && reason.status === 400) {
        setErrors(reason.fields)
        setError('Corrija os campos indicados.')
      } else {
        setError('Não foi possível salvar. Tente de novo.')
      }
      setPending(false)
    }
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const text = (name: string) => String(form.get(name))
    void save(
      {
        // Na edição, o perfil não muda e o campo fica desabilitado.
        profileId: id ? (data?.campaign?.profileId ?? '') : text('profileId'),
        name: text('name'),
        startDate: text('startDate'),
        endDate: text('endDate'),
        startTime: `${text('startTime').slice(0, 5)}:00`,
        endTime: `${text('endTime').slice(0, 5)}:00`,
        intervalHours: Number(text('intervalHours')),
        isEnabled: form.has('isEnabled'),
        storyIds,
      },
      false,
    )
  }

  async function handleDelete() {
    if (!id) return
    setError('')
    setPending(true)
    try {
      await deleteCampaign(id)
      navigate(listPath, { state: { message: 'Campanha excluída.' } })
    } catch {
      setError('Não foi possível excluir. Tente de novo.')
      setPending(false)
    }
  }

  const campaign = data?.campaign
  const today = storeToday()

  return (
    <div className="max-w-xl">
      <h1 className={`${pageTitleClass} mb-6`}>{id ? 'Editar campanha' : 'Nova campanha'}</h1>
      {!data && !error && <p>Carregando…</p>}

      {data?.profiles.length === 0 && (
        <p>
          Cadastre um{' '}
          <Link className="font-semibold underline underline-offset-4" to="/app/instagram/perfil/novo">
            perfil do Instagram
          </Link>{' '}
          antes de criar uma campanha.
        </p>
      )}

      {data && data.profiles.length > 0 && (
        <form className={formClass} onSubmit={handleSubmit}>
          <SelectField
            label="Perfil"
            name="profileId"
            defaultValue={campaign?.profileId}
            disabled={id !== undefined}
            error={errors.profileId}
            required
          >
            {data.profiles.map((profile) => (
              <option key={profile.id} value={profile.id}>
                @{profile.username}
                {!profile.isConnected && ' (falta o token)'}
              </option>
            ))}
          </SelectField>
          <Field
            label="Nome"
            name="name"
            autoComplete="off"
            maxLength={100}
            defaultValue={campaign && (id ? campaign.name : `${campaign.name.slice(0, 92)} (cópia)`)}
            error={errors.name}
            required
          />
          <div className="grid w-full items-start gap-5 sm:grid-cols-2">
            <Field
              label="Data de início"
              name="startDate"
              type="date"
              defaultValue={campaign?.startDate ?? today}
              error={errors.startDate}
              required
            />
            <Field
              label="Data de fim"
              name="endDate"
              type="date"
              defaultValue={campaign?.endDate ?? today}
              error={errors.endDate}
              required
            />
            <Field
              label="Horário de início"
              name="startTime"
              type="time"
              defaultValue={campaign?.startTime.slice(0, 5) ?? '08:00'}
              error={errors.startTime}
              required
            />
            <Field
              label="Horário de fim"
              name="endTime"
              type="time"
              defaultValue={campaign?.endTime.slice(0, 5) ?? '20:00'}
              error={errors.endTime}
              required
            />
          </div>
          <SelectField
            label="Intervalo entre os stories"
            name="intervalHours"
            defaultValue={campaign?.intervalHours ?? 2}
            hint="Horários de Fortaleza. O primeiro story do dia sai no horário de início."
            error={errors.intervalHours}
          >
            {intervals.map((hours) => (
              <option key={hours} value={hours}>
                {hours === 1 ? '1 hora' : `${hours} horas`}
              </option>
            ))}
          </SelectField>
          <StoryPicker
            stories={data.stories}
            saved={id ? (campaign?.stories ?? []) : []}
            value={storyIds}
            error={errors.storyIds}
            onChange={setStoryIds}
          />
          <div>
            <label className="flex cursor-pointer items-center gap-3 font-semibold">
              <input
                className="size-5 accent-brand"
                name="isEnabled"
                type="checkbox"
                defaultChecked={id ? campaign?.isEnabled : false}
                aria-describedby="is-enabled-hint"
              />
              Campanha habilitada
            </label>
            <p id="is-enabled-hint" className="mt-[0.4rem] text-sm text-muted">
              Habilitada e dentro do período, ela publica sozinha no Instagram.
            </p>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <button className={buttonClass()} type="submit" disabled={pending}>
              <IconCheck className={buttonIconClass} aria-hidden="true" />
              {id ? 'Salvar alterações' : 'Criar campanha'}
            </button>
            {id && (
              <Link className={`${secondaryButtonClass} py-3`} to={`${listPath}/nova?copiar=${id}`}>
                <IconCopy className={buttonIconClass} aria-hidden="true" />
                Duplicar
              </Link>
            )}
            <Link className={`${secondaryButtonClass} py-3`} to={listPath}>
              Cancelar
            </Link>
          </div>
        </form>
      )}

      <ErrorMessage>{error}</ErrorMessage>

      {id && campaign && (
        <DeleteAction
          label="Excluir campanha"
          name={campaign.name}
          consequence="A campanha não pode ser recuperada. Os stories e o histórico de envios continuam guardados."
          disabled={pending}
          onConfirm={handleDelete}
        />
      )}

      {replacement && (
        <ConfirmDialog
          title="Substituir a campanha atual?"
          message={replacement.message}
          confirmLabel="Salvar mesmo assim"
          onConfirm={() => void save(replacement.input, true)}
          onCancel={() => setReplacement(undefined)}
        />
      )}
    </div>
  )
}

export default CampaignForm
