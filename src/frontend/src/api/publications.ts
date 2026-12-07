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

/** Sem data (AAAA-MM-DD), traz os envios de todos os dias. */
export async function listPublications(
  network: NetworkId,
  date: string,
  before?: string,
): Promise<Publication[]> {
  const query = new URLSearchParams()
  if (date) query.set('date', date)
  if (before) query.set('before', before)
  return (await request(`/api/${network}/publications?${query}`)).json()
}

export async function isPublishingPaused(): Promise<boolean> {
  return (await (await request('/api/publishing')).json()).isPaused
}

export async function setPublishingPaused(isPaused: boolean): Promise<void> {
  await request('/api/admin/publishing', 'PUT', { isPaused })
}
