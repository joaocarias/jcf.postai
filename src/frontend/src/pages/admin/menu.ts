import { IconHome, IconSend, IconSettings, IconUsers } from '@tabler/icons-react'
import type { AreaMenu } from '../../components/area/Sidebar.tsx'

export const adminMenu: AreaMenu = {
  name: 'Admin',
  home: { label: 'Home', icon: IconHome, to: '/admin' },
  groups: [
    {
      label: 'Administrativo',
      icon: IconSettings,
      path: '/admin',
      children: [
        { label: 'Usuários', icon: IconUsers, to: '/admin/usuarios' },
        { label: 'Envios', icon: IconSend, to: '/admin/envios' },
      ],
    },
  ],
}
