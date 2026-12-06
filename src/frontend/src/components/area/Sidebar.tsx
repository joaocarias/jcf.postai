import { IconChevronDown, IconLogout, IconMenu2, IconX, type Icon } from '@tabler/icons-react'
import { useId, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router'
import type { CurrentUser } from '../../api/auth.ts'
import { logoClass } from '../styles.ts'

export type MenuLink = { label: string; icon: Icon; to: string }
export type MenuGroup = { label: string; icon: Icon; children: MenuLink[] }

export type AreaMenu = {
  /** Nome da área, usado no título da aba e por leitores de tela. */
  name: string
  home: MenuLink
  groups: MenuGroup[]
}

const itemClass = 'flex w-full items-center gap-3 px-4 py-2.5 text-left font-semibold'

type MenuItemProps = { item: MenuLink; end?: boolean; onNavigate: () => void }

function MenuItem({ item, end, onNavigate }: MenuItemProps) {
  return (
    <NavLink
      className={({ isActive }) => `${itemClass} ${isActive ? 'bg-brand' : 'hover:bg-white/15'}`}
      to={item.to}
      end={end}
      onClick={onNavigate}
    >
      <item.icon className="size-5 flex-none" aria-hidden="true" />
      {item.label}
    </NavLink>
  )
}

function MenuSection({ group, onNavigate }: { group: MenuGroup; onNavigate: () => void }) {
  const { pathname } = useLocation()
  const submenuId = useId()
  // Até a pessoa abrir ou fechar, o grupo acompanha a página atual.
  const [toggled, setToggled] = useState<boolean>()
  const open = toggled ?? group.children.some(({ to }) => pathname.startsWith(to))

  return (
    <li>
      <button
        className={`${itemClass} cursor-pointer hover:bg-white/15`}
        type="button"
        aria-expanded={open}
        aria-controls={submenuId}
        onClick={() => setToggled(!open)}
      >
        <group.icon className="size-5 flex-none" aria-hidden="true" />
        {group.label}
        <IconChevronDown
          className={`ml-auto size-5 flex-none transition-[rotate] motion-reduce:transition-none ${open ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>
      <ul id={submenuId} className="pl-4" hidden={!open}>
        {group.children.map((item) => (
          <li key={item.to}>
            <MenuItem item={item} onNavigate={onNavigate} />
          </li>
        ))}
      </ul>
    </li>
  )
}

type Props = {
  menu: AreaMenu
  user: CurrentUser
  onLogout: () => void
}

function Sidebar({ menu, user, onLogout }: Props) {
  const menuId = useId()
  const [menuOpen, setMenuOpen] = useState(false) // só no celular
  const closeMenu = () => setMenuOpen(false)
  const ToggleIcon = menuOpen ? IconX : IconMenu2

  return (
    <aside className="flex flex-col bg-black text-white md:sticky md:top-0 md:h-svh md:w-64 md:flex-none md:overflow-y-auto">
      <div className="flex items-center justify-between p-4">
        <Link className={logoClass} to={menu.home.to} onClick={closeMenu}>
          Post AI
        </Link>
        <button
          className="flex cursor-pointer items-center gap-2 border-2 border-white px-3 py-1.5 font-semibold md:hidden"
          type="button"
          aria-expanded={menuOpen}
          aria-controls={menuId}
          onClick={() => setMenuOpen(!menuOpen)}
        >
          <ToggleIcon className="size-5" aria-hidden="true" />
          {menuOpen ? 'Fechar' : 'Menu'}
        </button>
      </div>

      <div
        id={menuId}
        className={`grow flex-col justify-between gap-8 pt-2 md:flex ${menuOpen ? 'flex' : 'hidden'}`}
      >
        <nav aria-label={menu.name}>
          <ul>
            <li>
              <MenuItem item={menu.home} end onNavigate={closeMenu} />
            </li>
            {menu.groups.map((group) => (
              <MenuSection key={group.label} group={group} onNavigate={closeMenu} />
            ))}
          </ul>
        </nav>

        <div className="border-t border-white/30 p-4">
          <p className="font-semibold wrap-anywhere">{user.name}</p>
          <p className="text-sm wrap-anywhere">{user.email}</p>
          <button
            className="mt-3 flex cursor-pointer items-center gap-2 font-semibold underline underline-offset-4"
            type="button"
            onClick={onLogout}
          >
            <IconLogout className="size-5" aria-hidden="true" />
            Sair
          </button>
        </div>
      </div>
    </aside>
  )
}

export default Sidebar
