import { useCallback, useEffect, useState } from 'react'
import { Navigate, Outlet, useNavigate } from 'react-router'
import { getCurrentUser, logout, type CurrentUser } from '../../api/auth.ts'
import { buttonClass } from '../../components/styles.ts'
import type { AdminContext } from './context.ts'
import Sidebar from './Sidebar.tsx'

function AdminLayout() {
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

  const errorMessage = error && (
    <p className="mb-6 font-semibold text-brand" role="alert">
      {error}
    </p>
  )

  if (!user?.roles.includes('Admin')) {
    return (
      <main className="px-gutter py-12">
        <title>Admin | Post AI</title>
        {errorMessage}
        {user && (
          <>
            <p className="mb-6">Sua conta não tem acesso ao admin.</p>
            <button className={buttonClass()} type="button" onClick={handleLogout}>
              Sair
            </button>
          </>
        )}
      </main>
    )
  }

  return (
    <div className="min-h-svh md:flex">
      <title>Admin | Post AI</title>
      <Sidebar user={user} onLogout={handleLogout} />
      <main className="min-w-0 grow px-5 py-8 md:px-10 md:py-12">
        {errorMessage}
        <Outlet context={{ currentUser: user, reloadCurrentUser } satisfies AdminContext} />
      </main>
    </div>
  )
}

export default AdminLayout
