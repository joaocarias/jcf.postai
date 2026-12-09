import { IconAlertTriangle, IconPencil, IconPlayerPause, IconPlus } from '@tabler/icons-react'
import { useCallback, useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router'
import {
  listCampaigns,
  setCampaignEnabled,
  type Campaign,
  type CampaignStatus,
} from '../../api/campaigns.ts'
import { ApiError } from '../../api/client.ts'
import { isPublishingPaused, listPublications, type Publication } from '../../api/publications.ts'
import ConfirmDialog from '../../components/ConfirmDialog.tsx'
import { ErrorMessage, SuccessMessage } from '../../components/Messages.tsx'
import {
  buttonClass,
  buttonIconClass,
  pageTitleClass,
  secondaryButtonClass,
} from '../../components/styles.ts'
import { useNetwork } from './networks.ts'
import { formatDate, formatTime, storeToday } from './storeTime.ts'

const statusLabels: Record<CampaignStatus, string> = {
  Ended: 'Encerrada',
  Disabled: 'Inativa',
  Completed: 'Concluída',
  Scheduled: 'Agendada',
  OutsideHours: 'Fora do horário',
  Waiting: 'Em espera',
  Active: 'Ativa',
}

/** Situações de quem está habilitada e dentro do período. */
const currentStatuses: CampaignStatus[] = ['OutsideHours', 'Waiting', 'Active']

const refreshInterval = 30_000

function CampaignList() {
  const network = useNetwork()
  const message: string | undefined = useLocation().state?.message
  const [campaigns, setCampaigns] = useState<Campaign[]>()
  const [isPaused, setIsPaused] = useState(false)
  const [publishedToday, setPublishedToday] = useState<Publication[]>([])
  const [error, setError] = useState('')
  const [pendingId, setPendingId] = useState('')
  const [replacement, setReplacement] = useState<{
    message: string
    campaign: Campaign
  }>()

  const load = useCallback(
    () =>
      Promise.all([
        listCampaigns(network.id),
        isPublishingPaused(),
        listPublications(network.id, storeToday()).catch(() => []),
      ]).then(([list, paused, today]) => {
        setCampaigns(list)
        setIsPaused(paused)
        // A lista vem do mais recente para o mais antigo; aqui fica na ordem do dia.
        setPublishedToday(today.filter((item) => item.status === 'Published').reverse())
      }),
    [network.id],
  )

  // O status muda com o relógio; atualizar sozinho evita mostrar uma situação antiga.
  useEffect(() => {
    load().catch(() => setError('Não foi possível carregar as campanhas. Recarregue a página.'))
    const timer = setInterval(() => void load().catch(() => {}), refreshInterval)
    return () => clearInterval(timer)
  }, [load])

  async function toggle(campaign: Campaign, confirmReplace: boolean) {
    setReplacement(undefined)
    setError('')
    setPendingId(campaign.id)
    try {
      await setCampaignEnabled(network.id, campaign.id, !campaign.isEnabled, confirmReplace)
      await load()
    } catch (reason) {
      const detail = reason instanceof ApiError ? reason.detail : undefined
      if (reason instanceof ApiError && reason.status === 409 && detail) {
        setReplacement({ message: detail, campaign })
      } else {
        setError(detail ?? 'Não foi possível mudar a campanha. Tente de novo.')
      }
    }
    setPendingId('')
  }

  const withoutCurrent = [...new Set(campaigns?.map((item) => item.profileUsername))].filter(
    (username) =>
      !campaigns?.some(
        (item) => item.profileUsername === username && currentStatuses.includes(item.status),
      ),
  )

  return (
    <div className="max-w-3xl">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <h1 className={pageTitleClass}>Campanhas</h1>
        <Link className={buttonClass()} to={`${network.path}/campanhas/nova`}>
          <IconPlus className={buttonIconClass} aria-hidden="true" />
          Nova campanha
        </Link>
      </div>

      {message && <SuccessMessage>{message}</SuccessMessage>}
      <ErrorMessage>{error}</ErrorMessage>
      {!error && !campaigns && <p>Carregando campanhas…</p>}

      {isPaused && (
        <p className="mb-4 flex gap-2 font-semibold text-danger">
          <IconPlayerPause className="mt-0.5 size-5 flex-none" aria-hidden="true" />
          Os envios estão pausados pelo administrador. Nenhuma campanha publica até a pausa acabar.
        </p>
      )}
      {withoutCurrent.map((username) => (
        <p key={username} className="mb-4 flex gap-2 font-semibold text-danger">
          <IconAlertTriangle className="mt-0.5 size-5 flex-none" aria-hidden="true" />
          Nenhuma campanha de @{username} está habilitada e dentro do período. Nada será publicado.
        </p>
      ))}

      {campaigns?.length === 0 && (
        <p>
          Nenhuma campanha ainda. Crie a primeira para publicar os seus {network.posts} de forma
          automática.
        </p>
      )}
      <ul>
        {campaigns?.map((campaign) => (
          <li
            key={campaign.id}
            className="flex flex-wrap items-start justify-between gap-4 border-b border-line py-5 last:border-0"
          >
            <div className="min-w-0 wrap-anywhere">
              <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="text-lg font-semibold">{campaign.name}</span>
                <span
                  className={`rounded-full px-3 py-0.5 text-sm font-semibold ${campaign.status === 'Active' ? 'bg-brand text-white' : 'bg-fill'}`}
                >
                  {statusLabels[campaign.status]}
                </span>
              </p>
              <p className="mt-1 text-muted">
                @{campaign.profileUsername}
                {campaign.boardName && `, pasta ${campaign.boardName}`}
              </p>
              <p className="mt-1">
                {formatDate(campaign.startDate)} a {formatDate(campaign.endDate)}, das{' '}
                {campaign.startTime.slice(0, 5)} às {campaign.endTime.slice(0, 5)}
              </p>
              <p>
                {campaign.posts.length} {campaign.posts.length === 1 ? network.post : network.posts}
                , um a cada{' '}
                {campaign.intervalHours === 1 ? 'hora' : `${campaign.intervalHours} horas`}
                {campaign.isRandomOrder && ', em ordem aleatória'}
                {campaign.isRandomOrder &&
                  campaign.repeatsPosts &&
                  `. Nesta volta, já saíram ${campaign.posts.filter((post) => post.isDone).length}`}
                {!campaign.repeatsPosts &&
                  `. Já saíram ${campaign.posts.filter((post) => post.isDone).length}`}
              </p>
              {campaign.status === 'Active' && !isPaused && (
                <p className="mt-1 font-semibold">
                  {campaign.nextSendAt
                    ? `Próximo envio às ${formatTime(campaign.nextSendAt)}`
                    : 'Sem mais envios hoje'}
                </p>
              )}
              <PublishedToday
                items={publishedToday.filter(
                  (item) =>
                    item.campaignName === campaign.name &&
                    item.profileUsername === campaign.profileUsername,
                )}
                show={currentStatuses.includes(campaign.status)}
              />
            </div>
            <div className="flex flex-none gap-2">
              <button
                className={secondaryButtonClass}
                type="button"
                disabled={pendingId === campaign.id}
                aria-label={`${campaign.isEnabled ? 'Desabilitar' : 'Habilitar'} ${campaign.name}`}
                onClick={() => void toggle(campaign, false)}
              >
                {campaign.isEnabled ? 'Desabilitar' : 'Habilitar'}
              </button>
              <Link
                className={buttonClass('small')}
                to={`${network.path}/campanhas/${campaign.id}`}
                aria-label={`Editar ${campaign.name}`}
              >
                <IconPencil className={buttonIconClass} aria-hidden="true" />
                Editar
              </Link>
            </div>
          </li>
        ))}
      </ul>

      {replacement && (
        <ConfirmDialog
          title="Substituir a campanha atual?"
          message={replacement.message}
          confirmLabel="Habilitar mesmo assim"
          onConfirm={() => void toggle(replacement.campaign, true)}
          onCancel={() => setReplacement(undefined)}
        />
      )}
    </div>
  )
}

/** Os que saíram hoje pela campanha; some nas campanhas paradas que não publicaram nada hoje. */
function PublishedToday({ items, show }: { items: Publication[]; show: boolean }) {
  const network = useNetwork()
  if (items.length === 0) {
    return show ? (
      <p className="mt-3 text-sm text-muted">Nenhum {network.post} publicado hoje.</p>
    ) : null
  }
  return (
    <div className="mt-3">
      <p className="text-sm font-semibold">Publicados hoje ({items.length})</p>
      <ol className="mt-1 text-sm">
        {items.map((item) => (
          <li key={item.id} className="flex gap-3">
            <span className="w-11 flex-none text-muted tabular-nums">
              {formatTime(item.finishedAt ?? item.startedAt)}
            </span>
            <span className="min-w-0 truncate">{item.postName ?? 'Sem nome'}</span>
          </li>
        ))}
      </ol>
    </div>
  )
}

export default CampaignList
