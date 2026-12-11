import { useCallback, useEffect, useState } from 'react'
import { Navigate, Outlet, useNavigate } from 'react-router'
import {
  getCurrentUser,
  hasNetworkAccess,
  homePath,
  isAdmin,
  logout,
  type CurrentUser,
} from '../../api/auth.ts'
import { ErrorMessage } from '../Messages.tsx'
import type { AreaContext } from './context.ts'
import Sidebar, { type AreaMenu } from './Sidebar.tsx'
import { useTheme } from './useTheme.ts'

type Props = {
  menu: AreaMenu
  adminOnly?: boolean
}

/** Página com menu lateral que exige sessão ativa. */
function AreaLayout({ menu, adminOnly = false }: Props) {
  const navigate = useNavigate()
  const { theme, toggleTheme } = useTheme()
  // undefined: carregando; null: sem sessão.
  const [user, setUser] = useState<CurrentUser | null>()
  const [error, setError] = useState('')

  const reloadCurrentUser = useCallback(
    () =>
      getCurrentUser()
        .then(setUser)
        .catch(() => setError('Não foi possível conectar ao servidor. Recarregue a página.')),
    [],
  )

  useEffect(() => {
    void reloadCurrentUser()
  }, [reloadCurrentUser])

  async function handleLogout() {
    try {
      await logout()
      navigate('/login', { replace: true })
    } catch {
      setError('Não foi possível sair. Tente de novo.')
    }
  }

  if (user === null) return <Navigate to="/login" replace />
  if (user && adminOnly && !isAdmin(user)) return <Navigate to={homePath(user)} replace />

  // Esconde do menu as redes que a pessoa não tem permissão de usar.
  const visibleMenu = user
    ? {
        ...menu,
        groups: menu.groups.filter(
          (group) => !group.networkId || hasNetworkAccess(user, group.networkId),
        ),
      }
    : menu

  return (
    <div className="min-h-svh md:flex">
      <title>{`${menu.name} | Post AI`}</title>
      {user && (
        <Sidebar
          menu={visibleMenu}
          user={user}
          theme={theme}
          onToggleTheme={toggleTheme}
          onLogout={handleLogout}
        />
      )}
      <main className="min-w-0 grow px-5 pt-6 pb-28 md:px-10 md:py-10">
        <ErrorMessage>{error}</ErrorMessage>
        {user && (
          <Outlet context={{ currentUser: user, reloadCurrentUser } satisfies AreaContext} />
        )}
      </main>
    </div>
  )
}

export default AreaLayout
