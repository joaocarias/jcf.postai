import { request } from './client.ts'
import type { NetworkId } from './profiles.ts'

export type CampaignStatus =
  | 'Ended'
  | 'Disabled'
  | 'Completed'
  | 'Scheduled'
  | 'OutsideHours'
  | 'Waiting'
  | 'Active'

export type CampaignPost = {
  id: string
  name: string
  isArchived: boolean
  isNext: boolean
  /** Já saiu nesta campanha; só importa quando a lista não recomeça. */
  isDone: boolean
  lastPublishedAt: string | null
  /** Saiu há pouco por outra campanha do perfil e espera os outros desta volta. */
  isHeldBack: boolean
}

/** Datas em AAAA-MM-DD e horários em HH:MM:SS, no fuso da loja. */
export type Campaign = {
  id: string
  profileId: string
  profileUsername: string
  name: string
  startDate: string
  endDate: string
  startTime: string
  endTime: string
  intervalHours: number
  isEnabled: boolean
  /** Pasta que recebe os pins; só no Pinterest. */
  boardId: string | null
  boardName: string | null
  /** Recomeça a lista depois do último. */
  repeatsPosts: boolean
  /** Sorteia o próximo entre os que ainda não saíram na volta. */
  isRandomOrder: boolean
  status: CampaignStatus
  nextSendAt: string | null
  posts: CampaignPost[]
}

export type CampaignInput = {
  profileId: string
  name: string
  startDate: string
  endDate: string
  startTime: string
  endTime: string
  intervalHours: number
  isEnabled: boolean
  boardId: string
  boardName: string
  repeatsPosts: boolean
  isRandomOrder: boolean
  postIds: string[]
}

function campaignsUrl(network: NetworkId) {
  return `/api/${network}/campaigns`
}

function campaignUrl(network: NetworkId, id: string) {
  return `${campaignsUrl(network)}/${encodeURIComponent(id)}`
}

export async function listCampaigns(network: NetworkId): Promise<Campaign[]> {
  return (await request(campaignsUrl(network))).json()
}

export async function getCampaign(network: NetworkId, id: string): Promise<Campaign> {
  return (await request(campaignUrl(network, id))).json()
}

// Sem confirmReplace, a API responde 409 se a campanha for deixar outra em espera.

export async function createCampaign(
  network: NetworkId,
  input: CampaignInput,
  confirmReplace: boolean,
): Promise<void> {
  await request(campaignsUrl(network), 'POST', { ...input, confirmReplace })
}

export async function updateCampaign(
  network: NetworkId,
  id: string,
  input: CampaignInput,
  confirmReplace: boolean,
): Promise<void> {
  await request(campaignUrl(network, id), 'PUT', { ...input, confirmReplace })
}

export async function setCampaignEnabled(
  network: NetworkId,
  id: string,
  isEnabled: boolean,
  confirmReplace: boolean,
): Promise<void> {
  await request(`${campaignUrl(network, id)}/enabled`, 'PUT', {
    isEnabled,
    confirmReplace,
  })
}

export async function deleteCampaign(network: NetworkId, id: string): Promise<void> {
  await request(campaignUrl(network, id), 'DELETE')
}
