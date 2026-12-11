import {
  IconHistory,
  IconHome,
  IconPhoto,
  IconPhotoUp,
  IconPin,
  IconSpeakerphone,
  IconUserSquareRounded,
} from '@tabler/icons-react'
import type { AreaMenu } from '../../components/area/Sidebar.tsx'
import { networks } from './networks.ts'

export const appMenu: AreaMenu = {
  name: 'Minha área',
  home: { label: 'Home', icon: IconHome, to: '/app' },
  groups: networks.map((network) => ({
    label: network.name,
    icon: network.icon,
    badgeClass: network.badgeClass,
    path: network.path,
    networkId: network.id,
    children: [
      { label: 'Perfil', icon: IconUserSquareRounded, to: `${network.path}/perfil` },
      { label: network.sendTitle, icon: IconPhotoUp, to: network.sendPath },
      {
        label: network.libraryTitle,
        icon: network.id === 'pinterest' ? IconPin : IconPhoto,
        to: network.libraryPath,
      },
      { label: 'Campanhas', icon: IconSpeakerphone, to: `${network.path}/campanhas` },
      { label: 'Envios', icon: IconHistory, to: `${network.path}/envios` },
    ],
  })),
}
