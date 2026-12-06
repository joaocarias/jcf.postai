export type CurrentUser = { id: string; name: string; email: string; roles: string[] }

export type LoginResult = 'ok' | 'invalid' | 'blocked'

export async function login(email: string, password: string): Promise<LoginResult> {
  const response = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  })

  if (response.ok) return 'ok'
  if (response.status === 400 || response.status === 401) return 'invalid'
  if (response.status === 429) return 'blocked'
  throw new Error(`Falha no login: ${response.status}`)
}

export async function logout(): Promise<void> {
  const response = await fetch('/api/auth/logout', { method: 'POST' })
  if (!response.ok) throw new Error(`Falha ao sair: ${response.status}`)
}

/** Retorna null quando não há sessão ativa. */
export async function getCurrentUser(): Promise<CurrentUser | null> {
  const response = await fetch('/api/auth/me')
  if (response.status === 401) return null
  if (!response.ok) throw new Error(`Falha ao carregar a sessão: ${response.status}`)
  return response.json()
}
