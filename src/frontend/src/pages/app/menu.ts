import {
  IconBrandInstagram,
  IconHistory,
  IconHome,
  IconPhoto,
  IconPhotoUp,
  IconSpeakerphone,
  IconUserSquareRounded,
} from '@tabler/icons-react'
import type { AreaMenu } from '../../components/area/Sidebar.tsx'

export const appMenu: AreaMenu = {
  name: 'Minha área',
  home: { label: 'Home', icon: IconHome, to: '/app' },
  groups: [
    {
      label: 'Instagram',
      icon: IconBrandInstagram,
      children: [
        { label: 'Perfil', icon: IconUserSquareRounded, to: '/app/instagram/perfil' },
        { label: 'Post Story', icon: IconPhotoUp, to: '/app/instagram/post-story' },
        { label: 'Stories', icon: IconPhoto, to: '/app/instagram/stories' },
        { label: 'Campanhas', icon: IconSpeakerphone, to: '/app/instagram/campanhas' },
        { label: 'Envios', icon: IconHistory, to: '/app/instagram/envios' },
      ],
    },
  ],
}
