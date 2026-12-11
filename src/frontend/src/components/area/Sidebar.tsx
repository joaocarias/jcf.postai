import { IconChevronDown, IconLogout, IconMoon, IconSun, type Icon } from '@tabler/icons-react'
import { useId, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router'
import type { CurrentUser } from '../../api/auth.ts'
import NetworkBadge from '../NetworkBadge.tsx'
import { logoClass } from '../styles.ts'
import type { Theme } from './useTheme.ts'

export type MenuLink = { label: string; icon: Icon; to: string }
export type MenuGroup = {
  label: string
  icon: Icon
  /** Põe o ícone em um círculo com esta cor. */
  badgeClass?: string
  /** Começo do endereço das páginas do grupo. */
  path: string
  /** Rede que o grupo representa, quando há uma; usada para esconder o grupo sem permissão. */
  networkId?: 'instagram' | 'pinterest'
  children: MenuLink[]
}

export type AreaMenu = {
  /** Nome da área, usado no título da aba e por leitores de tela. */
  name: string
  home: MenuLink
  groups: MenuGroup[]
}

const itemClass = 'flex w-full items-center gap-4 rounded-full px-4 py-3 text-left hover:bg-fill/70'

function isInside(group: MenuGroup, pathname: string) {
  return pathname.startsWith(`${group.path}/`)
}

function MenuItem({ item, end }: { item: MenuLink; end?: boolean }) {
  return (
    <NavLink
      className={({ isActive }) => `${itemClass} ${isActive ? 'bg-fill/70 font-bold' : ''}`}
      to={item.to}
      end={end}
    >
      {({ isActive }) => (
        <>
          <item.icon
            className="size-6 flex-none"
            stroke={isActive ? 2.5 : 1.75}
            aria-hidden="true"
          />
          {item.label}
        </>
      )}
    </NavLink>
  )
}

function MenuSection({ group }: { group: MenuGroup }) {
  const { pathname } = useLocation()
  const submenuId = useId()
  // Até a pessoa abrir ou fechar, o grupo acompanha a página atual.
  const [toggled, setToggled] = useState<boolean>()
  const open = toggled ?? isInside(group, pathname)

  return (
    <li>
      <button
        className={`${itemClass} cursor-pointer`}
        type="button"
        aria-expanded={open}
        aria-controls={submenuId}
        onClick={() => setToggled(!open)}
      >
        {group.badgeClass ? (
          <span className="-mx-1">
            <NetworkBadge icon={group.icon} className={group.badgeClass} />
          </span>
        ) : (
          <group.icon className="size-6 flex-none" stroke={1.75} aria-hidden="true" />
        )}
        {group.label}
        <IconChevronDown
          className={`ml-auto size-5 flex-none transition-[rotate] motion-reduce:transition-none ${open ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>
      <ul id={submenuId} className="mt-1 space-y-1 pl-5" hidden={!open}>
        {group.children.map((item) => (
          <li key={item.to}>
            <MenuItem item={item} />
          </li>
        ))}
      </ul>
    </li>
  )
}

type Props = {
  menu: AreaMenu
  user: CurrentUser
  theme: Theme
  onToggleTheme: () => void
  onLogout: () => void
}

/** Menu lateral no computador; no celular, barra no topo e atalhos fixos embaixo. */
function Sidebar({ menu, user, theme, onToggleTheme, onLogout }: Props) {
  const { pathname } = useLocation()
  const current =
    menu.groups.length === 1
      ? menu.groups[0]
      : menu.groups.find((group) => isInside(group, pathname))
  // A barra do celular não comporta todos os grupos: mostra o aberto ou, na home, a entrada de cada um.
  const shortcuts = [
    menu.home,
    ...(current?.children ??
      menu.groups.map(({ label, icon, children }) => ({ label, icon, to: children[0].to }))),
  ]
  const ThemeIcon = theme === 'dark' ? IconSun : IconMoon
  const themeLabel = theme === 'dark' ? 'Modo claro' : 'Modo escuro'

  return (
    <>
      <header className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-page py-2 pr-2 pl-5 md:hidden">
        <Link className={logoClass} to={menu.home.to}>
          Post AI
        </Link>
        <div className="flex items-center">
          {menu.groups.length > 1 &&
            menu.groups.map((group) => (
              <Link
                key={group.path}
                className="rounded-full p-2"
                to={group.children[0].to}
                aria-label={group.label}
                aria-current={group === current ? 'true' : undefined}
              >
                <NetworkBadge
                  icon={group.icon}
                  className={group === current ? (group.badgeClass ?? '') : 'bg-fill text-ink!'}
                />
              </Link>
            ))}
          <button
            className="cursor-pointer p-3"
            type="button"
            aria-label={themeLabel}
            onClick={onToggleTheme}
          >
            <ThemeIcon className="size-6" stroke={1.75} aria-hidden="true" />
          </button>
          <button className="cursor-pointer p-3" type="button" aria-label="Sair" onClick={onLogout}>
            <IconLogout className="size-6" stroke={1.75} aria-hidden="true" />
          </button>
        </div>
      </header>

      <aside className="sticky top-0 flex h-svh w-64 flex-none flex-col gap-8 overflow-y-auto border-r border-line px-3 py-8 max-md:hidden">
        <Link className={`${logoClass} self-start px-3`} to={menu.home.to}>
          Post AI
        </Link>
        <nav className="grow" aria-label={menu.name}>
          <ul className="space-y-1">
            <li>
              <MenuItem item={menu.home} end />
            </li>
            {menu.groups.map((group) => (
              <MenuSection key={group.label} group={group} />
            ))}
          </ul>
        </nav>
        <div>
          <div className="px-3 pb-3 text-sm wrap-anywhere">
            <p className="font-semibold">{user.name}</p>
            <p className="text-muted">{user.email}</p>
          </div>
          <button className={`${itemClass} cursor-pointer`} type="button" onClick={onToggleTheme}>
            <ThemeIcon className="size-6 flex-none" stroke={1.75} aria-hidden="true" />
            {themeLabel}
          </button>
          <button className={`${itemClass} cursor-pointer`} type="button" onClick={onLogout}>
            <IconLogout className="size-6 flex-none" stroke={1.75} aria-hidden="true" />
            Sair
          </button>
        </div>
      </aside>

      <nav
        className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-page pb-[env(safe-area-inset-bottom)] md:hidden"
        aria-label={menu.name}
      >
        <ul className="flex">
          {shortcuts.map((item) => (
            <li key={item.to} className="min-w-0 flex-1">
              <NavLink
                className={({ isActive }) =>
                  `flex flex-col items-center gap-0.5 py-2 text-xs -outline-offset-3 ${isActive ? 'font-bold' : ''}`
                }
                to={item.to}
                end={item === menu.home}
              >
                {({ isActive }) => (
                  <>
                    <item.icon
                      className="size-6"
                      stroke={isActive ? 2.5 : 1.75}
                      aria-hidden="true"
                    />
                    {item.label}
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </>
  )
}

export default Sidebar
