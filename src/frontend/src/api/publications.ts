import { request } from './client.ts'
import type { NetworkId } from './profiles.ts'

export type PublicationStatus = 'Publishing' | 'Published' | 'Failed' | 'Unconfirmed'

export type Publication = {
  id: string
  profileUsername: string
  campaignName: string | null
  postName: string | null
  /** Nulo em envio avulso. */
  plannedAt: string | null
  startedAt: string
  finishedAt: string | null
  status: PublicationStatus
  error: string | null
  /** ID do pin no Pinterest. */
  externalId: string | null
}

/** Quantidade por página definida na API. */
export const publicationsPageSize = 50

export async function listPublications(
  network: NetworkId,
  before?: string,
): Promise<Publication[]> {
  const query = before ? `?before=${encodeURIComponent(before)}` : ''
  return (await request(`/api/${network}/publications${query}`)).json()
}

export async function isPublishingPaused(): Promise<boolean> {
  return (await (await request('/api/publishing')).json()).isPaused
}

export async function setPublishingPaused(isPaused: boolean): Promise<void> {
  await request('/api/admin/publishing', 'PUT', { isPaused })
}
