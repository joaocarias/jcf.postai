import { request } from './client.ts'
import type { NetworkId, PinDetails } from './profiles.ts'

/** Story ou pin guardado para as campanhas. */
export type Post = PinDetails & {
  id: string
  /** Em um pin, é também o título que aparece no Pinterest. */
  name: string
  isArchived: boolean
  createdAt: string
  /** Campanhas habilitadas e dentro do período que usam a imagem. */
  currentCampaigns: string[]
}

function postsUrl(network: NetworkId) {
  return `/api/${network}/posts`
}

export function postImageUrl(network: NetworkId, id: string) {
  return `${postsUrl(network)}/${encodeURIComponent(id)}/image`
}

export async function listPosts(network: NetworkId): Promise<Post[]> {
  return (await request(postsUrl(network))).json()
}

/** Retorna o ID criado. */
export async function createPost(network: NetworkId, name: string, image: File): Promise<string> {
  const form = new FormData()
  form.append('name', name)
  form.append('image', image)
  const response = await request(postsUrl(network), 'POST', form)
  return response.headers.get('Location')?.split('/').at(-1) ?? ''
}

export async function updatePost(
  network: NetworkId,
  id: string,
  input: PinDetails & { name: string; isArchived: boolean },
): Promise<void> {
  await request(`${postsUrl(network)}/${encodeURIComponent(id)}`, 'PUT', input)
}

export async function replacePostImage(
  network: NetworkId,
  id: string,
  image: File,
): Promise<void> {
  const form = new FormData()
  form.append('image', image)
  await request(postImageUrl(network, id), 'PUT', form)
}
