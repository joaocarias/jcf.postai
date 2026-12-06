export type FieldErrors = Partial<Record<string, string>>

export class ApiError extends Error {
  readonly status: number
  /** Mensagens por campo, com o nome do campo como enviado na requisição. */
  readonly fields: FieldErrors

  /** Explicação da API que pode ser mostrada na tela. */
  readonly detail?: string

  constructor(status: number, fields: FieldErrors = {}, detail?: string) {
    super(`A API respondeu ${status}`)
    this.status = status
    this.fields = fields
    this.detail = detail
  }
}

/** Chamada a um endpoint que exige sessão. */
export async function request(path: string, method = 'GET', body?: unknown): Promise<Response> {
  const isForm = body instanceof FormData
  const response = await fetch(path, {
    method,
    // Em FormData, o navegador define o Content-Type.
    headers: body && !isForm ? { 'Content-Type': 'application/json' } : undefined,
    body: isForm ? body : body ? JSON.stringify(body) : undefined,
  })
  if (response.ok) return response

  // A sessão expirou: recarrega a aplicação já na tela de login.
  if (response.status === 401) window.location.assign('/login')

  if (response.status === 400) {
    const problem: { errors?: Record<string, string[]> } = await response.json()
    const fields = Object.entries(problem.errors ?? {}).map(([field, messages]) => [
      field.charAt(0).toLowerCase() + field.slice(1),
      messages.join(' '),
    ])
    throw new ApiError(400, Object.fromEntries(fields))
  }
  const isProblem = response.headers.get('Content-Type')?.startsWith('application/problem+json')
  const problem: { detail?: string } = isProblem ? await response.json() : {}
  throw new ApiError(response.status, {}, problem.detail)
}
