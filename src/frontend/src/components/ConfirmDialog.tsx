import { useEffect, useId, useRef } from 'react'
import { buttonClass, secondaryButtonClass } from './styles.ts'

type Props = {
  title: string
  message: string
  confirmLabel: string
  onConfirm: () => void
  onCancel: () => void
}

/** Pergunta que fica aberta enquanto estiver na tela. */
function ConfirmDialog({ title, message, confirmLabel, onConfirm, onCancel }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useEffect(() => {
    const element = dialog.current
    element?.showModal()
    return () => element?.close()
  }, [])

  return (
    <dialog
      ref={dialog}
      className="m-auto w-[min(28rem,calc(100%-2.5rem))] rounded-2xl border border-line bg-page p-6 text-ink backdrop:bg-black/60"
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault()
        onCancel()
      }}
    >
      <h2 id={titleId} className="text-xl font-extrabold wrap-anywhere">
        {title}
      </h2>
      <p className="mt-2 wrap-anywhere">{message}</p>
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <button className={buttonClass()} type="button" onClick={onConfirm}>
          {confirmLabel}
        </button>
        <button className={`${secondaryButtonClass} py-3`} type="button" onClick={onCancel}>
          Cancelar
        </button>
      </div>
    </dialog>
  )
}

export default ConfirmDialog
