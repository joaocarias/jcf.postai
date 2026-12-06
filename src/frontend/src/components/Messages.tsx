import { IconAlertCircle, IconCircleCheck } from '@tabler/icons-react'

/** O contêiner existe mesmo vazio para que leitores de tela anunciem o erro quando ele aparece. */
export function ErrorMessage({ children }: { children: string }) {
  return (
    <div role="alert">
      {children && (
        <p className="my-5 flex gap-2 font-semibold text-brand">
          <IconAlertCircle className="mt-[0.15rem] size-5 flex-none" aria-hidden="true" />
          {children}
        </p>
      )}
    </div>
  )
}

export function SuccessMessage({ children }: { children: string }) {
  return (
    <p className="mb-6 flex gap-2 border-2 border-black px-4 py-3 font-semibold" role="status">
      <IconCircleCheck className="mt-[0.15rem] size-5 flex-none" aria-hidden="true" />
      {children}
    </p>
  )
}
