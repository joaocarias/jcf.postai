import { IconPlayerPause, IconPlayerPlay } from '@tabler/icons-react'
import { useEffect, useState } from 'react'
import { isPublishingPaused, setPublishingPaused } from '../../api/publications.ts'
import { ErrorMessage } from '../../components/Messages.tsx'
import { buttonClass, buttonIconClass, pageTitleClass } from '../../components/styles.ts'

/** Pausa geral dos envios. */
function PublishingPause() {
  const [isPaused, setIsPaused] = useState<boolean>()
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  useEffect(() => {
    isPublishingPaused()
      .then(setIsPaused)
      .catch(() => setError('Não foi possível carregar a situação dos envios.'))
  }, [])

  async function toggle() {
    setError('')
    setPending(true)
    try {
      await setPublishingPaused(!isPaused)
      setIsPaused(!isPaused)
    } catch {
      setError('Não foi possível mudar a situação dos envios. Tente de novo.')
    }
    setPending(false)
  }

  const ActionIcon = isPaused ? IconPlayerPlay : IconPlayerPause

  return (
    <div className="max-w-xl">
      <h1 className={`${pageTitleClass} mb-6`}>Envios</h1>
      <ErrorMessage>{error}</ErrorMessage>
      {isPaused !== undefined && (
        <>
          <p className="text-lg font-semibold" role="status">
            {isPaused ? 'Os envios estão pausados.' : 'Os envios estão funcionando.'}
          </p>
          <p className="mt-1 mb-5">
            {isPaused
              ? 'Nenhum story é publicado, nem pelas campanhas nem pelo Post Story. Os horários perdidos não são compensados.'
              : 'A pausa interrompe as campanhas e o Post Story de todos os usuários. Um envio em andamento termina.'}
          </p>
          <button className={buttonClass()} type="button" disabled={pending} onClick={toggle}>
            <ActionIcon className={buttonIconClass} aria-hidden="true" />
            {isPaused ? 'Retomar envios' : 'Pausar envios'}
          </button>
        </>
      )}
    </div>
  )
}

export default PublishingPause
