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
import type { Board } from '../../api/pinterest.ts'
import { listPosts, type Post } from '../../api/posts.ts'
import { listProfiles, type Profile } from '../../api/profiles.ts'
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
import BoardSelect from './BoardSelect.tsx'
import { useNetwork } from './networks.ts'
import PostPicker from './PostPicker.tsx'
import { storeToday } from './storeTime.ts'

const intervals = Array.from({ length: 10 }, (_, index) => index + 1)

type Data = { profiles: Profile[]; posts: Post[]; campaign?: Campaign }

/** Cria uma campanha, do zero ou copiando a de ?copiar=id, ou edita a da rota. */
function CampaignForm() {
  const network = useNetwork()
  const isPin = network.id === 'pinterest'
  const listPath = `${network.path}/campanhas`
  const { id } = useParams()
  const copiedId = useSearchParams()[0].get('copiar')
  const sourceId = id ?? copiedId
  const navigate = useNavigate()
  const [data, setData] = useState<Data>()
  const [profileId, setProfileId] = useState('')
  const [board, setBoard] = useState<Board>()
  // Um pin é permanente: repetir a lista criaria pins iguais na conta.
  const [repeatsPosts, setRepeatsPosts] = useState(!isPin)
  const [isRandomOrder, setIsRandomOrder] = useState(false)
  const [postIds, setPostIds] = useState<string[]>([])
  const [errors, setErrors] = useState<FieldErrors>({})
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const [replacement, setReplacement] = useState<{ message: string; input: CampaignInput }>()

  useEffect(() => {
    Promise.all([
      listProfiles(network.id),
      listPosts(network.id),
      sourceId ? getCampaign(network.id, sourceId) : undefined,
    ])
      .then(([profiles, posts, campaign]) => {
        setData({ profiles, posts, campaign })
        setProfileId(campaign?.profileId ?? profiles[0]?.id ?? '')
        if (!campaign) return
        setPostIds(campaign.posts.map((post) => post.id))
        setRepeatsPosts(campaign.repeatsPosts)
        setIsRandomOrder(campaign.isRandomOrder)
        if (campaign.boardId) {
          setBoard({ id: campaign.boardId, name: campaign.boardName ?? 'Pasta escolhida' })
        }
      })
      .catch((reason) =>
        setError(
          reason instanceof ApiError && reason.status === 404
            ? 'Esta campanha não existe mais.'
            : 'Não foi possível carregar a campanha. Recarregue a página.',
        ),
      )
  }, [network.id, sourceId])

  async function save(input: CampaignInput, confirmReplace: boolean) {
    setReplacement(undefined)
    setErrors({})
    setError('')
    setPending(true)
    try {
      if (id) await updateCampaign(network.id, id, input, confirmReplace)
      else await createCampaign(network.id, input, confirmReplace)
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
        profileId,
        name: text('name'),
        startDate: text('startDate'),
        endDate: text('endDate'),
        startTime: `${text('startTime').slice(0, 5)}:00`,
        endTime: `${text('endTime').slice(0, 5)}:00`,
        intervalHours: Number(text('intervalHours')),
        isEnabled: form.has('isEnabled'),
        boardId: board?.id ?? '',
        boardName: board?.name ?? '',
        repeatsPosts,
        isRandomOrder,
        postIds,
      },
      false,
    )
  }

  async function handleDelete() {
    if (!id) return
    setError('')
    setPending(true)
    try {
      await deleteCampaign(network.id, id)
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
          <Link className="font-semibold underline underline-offset-4" to={`${network.path}/perfil/novo`}>
            perfil do {network.name}
          </Link>{' '}
          antes de criar uma campanha.
        </p>
      )}

      {data && data.profiles.length > 0 && (
        <form className={formClass} onSubmit={handleSubmit}>
          <SelectField
            label="Perfil"
            name="profileId"
            value={profileId}
            disabled={id !== undefined} // a campanha não muda de perfil
            onChange={(event) => {
              setProfileId(event.target.value)
              setBoard(undefined)
            }}
            error={errors.profileId}
            required
          >
            {data.profiles.map((profile) => (
              <option key={profile.id} value={profile.id}>
                @{profile.username}
                {!profile.isConnected && ' (falta conectar)'}
              </option>
            ))}
          </SelectField>
          {isPin && (
            <BoardSelect
              key={profileId}
              profileId={profileId}
              value={board}
              error={errors.boardId}
              onChange={setBoard}
            />
          )}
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
            label={`Intervalo entre os ${network.posts}`}
            name="intervalHours"
            defaultValue={campaign?.intervalHours ?? 2}
            hint={`Horários de Fortaleza. O primeiro ${network.post} do dia sai no horário de início.`}
            error={errors.intervalHours}
          >
            {intervals.map((hours) => (
              <option key={hours} value={hours}>
                {hours === 1 ? '1 hora' : `${hours} horas`}
              </option>
            ))}
          </SelectField>
          <PostPicker
            posts={data.posts}
            saved={id ? (campaign?.posts ?? []) : []}
            repeats={repeatsPosts}
            random={isRandomOrder}
            value={postIds}
            error={errors.postIds}
            onChange={setPostIds}
          />
          <div>
            <label className="flex cursor-pointer items-center gap-3 font-semibold">
              <input
                className="size-5 accent-brand"
                type="checkbox"
                checked={isRandomOrder}
                aria-describedby="random-hint"
                onChange={(event) => setIsRandomOrder(event.target.checked)}
              />
              Ordem aleatória
            </label>
            <p id="random-hint" className="mt-[0.4rem] text-sm text-muted">
              Sorteia o próximo entre os {network.posts} que ainda não saíram. Nenhum se repete antes
              de todos saírem{isPin && !repeatsPosts ? '' : '; aí começa outra volta'}.
            </p>
          </div>
          {isPin && (
            <div>
              <label className="flex cursor-pointer items-center gap-3 font-semibold">
                <input
                  className="size-5 accent-brand"
                  type="checkbox"
                  checked={repeatsPosts}
                  aria-describedby="repeats-hint"
                  onChange={(event) => setRepeatsPosts(event.target.checked)}
                />
                Recomeçar a lista depois do último pin
              </label>
              <p id="repeats-hint" className="mt-[0.4rem] text-sm text-muted">
                Os pins não somem como os stories. Repetir cria pins iguais na conta, e o Pinterest
                pode tratar isso como spam.
              </p>
            </div>
          )}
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
              Habilitada e dentro do período, ela publica sozinha no {network.name}.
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
          consequence={`A campanha não pode ser recuperada. Os ${network.posts} e o histórico de envios continuam guardados.`}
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
