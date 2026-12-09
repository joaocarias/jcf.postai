import { request } from './client.ts'
import type { PinDetails } from './profiles.ts'

export type Board = { id: string; name: string }

export type PinterestApp = {
  /** O app foi cadastrado no servidor. */
  isConfigured: boolean
  /** Endereço que precisa estar cadastrado no app, no site do Pinterest. */
  redirectUri: string
}

export async function getPinterestApp(): Promise<PinterestApp> {
  return (await request('/api/pinterest/app')).json()
}

/** Endereço da página do Pinterest em que a pessoa autoriza o Post AI. */
export async function startAuthorization(profileId: string): Promise<string> {
  const path = `/api/pinterest/profiles/${encodeURIComponent(profileId)}/authorization`
  return (await (await request(path, 'POST')).json()).url
}

/** Conclui a conexão com o que o Pinterest devolveu. Retorna o ID do perfil. */
export async function finishAuthorization(code: string, state: string): Promise<string> {
  return (await (await request('/api/pinterest/connection', 'POST', { code, state })).json())
    .profileId
}

/** Guarda o pin, sem publicar. Com o nome de uma campanha, ele entra no fim da lista dela. */
export async function createPin(
  image: File,
  pin: PinDetails & { title: string; campaign: string },
): Promise<void> {
  const form = new FormData()
  form.append('image', image)
  for (const [name, value] of Object.entries(pin)) form.append(name, value)
  await request('/api/pinterest/pins', 'POST', form)
}

export async function listBoards(profileId: string): Promise<Board[]> {
  return (await request(`/api/pinterest/profiles/${encodeURIComponent(profileId)}/boards`)).json()
}
