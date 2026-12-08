import { IconBrandInstagram, IconBrandPinterest, type Icon } from '@tabler/icons-react'
import { createContext, useContext } from 'react'
import type { NetworkId } from '../../api/profiles.ts'

/** O que muda de uma rede para outra nas telas, que são as mesmas para as duas. */
export type Network = {
  id: NetworkId
  name: string
  icon: Icon
  /** Fundo do símbolo da rede; contrasta com branco. */
  badgeClass: string
  path: string
  post: string
  posts: string
  sendTitle: string
  sendPath: string
  libraryTitle: string
  libraryPath: string
  imageHint: string
}

export const instagram: Network = {
  id: 'instagram',
  name: 'Instagram',
  icon: IconBrandInstagram,
  badgeClass: 'bg-story-deep',
  path: '/app/instagram',
  post: 'story',
  posts: 'stories',
  sendTitle: 'Post Story',
  sendPath: '/app/instagram/post-story',
  libraryTitle: 'Stories',
  libraryPath: '/app/instagram/stories',
  imageHint:
    'JPEG ou PNG. O ideal é 1080 × 1920. Em outra medida, a imagem aparece inteira no centro, com um fundo desfocado dela mesma. Partes transparentes ficam brancas.',
}

export const pinterest: Network = {
  id: 'pinterest',
  name: 'Pinterest',
  icon: IconBrandPinterest,
  badgeClass: 'bg-pin',
  path: '/app/pinterest',
  post: 'pin',
  posts: 'pins',
  sendTitle: 'Post Pin',
  sendPath: '/app/pinterest/post-pin',
  libraryTitle: 'Pins',
  libraryPath: '/app/pinterest/pins',
  imageHint:
    'JPEG ou PNG de até 8 MB. O formato ideal é vertical, 1000 × 1500. O PNG vira JPEG, e as partes transparentes ficam brancas.',
}

/**
 * Redes disponíveis no menu, na home e nos endereços.
 * O Pinterest está oculto por enquanto; para mostrar de novo, inclua `pinterest` aqui.
 */
export const networks = [instagram]

export const NetworkContext = createContext(instagram)

/** Rede da página aberta. */
export function useNetwork() {
  return useContext(NetworkContext)
}
