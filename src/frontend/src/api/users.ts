import { request } from './client.ts'

export type User = {
  id: string
  name: string
  email: string
  isAdmin: boolean
  instagramEnabled: boolean
  pinterestEnabled: boolean
  createdAt: string
}

export type UserInput = {
  name: string
  email: string
  password: string
  isAdmin: boolean
  instagramEnabled: boolean
  pinterestEnabled: boolean
}

const baseUrl = '/api/admin/users'

export async function listUsers(): Promise<User[]> {
  return (await request(baseUrl)).json()
}

export async function getUser(id: string): Promise<User> {
  return (await request(`${baseUrl}/${encodeURIComponent(id)}`)).json()
}

export async function createUser(input: UserInput): Promise<void> {
  await request(baseUrl, 'POST', input)
}

export async function updateUser(id: string, input: UserInput): Promise<void> {
  await request(`${baseUrl}/${encodeURIComponent(id)}`, 'PUT', input)
}

export async function deleteUser(id: string): Promise<void> {
  await request(`${baseUrl}/${encodeURIComponent(id)}`, 'DELETE')
}
