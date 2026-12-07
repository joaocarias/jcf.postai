import { request } from './client.ts'

export type Story = {
  id: string
  name: string
  isArchived: boolean
  createdAt: string
  /** Campanhas habilitadas e dentro do período que usam o story. */
  currentCampaigns: string[]
}

const baseUrl = '/api/stories'

export function storyImageUrl(id: string) {
  return `${baseUrl}/${encodeURIComponent(id)}/image`
}

export async function listStories(): Promise<Story[]> {
  return (await request(baseUrl)).json()
}

export async function createStory(name: string, image: File): Promise<void> {
  const form = new FormData()
  form.append('name', name)
  form.append('image', image)
  await request(baseUrl, 'POST', form)
}

export async function updateStory(
  id: string,
  input: { name: string; isArchived: boolean },
): Promise<void> {
  await request(`${baseUrl}/${encodeURIComponent(id)}`, 'PUT', input)
}

export async function replaceStoryImage(id: string, image: File): Promise<void> {
  const form = new FormData()
  form.append('image', image)
  await request(storyImageUrl(id), 'PUT', form)
}
