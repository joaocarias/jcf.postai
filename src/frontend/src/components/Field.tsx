import { useId, type ComponentProps, type ReactNode } from 'react'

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
  children,
}: FieldInfo & { children: (control: ControlProps) => ReactNode }) {
  const messageId = useId()
  const message = error ?? hint

  return (
    <div className="w-full">
      <label className="grid w-full gap-[0.4rem] font-semibold">
        {label}
        {children({
          className: controlClass,
          'aria-invalid': error ? true : undefined,
          'aria-describedby': message ? messageId : undefined,
        })}
      </label>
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
