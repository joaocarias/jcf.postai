import type { ComponentProps } from 'react'

const controlClass =
  'w-full border-2 border-ink bg-white px-[0.9rem] py-3 font-normal text-ink focus-visible:outline-offset-0 focus-visible:outline-paper-pink'

const labelClass = 'grid w-full gap-[0.4rem] font-semibold'

export function Field({ label, ...input }: { label: string } & ComponentProps<'input'>) {
  return (
    <label className={labelClass}>
      {label}
      <input className={controlClass} {...input} />
    </label>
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
