import { request } from './client.ts'

export type CampaignStatus =
  | 'Ended'
  | 'Disabled'
  | 'Scheduled'
  | 'OutsideHours'
  | 'Waiting'
  | 'Active'

export type CampaignStory = {
  id: string
  name: string
  isArchived: boolean
  isNext: boolean
  lastPublishedAt: string | null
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
  status: CampaignStatus
  nextSendAt: string | null
  stories: CampaignStory[]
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
  storyIds: string[]
}

const baseUrl = '/api/campaigns'

export async function listCampaigns(): Promise<Campaign[]> {
  return (await request(baseUrl)).json()
}

export async function getCampaign(id: string): Promise<Campaign> {
  return (await request(`${baseUrl}/${encodeURIComponent(id)}`)).json()
}

// Sem confirmReplace, a API responde 409 se a campanha for deixar outra em espera.

export async function createCampaign(input: CampaignInput, confirmReplace: boolean): Promise<void> {
  await request(baseUrl, 'POST', { ...input, confirmReplace })
}

export async function updateCampaign(
  id: string,
  input: CampaignInput,
  confirmReplace: boolean,
): Promise<void> {
  await request(`${baseUrl}/${encodeURIComponent(id)}`, 'PUT', { ...input, confirmReplace })
}

export async function setCampaignEnabled(
  id: string,
  isEnabled: boolean,
  confirmReplace: boolean,
): Promise<void> {
  await request(`${baseUrl}/${encodeURIComponent(id)}/enabled`, 'PUT', {
    isEnabled,
    confirmReplace,
  })
}

export async function deleteCampaign(id: string): Promise<void> {
  await request(`${baseUrl}/${encodeURIComponent(id)}`, 'DELETE')
}
