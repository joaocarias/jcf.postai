import { useCallback, useEffect, useState } from 'react'
import { Navigate, Outlet, useNavigate } from 'react-router'
import { getCurrentUser, homePath, isAdmin, logout, type CurrentUser } from '../../api/auth.ts'
import { ErrorMessage } from '../Messages.tsx'
import type { AreaContext } from './context.ts'
import Sidebar, { type AreaMenu } from './Sidebar.tsx'

type Props = {
  menu: AreaMenu
  adminOnly?: boolean
}

/** Página com menu lateral que exige sessão ativa. */
function AreaLayout({ menu, adminOnly = false }: Props) {
  const navigate = useNavigate()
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

  return (
    <div className="min-h-svh md:flex">
      <title>{`${menu.name} | Post AI`}</title>
      {user && <Sidebar menu={menu} user={user} onLogout={handleLogout} />}
      <main className="min-w-0 grow px-5 py-8 md:px-10 md:py-12">
        <ErrorMessage>{error}</ErrorMessage>
        {user && <Outlet context={{ currentUser: user, reloadCurrentUser } satisfies AreaContext} />}
      </main>
    </div>
  )
}

export default AreaLayout
