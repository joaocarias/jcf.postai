import { IconAlertCircle, IconAlertTriangle, IconCircleCheck } from '@tabler/icons-react'

/** O contêiner existe mesmo vazio para que leitores de tela anunciem o erro quando ele aparece. */
export function ErrorMessage({ children }: { children: string }) {
  return (
    <div role="alert">
      {children && (
        <p className="my-5 flex gap-2 font-semibold text-danger">
          <IconAlertCircle className="mt-[0.15rem] size-5 flex-none" aria-hidden="true" />
          {children}
        </p>
      )}
    </div>
  )
}

/** Algo que não impede de continuar. O contêiner existe mesmo vazio, como no erro. */
export function WarningMessage({ children }: { children?: string }) {
  return (
    <div className="empty:absolute" role="status">
      {children && (
        <p className="flex gap-2 rounded-lg border border-line bg-surface px-4 py-3">
          <IconAlertTriangle className="mt-[0.15rem] size-5 flex-none" aria-hidden="true" />
          {children}
        </p>
      )}
    </div>
  )
}

export function SuccessMessage({ children }: { children: string }) {
  return (
    <p className="mb-6 flex gap-2 rounded-lg border border-line bg-surface px-4 py-3 font-semibold" role="status">
      <IconCircleCheck className="mt-[0.15rem] size-5 flex-none" aria-hidden="true" />
      {children}
    </p>
  )
}
