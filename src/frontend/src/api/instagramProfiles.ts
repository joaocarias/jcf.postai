import { request } from './client.ts'

export type InstagramProfile = {
  id: string
  username: string
  name: string
  description: string
  isConnected: boolean
  createdAt: string
}

export type InstagramProfileInput = {
  username: string
  name: string
  description: string
}

const baseUrl = '/api/instagram/profiles'

export async function listProfiles(): Promise<InstagramProfile[]> {
  return (await request(baseUrl)).json()
}

export async function getProfile(id: string): Promise<InstagramProfile> {
  return (await request(`${baseUrl}/${encodeURIComponent(id)}`)).json()
}

export async function createProfile(input: InstagramProfileInput): Promise<void> {
  await request(baseUrl, 'POST', input)
}

export async function updateProfile(id: string, input: InstagramProfileInput): Promise<void> {
  await request(`${baseUrl}/${encodeURIComponent(id)}`, 'PUT', input)
}

export async function deleteProfile(id: string): Promise<void> {
  await request(`${baseUrl}/${encodeURIComponent(id)}`, 'DELETE')
}

export async function connectProfile(id: string, accessToken: string): Promise<void> {
  await request(`${baseUrl}/${encodeURIComponent(id)}/connection`, 'PUT', { accessToken })
}

export async function disconnectProfile(id: string): Promise<void> {
  await request(`${baseUrl}/${encodeURIComponent(id)}/connection`, 'DELETE')
}

export async function publishStory(id: string, image: File): Promise<void> {
  const form = new FormData()
  form.append('image', image)
  await request(`${baseUrl}/${encodeURIComponent(id)}/stories`, 'POST', form)
}
