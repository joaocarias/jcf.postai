import { IconExternalLink, IconMapPin, IconTrash } from '@tabler/icons-react'
import { useEffect, useState } from 'react'
import { captureImageUrl, deleteCapture, listCaptures, type AccessCapture } from '../../api/processes.ts'
import { ErrorMessage } from '../../components/Messages.tsx'
import { buttonIconClass, pageTitleClass } from '../../components/styles.ts'

const dateFormat = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'medium' })

function Thumb({ capture, kind }: { capture: AccessCapture; kind: 'foto' | 'print' }) {
  const has = kind === 'foto' ? capture.hasPhoto : capture.hasScreenshot
  if (!has) return <span className="text-muted">—</span>
  const url = captureImageUrl(capture.id, kind)
  return (
    <a href={url} target="_blank" rel="noreferrer" aria-label={`Abrir ${kind} em tamanho real`}>
      <img
        src={url}
        alt=""
        className="h-16 w-10 rounded-md border border-line object-cover hover:opacity-80"
      />
    </a>
  )
}

/** Lista os registros feitos em /processos, com a foto, o print e a localização de cada um. */
function ProcessList() {
  const [captures, setCaptures] = useState<AccessCapture[]>()
  const [error, setError] = useState('')
  const [removing, setRemoving] = useState('')

  function load() {
    listCaptures()
      .then(setCaptures)
      .catch(() => setError('Não foi possível carregar os registros. Recarregue a página.'))
  }

  useEffect(load, [])

  async function handleDelete(id: string) {
    setRemoving(id)
    try {
      await deleteCapture(id)
      setCaptures((prev) => prev?.filter((c) => c.id !== id))
    } catch {
      setError('Não foi possível excluir o registro. Tente de novo.')
    } finally {
      setRemoving('')
    }
  }

  return (
    <>
      <h1 className={pageTitleClass}>Processos</h1>
      <p className="mt-2 text-muted">
        Registros feitos na página /processos, com aviso prévio de quem acessou.
      </p>

      <ErrorMessage>{error}</ErrorMessage>
      {!error && !captures && <p className="mt-6">Carregando registros…</p>}
      {!error && captures?.length === 0 && <p className="mt-6">Nenhum registro ainda.</p>}

      {captures && captures.length > 0 && (
        <table className="mt-6 w-full text-left text-sm">
          <thead>
            <tr className="border-b border-line text-muted">
              <th className="py-3 pr-4">Data</th>
              <th className="py-3 pr-4">IP</th>
              <th className="py-3 pr-4">Dispositivo</th>
              <th className="py-3 pr-4">Local</th>
              <th className="py-3 pr-4">Foto</th>
              <th className="py-3 pr-4">Tela</th>
              <th className="py-3">
                <span className="sr-only">Ações</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {captures.map((c) => (
              <tr key={c.id} className="border-b border-line align-top">
                <td className="py-3 pr-4 whitespace-nowrap">{dateFormat.format(new Date(c.createdAt))}</td>
                <td className="py-3 pr-4 whitespace-nowrap">{c.ip}</td>
                <td className="py-3 pr-4 whitespace-nowrap">{c.deviceType}</td>
                <td className="py-3 pr-4 whitespace-nowrap">
                  {c.latitude != null && c.longitude != null ? (
                    <a
                      className="inline-flex items-center gap-1 font-semibold underline underline-offset-[0.25em]"
                      href={`https://www.google.com/maps?q=${c.latitude},${c.longitude}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <IconMapPin className="size-4 flex-none" aria-hidden="true" />
                      Ver mapa
                      <IconExternalLink className="size-3.5 flex-none" aria-hidden="true" />
                    </a>
                  ) : (
                    <span className="text-muted">—</span>
                  )}
                </td>
                <td className="py-3 pr-4">
                  <Thumb capture={c} kind="foto" />
                </td>
                <td className="py-3 pr-4">
                  <Thumb capture={c} kind="print" />
                </td>
                <td className="py-3 text-right">
                  <button
                    className="cursor-pointer text-danger hover:underline disabled:cursor-wait disabled:opacity-65"
                    type="button"
                    disabled={removing === c.id}
                    onClick={() => handleDelete(c.id)}
                    aria-label="Excluir registro"
                  >
                    <IconTrash className={buttonIconClass} aria-hidden="true" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  )
}

export default ProcessList
