import { IconTrash } from '@tabler/icons-react'
import { useId, useRef } from 'react'
import { buttonClass, buttonIconClass, secondaryButtonClass } from './styles.ts'

type Props = {
  /** Texto do botão, como "Excluir usuário". */
  label: string
  /** Nome do que será excluído. */
  name: string
  consequence: string
  disabled: boolean
  onConfirm: () => Promise<void>
}

/** Botão de excluir que pede confirmação antes de agir. */
function DeleteAction({ label, name, consequence, disabled, onConfirm }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  async function handleConfirm() {
    await onConfirm()
    dialog.current?.close()
  }

  return (
    <div className="mt-8 border-t border-line pt-6">
      <button
        className="flex cursor-pointer items-center gap-2 font-semibold text-danger"
        type="button"
        onClick={() => dialog.current?.showModal()}
      >
        <IconTrash className={buttonIconClass} aria-hidden="true" />
        {label}
      </button>
      <dialog
        ref={dialog}
        className="m-auto w-[min(28rem,calc(100%-2.5rem))] rounded-2xl border border-line bg-page p-6 text-ink backdrop:bg-black/60"
        aria-labelledby={titleId}
      >
        <h2 id={titleId} className="text-xl font-extrabold wrap-anywhere">
          Excluir {name}?
        </h2>
        <p className="mt-2">{consequence}</p>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <button className={buttonClass()} type="button" disabled={disabled} onClick={handleConfirm}>
            <IconTrash className={buttonIconClass} aria-hidden="true" />
            {label}
          </button>
          <button
            className={`${secondaryButtonClass} py-3`}
            type="button"
            onClick={() => dialog.current?.close()}
          >
            Cancelar
          </button>
        </div>
      </dialog>
    </div>
  )
}

export default DeleteAction
