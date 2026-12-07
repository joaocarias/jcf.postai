import { request } from './client.ts'

export type NetworkId = 'instagram' | 'pinterest'

export type Profile = {
  id: string
  username: string
  name: string
  description: string
  isConnected: boolean
  createdAt: string
}

export type ProfileInput = {
  username: string
  name: string
  description: string
}

/** O que só os pins têm, além da imagem. */
export type PinDetails = { description: string; link: string; altText: string }

function profilesUrl(network: NetworkId) {
  return `/api/${network}/profiles`
}

function profileUrl(network: NetworkId, id: string) {
  return `${profilesUrl(network)}/${encodeURIComponent(id)}`
}

export async function listProfiles(network: NetworkId): Promise<Profile[]> {
  return (await request(profilesUrl(network))).json()
}

export async function getProfile(network: NetworkId, id: string): Promise<Profile> {
  return (await request(profileUrl(network, id))).json()
}

export async function createProfile(network: NetworkId, input: ProfileInput): Promise<void> {
  await request(profilesUrl(network), 'POST', input)
}

export async function updateProfile(
  network: NetworkId,
  id: string,
  input: ProfileInput,
): Promise<void> {
  await request(profileUrl(network, id), 'PUT', input)
}

export async function deleteProfile(network: NetworkId, id: string): Promise<void> {
  await request(profileUrl(network, id), 'DELETE')
}

/** O Instagram conecta por token; o Pinterest, pela autorização em pinterest.ts. */
export async function connectInstagram(id: string, accessToken: string): Promise<void> {
  await request(`${profileUrl('instagram', id)}/connection`, 'PUT', { accessToken })
}

export async function disconnectProfile(network: NetworkId, id: string): Promise<void> {
  await request(`${profileUrl(network, id)}/connection`, 'DELETE')
}

/** Publica na hora, sem campanha. */
export async function publishPost(
  network: NetworkId,
  id: string,
  image: File,
  pin?: PinDetails & { title: string; boardId: string },
): Promise<void> {
  const form = new FormData()
  form.append('image', image)
  for (const [name, value] of Object.entries(pin ?? {})) form.append(name, value)
  await request(`${profileUrl(network, id)}/posts`, 'POST', form)
}
