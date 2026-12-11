export type CurrentUser = {
  id: string
  name: string
  email: string
  roles: string[]
  instagramEnabled: boolean
  pinterestEnabled: boolean
}

export type LoginFailure = 'invalid' | 'blocked'

export function isAdmin(user: CurrentUser) {
  return user.roles.includes('Admin')
}

/** O admin não é bloqueado pela própria tela de permissões. */
export function hasNetworkAccess(user: CurrentUser, networkId: 'instagram' | 'pinterest') {
  return (
    isAdmin(user) || (networkId === 'instagram' ? user.instagramEnabled : user.pinterestEnabled)
  )
}

/** Área inicial de cada perfil de acesso. */
export function homePath(user: CurrentUser) {
  return isAdmin(user) ? '/admin' : '/app'
}

export async function login(email: string, password: string): Promise<CurrentUser | LoginFailure> {
  const response = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  })

  if (response.ok) return response.json()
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
