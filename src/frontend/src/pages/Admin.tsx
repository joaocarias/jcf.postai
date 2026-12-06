import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router'
import { getCurrentUser, logout, type CurrentUser } from '../api/auth.ts'
import { buttonClass, headerClass, logoClass, titleClass } from '../components/styles.ts'

function Admin() {
  const navigate = useNavigate()
  // undefined: carregando; null: sem sessão.
  const [user, setUser] = useState<CurrentUser | null>()
  const [error, setError] = useState('')

  useEffect(() => {
    getCurrentUser()
      .then(setUser)
      .catch(() => setError('Não foi possível conectar ao servidor. Recarregue a página.'))
  }, [])

  async function handleLogout() {
    try {
      await logout()
      navigate('/login', { replace: true })
    } catch {
      setError('Não foi possível sair. Tente de novo.')
    }
  }

  if (user === null) return <Navigate to="/login" replace />

  return (
    <>
      <title>Admin | Post AI</title>
      <header className={headerClass}>
        <Link className={logoClass} to="/admin">
          Post AI
        </Link>
        {user && (
          <>
            <span className="ml-auto min-w-0 wrap-anywhere">{user.email}</span>
            <button className={buttonClass('small')} type="button" onClick={handleLogout}>
              Sair
            </button>
          </>
        )}
      </header>
      <main className="px-gutter py-[clamp(2rem,5vw,4rem)]">
        {user && !user.roles.includes('Admin') && <p>Sua conta não tem acesso ao admin.</p>}
        {user?.roles.includes('Admin') && (
          <>
            <h1 className={`${titleClass} mb-4 text-title`}>Admin</h1>
            <p>Você entrou. As ferramentas do painel vão aparecer aqui.</p>
          </>
        )}
        <p role="alert">{error}</p>
      </main>
    </>
  )
}

export default Admin
