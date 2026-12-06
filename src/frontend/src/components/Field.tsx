import { useId, type ComponentProps } from 'react'

const controlClass =
  'w-full border-2 border-black bg-white px-[0.9rem] py-3 font-normal text-black focus-visible:outline-offset-0 focus-visible:outline-brand'

const labelClass = 'grid w-full gap-[0.4rem] font-semibold'

type FieldProps = { label: string; hint?: string; error?: string } & ComponentProps<'input'>

export function Field({ label, hint, error, ...input }: FieldProps) {
  const messageId = useId()
  const message = error ?? hint

  return (
    <div className="w-full">
      <label className={labelClass}>
        {label}
        <input
          className={controlClass}
          aria-invalid={error ? true : undefined}
          aria-describedby={message ? messageId : undefined}
          {...input}
        />
      </label>
      {message && (
        <p id={messageId} className={`mt-[0.4rem] ${error ? 'font-semibold text-brand' : ''}`}>
          {message}
        </p>
      )}
    </div>
  )
}

export function TextAreaField({ label, ...textarea }: { label: string } & ComponentProps<'textarea'>) {
  return (
    <label className={labelClass}>
      {label}
      <textarea className={`${controlClass} resize-y`} {...textarea} />
    </label>
  )
}
