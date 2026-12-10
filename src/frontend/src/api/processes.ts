import { request } from './client.ts'

export type AccessCapture = {
  id: string
  createdAt: string
  ip: string
  deviceType: string
  userAgent: string
  latitude: number | null
  longitude: number | null
  locationAccuracy: number | null
  hasPhoto: boolean
  hasScreenshot: boolean
}

const baseUrl = '/api/admin/processos'
const publicUrl = '/api/processos'

/** Cria o registro de acesso com o IP e o tipo de dispositivo, lidos pelo servidor. Não exige sessão. */
export async function createCaptureRecord(): Promise<string> {
  const response = await fetch(publicUrl, { method: 'POST' })
  if (!response.ok) throw new Error(`A API respondeu ${response.status}`)
  const body: { id: string } = await response.json()
  return body.id
}

/** Atualiza a localização do registro; envia mesmo quando a pessoa recusou (campos nulos). */
export async function updateLocation(
  id: string,
  location: { latitude?: number; longitude?: number; accuracy?: number },
): Promise<void> {
  const response = await fetch(`${publicUrl}/${encodeURIComponent(id)}/localizacao`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      latitude: location.latitude ?? null,
      longitude: location.longitude ?? null,
      accuracy: location.accuracy ?? null,
    }),
  })
  if (!response.ok) throw new Error(`A API respondeu ${response.status}`)
}

async function updateImage(path: string, field: string, image: Blob | null): Promise<void> {
  const form = new FormData()
  if (image) form.append(field, image, `${field}.jpg`)
  const response = await fetch(path, { method: 'PUT', body: form })
  if (!response.ok) throw new Error(`A API respondeu ${response.status}`)
}

/** Envia a foto do registro; chamado mesmo sem foto, quando a câmera foi recusada. */
export function updatePhoto(id: string, photo: Blob | null): Promise<void> {
  return updateImage(`${publicUrl}/${encodeURIComponent(id)}/foto`, 'photo', photo)
}

/** Envia a captura de tela do registro; chamado mesmo sem imagem, quando a tela foi recusada. */
export function updateScreenshot(id: string, screenshot: Blob | null): Promise<void> {
  return updateImage(`${publicUrl}/${encodeURIComponent(id)}/print`, 'screenshot', screenshot)
}

export async function listCaptures(): Promise<AccessCapture[]> {
  return (await request(baseUrl)).json()
}

export function captureImageUrl(id: string, kind: 'foto' | 'print'): string {
  return `${baseUrl}/${encodeURIComponent(id)}/${kind}`
}

export async function deleteCapture(id: string): Promise<void> {
  await request(`${baseUrl}/${encodeURIComponent(id)}`, 'DELETE')
}
