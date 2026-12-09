import { IconEye, IconEyeOff } from '@tabler/icons-react'
import { useId, useState, type ComponentProps, type ReactNode } from 'react'

const controlClass =
  'w-full rounded-lg border border-field bg-surface px-3.5 py-3 font-normal text-ink focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-brand aria-invalid:border-danger'

type FieldInfo = { label: string; hint?: string; error?: string }

type ControlProps = {
  className: string
  'aria-invalid'?: true
  'aria-describedby'?: string
}

function FieldFrame({
  label,
  hint,
  error,
  action,
  children,
}: FieldInfo & { action?: ReactNode; children: (control: ControlProps) => ReactNode }) {
  const messageId = useId()
  const message = error ?? hint

  return (
    <div className="w-full">
      <div className="relative">
        <label className="grid w-full gap-[0.4rem] font-semibold">
          {label}
          {children({
            className: controlClass,
            'aria-invalid': error ? true : undefined,
            'aria-describedby': message ? messageId : undefined,
          })}
        </label>
        {/* Fora do label, para o nome do botão não entrar no nome do campo. */}
        {action}
      </div>
      {message && (
        <p id={messageId} className={`mt-[0.4rem] text-sm ${error ? 'font-semibold text-danger' : 'text-muted'}`}>
          {message}
        </p>
      )}
    </div>
  )
}

export function Field({ label, hint, error, ...input }: FieldInfo & ComponentProps<'input'>) {
  return (
    <FieldFrame label={label} hint={hint} error={error}>
      {(control) => <input {...control} {...input} />}
    </FieldFrame>
  )
}

/** Campo de senha com o botão que mostra o que foi digitado. */
export function PasswordField({
  label,
  hint,
  error,
  ...input
}: FieldInfo & Omit<ComponentProps<'input'>, 'type'>) {
  const [isVisible, setIsVisible] = useState(false)
  const ToggleIcon = isVisible ? IconEyeOff : IconEye
  const toggleLabel = isVisible ? 'Ocultar senha' : 'Mostrar senha'

  return (
    <FieldFrame
      label={label}
      hint={hint}
      error={error}
      action={
        <button
          className="absolute right-0 bottom-0 grid h-13 w-12 cursor-pointer place-items-center rounded-lg text-muted hover:text-ink"
          type="button"
          title={toggleLabel}
          aria-label={toggleLabel}
          onClick={() => setIsVisible(!isVisible)}
        >
          <ToggleIcon className="size-5" aria-hidden="true" />
        </button>
      }
    >
      {(control) => (
        <input
          {...control}
          // O Edge tem um botão próprio, que apareceria junto com este.
          className={`${control.className} pr-12 [&::-ms-reveal]:hidden`}
          {...input}
          type={isVisible ? 'text' : 'password'}
        />
      )}
    </FieldFrame>
  )
}

export function SelectField({
  label,
  hint,
  error,
  ...select
}: FieldInfo & ComponentProps<'select'>) {
  return (
    <FieldFrame label={label} hint={hint} error={error}>
      {(control) => <select {...control} {...select} />}
    </FieldFrame>
  )
}

export function TextAreaField({
  label,
  hint,
  error,
  ...textarea
}: FieldInfo & ComponentProps<'textarea'>) {
  return (
    <FieldFrame label={label} hint={hint} error={error}>
      {(control) => (
        <textarea {...control} className={`${control.className} resize-y`} {...textarea} />
      )}
    </FieldFrame>
  )
}
