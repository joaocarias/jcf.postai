export type User = {
  id: string
  name: string
  email: string
  isAdmin: boolean
  createdAt: string
}

export type UserInput = {
  name: string
  email: string
  password: string
  isAdmin: boolean
}

export type FieldErrors = Partial<Record<string, string>>

export class ApiError extends Error {
  readonly status: number
  /** Mensagens por campo; as chaves seguem os nomes de UserInput. */
  readonly fields: FieldErrors

  constructor(status: number, fields: FieldErrors = {}) {
    super(`A API respondeu ${status}`)
    this.status = status
    this.fields = fields
  }
}

const baseUrl = '/api/admin/users'

async function request(path: string, method = 'GET', body?: unknown): Promise<Response> {
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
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
  throw new ApiError(response.status)
}

export async function listUsers(): Promise<User[]> {
  return (await request('')).json()
}

export async function getUser(id: string): Promise<User> {
  return (await request(`/${encodeURIComponent(id)}`)).json()
}

export async function createUser(input: UserInput): Promise<void> {
  await request('', 'POST', input)
}

export async function updateUser(id: string, input: UserInput): Promise<void> {
  await request(`/${encodeURIComponent(id)}`, 'PUT', input)
}

export async function deleteUser(id: string): Promise<void> {
  await request(`/${encodeURIComponent(id)}`, 'DELETE')
}
