import { useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router'
import type { CurrentUser } from '../../api/auth.ts'
import { logoClass } from '../../components/styles.ts'

const itemClass = 'block w-full px-4 py-2.5 text-left font-semibold'

function navItemClass({ isActive }: { isActive: boolean }) {
  return `${itemClass} ${isActive ? 'bg-brand' : 'hover:bg-white/15'}`
}

type Props = {
  user: CurrentUser
  onLogout: () => void
}

function Sidebar({ user, onLogout }: Props) {
  const { pathname } = useLocation()
  const [menuOpen, setMenuOpen] = useState(false) // só no celular
  const [adminOpen, setAdminOpen] = useState(pathname.startsWith('/admin/usuarios'))

  const closeMenu = () => setMenuOpen(false)

  return (
    <aside className="flex flex-col bg-black text-white md:sticky md:top-0 md:h-svh md:w-64 md:flex-none md:overflow-y-auto">
      <div className="flex items-center justify-between p-4">
        <Link className={logoClass} to="/admin" onClick={closeMenu}>
          Post AI
        </Link>
        <button
          className="cursor-pointer border-2 border-white px-3 py-1.5 font-semibold md:hidden"
          type="button"
          aria-expanded={menuOpen}
          aria-controls="admin-menu"
          onClick={() => setMenuOpen(!menuOpen)}
        >
          {menuOpen ? 'Fechar' : 'Menu'}
        </button>
      </div>

      <div
        id="admin-menu"
        className={`grow flex-col justify-between gap-8 pt-2 md:flex ${menuOpen ? 'flex' : 'hidden'}`}
      >
        <nav aria-label="Admin">
          <ul>
            <li>
              <NavLink className={navItemClass} to="/admin" end onClick={closeMenu}>
                Home
              </NavLink>
            </li>
            <li>
              <button
                className={`${itemClass} flex cursor-pointer items-center justify-between hover:bg-white/15`}
                type="button"
                aria-expanded={adminOpen}
                aria-controls="admin-submenu"
                onClick={() => setAdminOpen(!adminOpen)}
              >
                Administrativo
                <svg
                  className={`size-4 fill-none stroke-current stroke-2 transition-[rotate] motion-reduce:transition-none ${adminOpen ? 'rotate-180' : ''}`}
                  viewBox="0 0 16 16"
                  aria-hidden="true"
                >
                  <path d="m3 6 5 5 5-5" />
                </svg>
              </button>
              <ul id="admin-submenu" className="pl-4" hidden={!adminOpen}>
                <li>
                  <NavLink className={navItemClass} to="/admin/usuarios" onClick={closeMenu}>
                    Usuários
                  </NavLink>
                </li>
              </ul>
            </li>
          </ul>
        </nav>

        <div className="border-t border-white/30 p-4">
          <p className="font-semibold wrap-anywhere">{user.name}</p>
          <p className="text-sm wrap-anywhere">{user.email}</p>
          <button
            className="mt-3 cursor-pointer font-semibold underline underline-offset-4"
            type="button"
            onClick={onLogout}
          >
            Sair
          </button>
        </div>
      </div>
    </aside>
  )
}

export default Sidebar
