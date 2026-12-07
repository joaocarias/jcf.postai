import {
  IconAlertCircle,
  IconCircleCheck,
  IconClock,
  IconExternalLink,
  IconHelpCircle,
  IconRefresh,
  type Icon,
} from '@tabler/icons-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import {
  listPublications,
  publicationsPageSize,
  type Publication,
  type PublicationStatus,
} from '../../api/publications.ts'
import { Field } from '../../components/Field.tsx'
import { ErrorMessage } from '../../components/Messages.tsx'
import {
  buttonIconClass,
  iconLinkClass,
  pageTitleClass,
  secondaryButtonClass,
} from '../../components/styles.ts'
import { useNetwork } from './networks.ts'
import { formatDate, formatDateTime, formatTime, storeToday } from './storeTime.ts'

const statuses: Record<PublicationStatus, { label: string; icon: Icon; className: string }> = {
  Publishing: { label: 'Enviando', icon: IconClock, className: 'text-muted' },
  Published: { label: 'Publicado', icon: IconCircleCheck, className: '' },
  Failed: { label: 'Falhou', icon: IconAlertCircle, className: 'text-danger' },
  Unconfirmed: { label: 'Sem confirmação', icon: IconHelpCircle, className: 'text-danger' },
}

/** Histórico dos envios da rede, das campanhas e avulsos. */
function PublicationList() {
  const network = useNetwork()
  // Vazia mostra todos os dias.
  const [date, setDate] = useState(storeToday)
  const latestRequest = useRef(0)
  const [publications, setPublications] = useState<Publication[]>()
  const [hasMore, setHasMore] = useState(false)
  const [pending, setPending] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(
    (previous: Publication[]) => {
      // Ao trocar de data, a resposta da anterior pode chegar por último e precisa ser ignorada.
      const current = ++latestRequest.current
      const ifLatest = (update: () => void) => current === latestRequest.current && update()
      listPublications(network.id, date, previous.at(-1)?.startedAt)
        .then((page) =>
          ifLatest(() => {
            setPublications([...previous, ...page])
            setHasMore(page.length === publicationsPageSize)
          }),
        )
        .catch(() => ifLatest(() => setError('Não foi possível carregar os envios. Tente de novo.')))
        .finally(() => ifLatest(() => setPending(false)))
    },
    [network.id, date],
  )

  useEffect(() => load([]), [load])

  function handleLoad(previous: Publication[]) {
    setPending(true)
    setError('')
    load(previous)
  }

  function changeDate(value: string) {
    if (value === date) return
    setDate(value)
    setPublications(undefined)
    setHasMore(false)
    setPending(true)
    setError('')
  }

  return (
    <div className="max-w-3xl">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <h1 className={pageTitleClass}>Envios</h1>
        <button
          className={secondaryButtonClass}
          type="button"
          disabled={pending}
          onClick={() => handleLoad([])}
        >
          <IconRefresh className={buttonIconClass} aria-hidden="true" />
          Atualizar
        </button>
      </div>

      <div className="mb-4 flex flex-wrap items-end gap-3">
        <div className="w-48">
          <Field
            label="Data do envio"
            name="date"
            type="date"
            value={date}
            onChange={(event) => changeDate(event.target.value)}
          />
        </div>
        <button
          className={`${secondaryButtonClass} py-3`}
          type="button"
          onClick={() => changeDate(date ? '' : storeToday())}
        >
          {date ? 'Ver todas as datas' : 'Ver só hoje'}
        </button>
      </div>

      <ErrorMessage>{error}</ErrorMessage>
      {!publications && !error && <p>Carregando envios…</p>}
      {publications?.length === 0 && (
        <p>
          {date
            ? `Nenhum envio em ${formatDate(date)}.`
            : `Nenhum envio ainda. Os ${network.posts} das campanhas e do ${network.sendTitle} aparecem aqui.`}
        </p>
      )}

      <ul>
        {publications?.map((item) => {
          const status = statuses[item.status]
          return (
            <li key={item.id} className="border-b border-line py-4 last:border-0">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                <p className="font-semibold wrap-anywhere">
                  {item.postName ?? (network.id === 'pinterest' ? 'Pin avulso' : 'Story avulso')}
                </p>
                <time className="text-muted" dateTime={item.plannedAt ?? item.startedAt}>
                  {formatDateTime(item.plannedAt ?? item.startedAt)}
                </time>
              </div>
              <p className="text-muted wrap-anywhere">
                @{item.profileUsername}, {item.campaignName ?? `pelo ${network.sendTitle}`}
              </p>
              <p className={`mt-1 flex gap-1.5 ${status.className}`}>
                <status.icon className="mt-0.5 size-5 flex-none" aria-hidden="true" />
                <span className="min-w-0 wrap-anywhere">
                  <strong className="font-semibold">{status.label}</strong>
                  {item.status === 'Published' &&
                    item.finishedAt &&
                    ` às ${formatTime(item.finishedAt)}`}
                  {item.error && `: ${item.error}`}
                </span>
              </p>
              {item.externalId && (
                <a
                  className={`${iconLinkClass} mt-1`}
                  href={`https://www.pinterest.com/pin/${encodeURIComponent(item.externalId)}/`}
                  target="_blank"
                  rel="noreferrer"
                >
                  Ver no Pinterest
                  <IconExternalLink className={buttonIconClass} aria-hidden="true" />
                  <span className="sr-only">(abre em outra aba)</span>
                </a>
              )}
            </li>
          )
        })}
      </ul>

      {hasMore && publications && (
        <button
          className={`${secondaryButtonClass} mt-4`}
          type="button"
          disabled={pending}
          onClick={() => handleLoad(publications)}
        >
          Carregar mais
        </button>
      )}
    </div>
  )
}

export default PublicationList
