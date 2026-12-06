import { IconTrash } from '@tabler/icons-react'
import { useId, useRef } from 'react'
import { buttonClass, buttonIconClass, textLinkClass } from './styles.ts'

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
    <div className="mt-8 border-t-2 border-black pt-6">
      <button
        className="flex cursor-pointer items-center gap-2 font-semibold text-brand underline underline-offset-4"
        type="button"
        onClick={() => dialog.current?.showModal()}
      >
        <IconTrash className={buttonIconClass} aria-hidden="true" />
        {label}
      </button>
      <dialog
        ref={dialog}
        className="m-auto w-[min(28rem,calc(100%-2.5rem))] border-2 border-black bg-white p-6 text-black backdrop:bg-black/60"
        aria-labelledby={titleId}
      >
        <h2 id={titleId} className="text-xl font-extrabold wrap-anywhere">
          Excluir {name}?
        </h2>
        <p className="mt-2">{consequence}</p>
        <div className="mt-6 flex flex-wrap items-center gap-x-7 gap-y-4">
          <button className={buttonClass()} type="button" disabled={disabled} onClick={handleConfirm}>
            <IconTrash className={buttonIconClass} aria-hidden="true" />
            {label}
          </button>
          <button
            className={`${textLinkClass} cursor-pointer`}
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
